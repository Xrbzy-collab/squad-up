'use strict';

(() => {
  const PRESET_GAMES = [
    {name: '三角洲', defaultSize: 3, cat: 'pc', isPreset: true},
    {name: 'LOL', defaultSize: 5, cat: 'pc', isPreset: true},
    {name: '瓦', defaultSize: 5, cat: 'pc', isPreset: true},
  ];

  const EXTRA_CATALOG = [
    {name: 'CS2', defaultSize: 5, cat: 'pc'},
    {name: '王者荣耀', defaultSize: 5, cat: 'mobile'},
    {name: 'APEX', defaultSize: 3, cat: 'pc'},
    {name: '永劫无间', defaultSize: 3, cat: 'pc'},
    {name: '和平精英', defaultSize: 4, cat: 'mobile'},
    {name: 'DOTA2', defaultSize: 5, cat: 'pc'},
    {name: '金铲铲', defaultSize: 4, cat: 'mobile'},
    {name: '守望先锋', defaultSize: 5, cat: 'pc'},
    {name: '绝地求生', defaultSize: 4, cat: 'pc'},
    {name: '英雄联盟手游', defaultSize: 5, cat: 'mobile'},
    {name: '第五人格', defaultSize: 4, cat: 'mobile'},
    {name: '鹅鸭杀', defaultSize: 8, cat: 'offline'},
    {name: '怪物猎人', defaultSize: 4, cat: 'pc'},
    {name: '我的世界', defaultSize: 6, cat: 'pc'},
    {name: '桌游聚会', defaultSize: 6, cat: 'offline'},
    {name: '剧本杀', defaultSize: 6, cat: 'offline'},
    {name: '羽毛球', defaultSize: 4, cat: 'offline'},
    {name: '台球', defaultSize: 4, cat: 'offline'},
  ];

  const NOTE_TAGS = [
    '娱乐别压力',
    '认真冲分',
    '语音开麦',
    '缺人速来',
    '新手友好',
    '准时发车',
    '来个补位',
    '休闲摸鱼',
  ];

  const SQUADS = [
    {id: '', name: '全部'},
    {id: 'sq-menggong', name: '猛攻小分队'},
    {id: 'sq-midnight', name: '深夜车队'},
  ];

  const TIMES = ['马上开', '今晚 20:00', '今晚 21:00', '今晚 22:00'];
  const REMIND_OPTS = [5, 10, 15, 30, 0];

  const state = {
    screen: 'index',
    selectedSquad: '',
    rooms: [
      {
        id: 'r-5830',
        roomCode: '5830',
        gameName: '三角洲',
        squadId: 'sq-menggong',
        squadName: '猛攻小分队',
        timeLabel: '今晚 21:00',
        joined: 3,
        max: 3,
        waitlist: 1,
        status: 'open',
        note: '语音开麦 · 准时发车',
        hostName: '阿哲',
      },
      {
        id: 'r-4128',
        roomCode: '4128',
        gameName: 'LOL',
        squadId: 'sq-menggong',
        squadName: '猛攻小分队',
        timeLabel: '马上开',
        joined: 5,
        max: 5,
        waitlist: 1,
        status: 'checking',
        note: '娱乐别压力 · 语音开麦',
        hostName: '老K',
      },
      {
        id: 'r-7904',
        roomCode: '7904',
        gameName: '瓦',
        squadId: 'sq-midnight',
        squadName: '深夜车队',
        timeLabel: '今晚 22:00',
        joined: 3,
        max: 5,
        waitlist: 0,
        status: 'open',
        note: '新手友好 · 休闲摸鱼',
        hostName: '阿澈',
      },
    ],
    activeRoomId: 'r-5830',
    // 发起约局状态
    games: [...PRESET_GAMES],
    createGame: '三角洲',
    createTime: '今晚 21:00',
    remindMin: 10,
    maxPlayers: 3,
    customCount: false,
    createSquadId: 'sq-menggong',
    selectedTags: ['语音开麦', '准时发车'],
    defaultGame: '',
    defaultPlayers: 0,
    modalPickedGame: 'CS2',
    // 房间 Ready 状态
    readyChecking: false,
    readyFlags: [false, false, false],
    readyTimers: [],
    // 目录墙筛选
    catalogFilter: 'all',
  };

  const MEMBERS = [
    {name: '阿哲', initial: '阿', host: true, cls: ''},
    {name: '老K', initial: 'K', host: false, cls: 'teal'},
    {name: '阿澈', initial: '澈', host: false, cls: 'violet'},
  ];

  const $ = (id) => document.getElementById(id);
  let toastTimer = null;
  let notifyTimer = null;

  function showToast(msg) {
    const el = $('mp-toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function showWeChatNotify(title) {
    const el = $('wx-notify');
    $('wx-notify-title').textContent = title || '三角洲 · 猛攻小分队';
    el.classList.add('show');
    clearTimeout(notifyTimer);
    notifyTimer = setTimeout(() => el.classList.remove('show'), 3600);
  }

  function setScreen(next) {
    state.screen = next;
    ['index', 'create', 'room'].forEach((name) => {
      $(`screen-${name}`).hidden = name !== next;
    });
    document.querySelectorAll('.sim-tab').forEach((btn) => {
      const active = btn.dataset.screen === next;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    const titles = {index: 'Ready 了吗', create: '发起约局', room: '开黑房间'};
    $('mp-nav-title').textContent = titles[next];
    $('mp-back-btn').hidden = next === 'index';

    if (next === 'index') renderIndex();
    if (next === 'create') renderCreate();
    if (next === 'room') renderRoom();
  }

  function renderIndex() {
    const pillsWrap = $('squad-pills');
    pillsWrap.innerHTML = '';
    SQUADS.forEach((sq) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mp-pill${state.selectedSquad === sq.id ? ' active' : ''}`;
      btn.textContent = sq.name;
      btn.addEventListener('click', () => {
        state.selectedSquad = sq.id;
        renderIndex();
        showToast(sq.id ? `已秒切至「${sq.name}」` : '已显示全部小队车队');
      });
      pillsWrap.appendChild(btn);
    });

    const filtered = state.selectedSquad
      ? state.rooms.filter((r) => r.squadId === state.selectedSquad)
      : state.rooms;

    $('index-active-count').textContent = `进行中 (${filtered.length})`;
    const listEl = $('room-list');
    listEl.innerHTML = '';

    filtered.forEach((r) => {
      const isChecking = r.status === 'checking';
      const isFull = r.joined >= r.max;
      const pct = Math.min(100, Math.round((r.joined / Math.max(1, r.max)) * 100));

      const card = document.createElement('div');
      card.className = `mp-room-card${isChecking ? ' checking' : ''}`;
      card.innerHTML = `
        <div class="rc-top">
          <div class="rc-badges">
            <span class="rc-game">${r.gameName}</span>
            <span class="rc-status${isChecking ? ' checking' : ''}">${isChecking ? '点名中' : '招人中'}</span>
            ${r.squadName ? `<span class="rc-squad">${r.squadName}</span>` : ''}
            <span class="rc-code">#${r.roomCode}</span>
          </div>
          <span class="rc-state">${isChecking ? '已 Ready' : '已上车'}</span>
        </div>
        <div class="rc-main">
          <span class="rc-time">${r.timeLabel}</span>
          <span class="rc-count${isFull ? ' full' : ''}">${r.joined}/${r.max}${r.waitlist > 0 ? ` · 候补 ${r.waitlist}` : ''}</span>
        </div>
        <div class="rc-track">
          <div class="rc-bar${isChecking ? ' checking' : isFull ? ' full' : ''}" style="width:${pct}%"></div>
        </div>
        ${r.note ? `<div class="rc-note">${r.note}</div>` : ''}
        <div class="rc-foot">
          <span>房主：${r.hostName}</span>
          <span class="rc-enter">进入房间 →</span>
        </div>
      `;
      card.addEventListener('click', () => {
        state.activeRoomId = r.id;
        state.readyChecking = r.status === 'checking';
        state.readyFlags = state.readyChecking ? [true, true, true] : [false, false, false];
        setScreen('room');
      });
      listEl.appendChild(card);
    });
  }

  function renderCreate() {
    const gamesEl = $('create-games');
    gamesEl.innerHTML = '';
    state.games.forEach((g) => {
      const active = state.createGame === g.name;
      const isDef = state.defaultGame === g.name;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mp-chip${active ? ' active-dark' : ''}`;
      btn.innerHTML = `<span>${g.name}</span><span class="mp-chip-size">${g.defaultSize}人</span>${
        isDef ? '<span class="mp-chip-def">默认</span>' : ''
      }`;
      btn.addEventListener('click', () => {
        state.createGame = g.name;
        state.maxPlayers = g.defaultSize;
        state.customCount = g.defaultSize > 5;
        renderCreate();
      });
      gamesEl.appendChild(btn);
    });

    const timesEl = $('create-times');
    timesEl.innerHTML = '';
    TIMES.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mp-chip${state.createTime === t ? ' active-soft' : ''}`;
      btn.textContent = t;
      btn.addEventListener('click', () => {
        state.createTime = t;
        renderCreate();
      });
      timesEl.appendChild(btn);
    });

    $('remind-label').textContent =
      state.remindMin > 0 ? `开黑前微信提醒（提前${state.remindMin}分）` : '开黑前微信提醒（已关闭）';
    const rChips = $('remind-chips');
    rChips.innerHTML = '';
    REMIND_OPTS.forEach((m) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mp-rchip${state.remindMin === m ? ' active' : ''}`;
      btn.textContent = m > 0 ? `${m}分` : '关';
      btn.addEventListener('click', () => {
        state.remindMin = m;
        renderCreate();
      });
      rChips.appendChild(btn);
    });

    const countsEl = $('create-counts');
    countsEl.innerHTML = '';
    [2, 3, 4, 5].forEach((n) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mp-count-btn${!state.customCount && state.maxPlayers === n ? ' active' : ''}`;
      btn.textContent = `${n}人`;
      btn.addEventListener('click', () => {
        state.customCount = false;
        state.maxPlayers = n;
        renderCreate();
      });
      countsEl.appendChild(btn);
    });
    const customBtn = document.createElement('button');
    customBtn.type = 'button';
    customBtn.className = `mp-count-btn${state.customCount ? ' active' : ''}`;
    customBtn.textContent = '自定义';
    customBtn.addEventListener('click', () => {
      state.customCount = true;
      if (state.maxPlayers <= 5) state.maxPlayers = 6;
      renderCreate();
    });
    countsEl.appendChild(customBtn);

    $('custom-stepper').hidden = !state.customCount;
    $('step-val').textContent = String(state.maxPlayers);

    const isCurrentDefault =
      state.defaultGame === state.createGame && state.defaultPlayers === state.maxPlayers;
    const defBtn = $('save-default-btn');
    defBtn.textContent = isCurrentDefault ? '当前默认 ✓' : '设为我的默认';
    defBtn.classList.toggle('saved', isCurrentDefault);

    const squadsEl = $('create-squads');
    squadsEl.innerHTML = '';
    [
      {id: 'sq-menggong', name: '猛攻小分队'},
      {id: 'sq-midnight', name: '深夜车队'},
      {id: '', name: '不绑定小队'},
    ].forEach((sq) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mp-chip${state.createSquadId === sq.id ? ' active-soft' : ''}`;
      btn.textContent = sq.name;
      btn.addEventListener('click', () => {
        state.createSquadId = sq.id;
        renderCreate();
      });
      squadsEl.appendChild(btn);
    });

    $('tag-counter').textContent = `${state.selectedTags.length}/2（可选）`;
    const tagsEl = $('create-tags');
    tagsEl.innerHTML = '';
    NOTE_TAGS.forEach((tag) => {
      const active = state.selectedTags.includes(tag);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mp-chip${active ? ' active-soft' : ''}`;
      btn.textContent = tag;
      btn.addEventListener('click', () => {
        if (active) {
          state.selectedTags = state.selectedTags.filter((t) => t !== tag);
        } else if (state.selectedTags.length >= 2) {
          showToast('最多选 2 个车队标签');
          return;
        } else {
          state.selectedTags = [...state.selectedTags, tag];
        }
        renderCreate();
      });
      tagsEl.appendChild(btn);
    });

    $('submit-room-btn').textContent = `发起「${state.createGame}」车队`;
  }

  function renderCatalogModal() {
    const grid = $('modal-catalog-grid');
    grid.innerHTML = '';
    EXTRA_CATALOG.forEach((item) => {
      const added = state.games.some((g) => g.name === item.name);
      const selected = state.modalPickedGame === item.name && !added;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mp-chip${selected ? ' active-dark' : ''}`;
      btn.disabled = added;
      btn.style.opacity = added ? '0.45' : '1';
      btn.innerHTML = `<span>${item.name}</span><span class="mp-chip-size">${
        added ? '已添加' : `${item.defaultSize}人`
      }</span>`;
      btn.addEventListener('click', () => {
        state.modalPickedGame = item.name;
        renderCatalogModal();
      });
      grid.appendChild(btn);
    });
  }

  function renderRoom() {
    const room = state.rooms.find((r) => r.id === state.activeRoomId) || state.rooms[0];
    const readyCount = state.readyFlags.filter(Boolean).length;
    const allReady = state.readyChecking && readyCount === MEMBERS.length;

    $('room-hero-card').innerHTML = `
      <div class="rh-top">
        <div class="rh-pills">
          <span class="rh-game">${room.gameName}</span>
          ${room.squadName ? `<span class="rh-sub">${room.squadName}</span>` : ''}
          <span class="rh-sub">房间号 ${room.roomCode}</span>
        </div>
        <span class="rh-status${state.readyChecking ? ' checking' : ''}">${
          state.readyChecking ? '点名中' : '招人中'
        }</span>
      </div>
      <div class="rh-time">${room.timeLabel}</div>
      <div class="rh-meta">
        <span>正式车位 <strong>${room.joined}/${room.max}</strong>${
          room.waitlist > 0 ? ` · 候补 ${room.waitlist} 人` : ''
        }</span>
        <span>房主：${room.hostName}</span>
      </div>
      ${room.note ? `<div class="rh-note">${room.note}</div>` : ''}
    `;

    $('room-ready-banner').hidden = !state.readyChecking;
    $('room-ready-count').textContent = `${readyCount}/${MEMBERS.length} 已就位`;
    $('room-ready-sub').textContent = allReady
      ? '全员已 Ready！可以上号开黑了'
      : '正在等待队友点击确认就位...';

    $('room-seat-ratio').textContent = `${MEMBERS.length}/${Math.max(MEMBERS.length, room.max)}`;
    const listEl = $('room-joined-list');
    listEl.innerHTML = '';
    MEMBERS.forEach((m, idx) => {
      const isReady = state.readyChecking && state.readyFlags[idx];
      const row = document.createElement('div');
      row.className = 'mp-member-row';
      row.innerHTML = `
        <div class="mp-m-avatar ${m.cls}${isReady ? ' ready-ring' : ''}">${m.initial}</div>
        <div class="mp-m-info">
          <div class="mp-m-name">
            <span>${m.name}</span>
            ${m.host ? '<span class="mp-tag-host">房主</span>' : ''}
          </div>
        </div>
        ${
          state.readyChecking
            ? `<span class="mp-ready-pill${isReady ? ' is-ready' : ''}">${
                isReady ? '✓ 已 Ready' : '待确认'
              }</span>`
            : ''
        }
      `;
      listEl.appendChild(row);
    });

    $('room-start-ready').textContent = state.readyChecking ? '重新发起 Ready 点名' : '发起 Ready 点名';
  }

  function triggerReadyCheck() {
    state.readyTimers.forEach((t) => clearTimeout(t));
    state.readyTimers = [];
    state.readyChecking = true;
    state.readyFlags = [true, false, false];
    const room = state.rooms.find((r) => r.id === state.activeRoomId);
    if (room) room.status = 'checking';
    renderRoom();
    showToast('已发起 Ready 点名，等待队友就位');

    state.readyTimers.push(
      setTimeout(() => {
        state.readyFlags[1] = true;
        renderRoom();
      }, 650),
      setTimeout(() => {
        state.readyFlags[2] = true;
        renderRoom();
        showToast('3/3 全员已 Ready！立刻开冲！');
      }, 1350),
    );
  }

  function renderCatalogWall() {
    const all = [...PRESET_GAMES, ...EXTRA_CATALOG];
    const list =
      state.catalogFilter === 'all' ? all : all.filter((item) => item.cat === state.catalogFilter);
    const catLabels = {pc: '端游电竞', mobile: '手游开黑', offline: '派对 / 线下'};
    const wall = $('catalog-wall');
    wall.innerHTML = '';

    list.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-card';
      btn.innerHTML = `
        <div class="cat-card-top">
          <span class="cat-name">${item.name}</span>
          <span class="cat-size">${item.defaultSize}人</span>
        </div>
        <div class="cat-meta">${item.isPreset ? '内置预设 · ' : ''}${catLabels[item.cat]} · 点我试发车 →</div>
      `;
      btn.addEventListener('click', () => {
        if (!state.games.some((g) => g.name === item.name)) {
          state.games.push({name: item.name, defaultSize: item.defaultSize, cat: item.cat});
        }
        state.createGame = item.name;
        state.maxPlayers = item.defaultSize;
        state.customCount = item.defaultSize > 5;
        setScreen('create');
        $('sandbox').scrollIntoView({behavior: 'smooth'});
        showToast(`已选中「${item.name}」，可一键发车`);
      });
      wall.appendChild(btn);
    });
  }

  // 事件绑定
  document.querySelectorAll('.sim-tab').forEach((btn) => {
    btn.addEventListener('click', () => setScreen(btn.dataset.screen));
  });

  $('mp-back-btn').addEventListener('click', () => setScreen('index'));
  $('go-create-btn').addEventListener('click', () => setScreen('create'));

  $('join-code-btn').addEventListener('click', () => {
    const code = $('join-code-input').value.trim();
    const matched = state.rooms.find((r) => r.roomCode === code);
    if (!matched) {
      showToast('试试输入房间号 5830 或 4128');
      return;
    }
    state.activeRoomId = matched.id;
    $('join-code-input').value = '';
    setScreen('room');
    showToast(`已通过房间号 #${code} 上车`);
  });

  $('clip-enter-btn').addEventListener('click', () => {
    $('clipboard-banner').hidden = true;
    state.activeRoomId = 'r-5830';
    setScreen('room');
    showToast('已一键进入 #5830 车队');
  });

  $('clip-close-btn').addEventListener('click', () => {
    $('clipboard-banner').hidden = true;
  });

  $('quick-demo-clipboard').addEventListener('click', () => {
    setScreen('index');
    $('clipboard-banner').hidden = false;
    showToast('已自动识别群口令 #5830');
  });

  $('quick-demo-ready').addEventListener('click', () => {
    state.activeRoomId = 'r-5830';
    setScreen('room');
    showWeChatNotify('三角洲 · 猛攻小分队');
    setTimeout(triggerReadyCheck, 550);
  });

  $('open-catalog-btn').addEventListener('click', () => {
    const first = EXTRA_CATALOG.find((item) => !state.games.some((g) => g.name === item.name));
    state.modalPickedGame = first ? first.name : '';
    renderCatalogModal();
    $('catalog-modal').hidden = false;
  });

  $('close-catalog-btn').addEventListener('click', () => {
    $('catalog-modal').hidden = true;
  });

  $('confirm-catalog-btn').addEventListener('click', () => {
    const found = EXTRA_CATALOG.find((item) => item.name === state.modalPickedGame);
    if (!found) {
      $('catalog-modal').hidden = true;
      return;
    }
    if (!state.games.some((g) => g.name === found.name)) {
      state.games.push({...found});
    }
    state.createGame = found.name;
    state.maxPlayers = found.defaultSize;
    state.customCount = found.defaultSize > 5;
    $('catalog-modal').hidden = true;
    renderCreate();
    showToast(`已添加「${found.name}」`);
  });

  $('step-minus').addEventListener('click', () => {
    state.maxPlayers = Math.max(2, state.maxPlayers - 1);
    renderCreate();
  });

  $('step-plus').addEventListener('click', () => {
    state.maxPlayers = Math.min(20, state.maxPlayers + 1);
    renderCreate();
  });

  $('save-default-btn').addEventListener('click', () => {
    state.defaultGame = state.createGame;
    state.defaultPlayers = state.maxPlayers;
    renderCreate();
    showToast(`已设为默认：${state.createGame} · ${state.maxPlayers}人`);
  });

  $('submit-room-btn').addEventListener('click', () => {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    const sqName =
      state.createSquadId === 'sq-menggong'
        ? '猛攻小分队'
        : state.createSquadId === 'sq-midnight'
          ? '深夜车队'
          : '';
    const newRoom = {
      id: `r-${code}`,
      roomCode: code,
      gameName: state.createGame,
      squadId: state.createSquadId,
      squadName: sqName,
      timeLabel: state.createTime,
      joined: 1,
      max: state.maxPlayers,
      waitlist: 0,
      status: 'open',
      note: state.selectedTags.join(' · '),
      hostName: '阿哲',
    };
    state.rooms.unshift(newRoom);
    state.activeRoomId = newRoom.id;
    state.readyChecking = false;
    state.readyFlags = [false, false, false];
    setScreen('room');
    showToast(`发车成功！房间号 #${code}`);
  });

  $('room-start-ready').addEventListener('click', triggerReadyCheck);
  $('room-sim-notify').addEventListener('click', () => {
    const room = state.rooms.find((r) => r.id === state.activeRoomId) || state.rooms[0];
    showWeChatNotify(room.squadName ? `${room.gameName} · ${room.squadName}` : `${room.gameName} 开黑车队`);
  });

  document.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.catalogFilter = btn.dataset.cat;
      document.querySelectorAll('.filter-pill').forEach((b) => b.classList.toggle('active', b === btn));
      renderCatalogWall();
    });
  });

  // 初始化渲染
  renderIndex();
  renderCatalogWall();
})();
