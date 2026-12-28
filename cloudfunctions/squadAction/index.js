const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const MAX_SQUAD_NAME_LENGTH = 16

async function getDocOrNull(reader, collectionName, docId) {
  try {
    const res = await reader.collection(collectionName).doc(docId).get()
    return res && res.data ? res.data : null
  } catch (err) {
    return null
  }
}

async function getUserSnapshot(openid) {
  const user = await getDocOrNull(db, 'users', openid)
  return {
    nickName: user && user.nickName ? String(user.nickName).trim() : '神秘玩家',
    avatarUrl: user && user.avatarUrl ? String(user.avatarUrl) : '',
  }
}

async function generateUniqueInviteCode() {
  for (let i = 0; i < 8; i += 1) {
    const code = String(Math.floor(100000 + Math.random() * 900000))
    const existsRes = await db
      .collection('squads')
      .where({ inviteCode: code })
      .limit(1)
      .get()
    if (!existsRes.data || existsRes.data.length === 0) {
      return code
    }
  }
  return String(Math.floor(100000 + Math.random() * 900000))
}

async function buildSquadWithMembers(squadDoc, myOpenid) {
  const membersRes = await db
    .collection('squad_members')
    .where({ squadId: squadDoc._id })
    .orderBy('joinedAt', 'asc')
    .limit(100)
    .get()
  const members = membersRes.data || []
  const mine = members.find((m) => m.openid === myOpenid)
  return {
    ...squadDoc,
    myRole: mine ? mine.role : squadDoc.ownerOpenid === myOpenid ? 'owner' : 'member',
    memberCount: members.length > 0 ? members.length : Number(squadDoc.memberCount || 0),
    members,
  }
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const action = event && event.action

  if (!OPENID) {
    return { ok: false, error: '无法识别当前用户身份' }
  }

  try {
    if (action === 'listMySquads') {
      const myMemberRes = await db
        .collection('squad_members')
        .where({ openid: OPENID })
        .orderBy('joinedAt', 'asc')
        .limit(50)
        .get()
      const myMembers = myMemberRes.data || []
      if (myMembers.length === 0) {
        return { ok: true, data: [] }
      }
      const squadIds = Array.from(new Set(myMembers.map((m) => m.squadId).filter(Boolean)))
      if (squadIds.length === 0) {
        return { ok: true, data: [] }
      }

      const [squadsRes, allMembersRes] = await Promise.all([
        db.collection('squads').where({ _id: db.command.in(squadIds.slice(0, 50)) }).get(),
        db.collection('squad_members').where({ squadId: db.command.in(squadIds.slice(0, 50)) }).limit(200).get(),
      ])

      const memberGroup = new Map()
      for (const m of allMembersRes.data || []) {
        const list = memberGroup.get(m.squadId) || []
        list.push(m)
        memberGroup.set(m.squadId, list)
      }

      const result = (squadsRes.data || [])
        .map((squadDoc) => {
          const members = (memberGroup.get(squadDoc._id) || []).sort(
            (a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime(),
          )
          const mine = members.find((m) => m.openid === OPENID)
          return {
            ...squadDoc,
            myRole: mine ? mine.role : squadDoc.ownerOpenid === OPENID ? 'owner' : 'member',
            memberCount: members.length > 0 ? members.length : Number(squadDoc.memberCount || 0),
            members,
          }
        })
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

      return { ok: true, data: result }
    }

    if (action === 'createSquad') {
      const name = String(event.name || '').trim().slice(0, MAX_SQUAD_NAME_LENGTH)
      if (!name) {
        return { ok: false, error: '请输入小队名称' }
      }
      const userSnap = await getUserSnapshot(OPENID)
      const inviteCode = await generateUniqueInviteCode()
      const now = new Date().toISOString()

      const squadData = {
        name,
        inviteCode,
        ownerOpenid: OPENID,
        ownerName: userSnap.nickName,
        memberCount: 1,
        createdAt: now,
        updatedAt: now,
      }
      const added = await db.collection('squads').add({ data: squadData })
      const squadId = added._id

      const memberData = {
        squadId,
        openid: OPENID,
        nickName: userSnap.nickName,
        avatarUrl: userSnap.avatarUrl,
        role: 'owner',
        joinedAt: now,
      }
      await db.collection('squad_members').doc(`${squadId}_${OPENID}`).set({ data: memberData })

      return {
        ok: true,
        data: {
          _id: squadId,
          ...squadData,
          myRole: 'owner',
          members: [{ _id: `${squadId}_${OPENID}`, ...memberData }],
        },
      }
    }

    if (action === 'joinByCode') {
      const inviteCode = String(event.inviteCode || '').trim()
      if (!/^\d{6}$/.test(inviteCode)) {
        return { ok: false, error: '请输入 6 位数字小队口令' }
      }

      // CloudBase runTransaction 仅支持 doc() 操作，先在事务外定位 squadId
      const queryRes = await db.collection('squads').where({ inviteCode }).limit(1).get()
      if (!queryRes.data || queryRes.data.length === 0) {
        return { ok: false, error: `未找到口令为 ${inviteCode} 的小队` }
      }
      const squadId = queryRes.data[0]._id
      const userSnap = await getUserSnapshot(OPENID)
      const now = new Date().toISOString()

      const txResult = await db.runTransaction(async (tx) => {
        const squadDoc = await getDocOrNull(tx, 'squads', squadId)
        if (!squadDoc) throw new Error('小队不存在或已解散')
        const memberId = `${squadId}_${OPENID}`
        const existingMember = await getDocOrNull(tx, 'squad_members', memberId)
        if (existingMember) {
          return { squadDoc, alreadyMember: true }
        }
        const memberData = {
          squadId,
          openid: OPENID,
          nickName: userSnap.nickName,
          avatarUrl: userSnap.avatarUrl,
          role: 'member',
          joinedAt: now,
        }
        await tx.collection('squad_members').doc(memberId).set({ data: memberData })
        const nextCount = Number(squadDoc.memberCount || 0) + 1
        await tx.collection('squads').doc(squadId).update({
          data: { memberCount: nextCount, updatedAt: now },
        })
        return { squadDoc: { ...squadDoc, memberCount: nextCount, updatedAt: now }, alreadyMember: false }
      })

      const squad = await buildSquadWithMembers(txResult.squadDoc, OPENID)
      return {
        ok: true,
        data: {
          squad,
          alreadyMember: txResult.alreadyMember,
        },
      }
    }

    if (action === 'leaveSquad') {
      const squadId = String(event.squadId || '')
      if (!squadId) return { ok: false, error: '缺少小队 ID' }
      const now = new Date().toISOString()

      await db.runTransaction(async (tx) => {
        const squadDoc = await getDocOrNull(tx, 'squads', squadId)
        if (!squadDoc) throw new Error('小队不存在或已解散')
        if (squadDoc.ownerOpenid === OPENID) {
          throw new Error('队长不能直接退出，请使用解散小队')
        }
        const memberId = `${squadId}_${OPENID}`
        const existing = await getDocOrNull(tx, 'squad_members', memberId)
        if (!existing) return
        await tx.collection('squad_members').doc(memberId).remove()
        const nextCount = Math.max(0, Number(squadDoc.memberCount || 1) - 1)
        await tx.collection('squads').doc(squadId).update({
          data: { memberCount: nextCount, updatedAt: now },
        })
      })

      return { ok: true, data: { squadId } }
    }

    if (action === 'dissolveSquad') {
      const squadId = String(event.squadId || '')
      if (!squadId) return { ok: false, error: '缺少小队 ID' }
      const squadDoc = await getDocOrNull(db, 'squads', squadId)
      if (!squadDoc) return { ok: false, error: '小队不存在或已解散' }
      if (squadDoc.ownerOpenid !== OPENID) {
        return { ok: false, error: '仅队长可以解散小队' }
      }

      await db.collection('squads').doc(squadId).remove()
      await db.collection('squad_members').where({ squadId }).remove()
      return { ok: true, data: { squadId } }
    }

    return { ok: false, error: `未知操作：${action}` }
  } catch (err) {
    return {
      ok: false,
      error: err && err.message ? err.message : '小队操作失败，请稍后重试',
    }
  }
}
