import { defineConfig, type Plugin } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'
import fs from 'node:fs'
import path from 'node:path'

function copyDirRecursive(src: string, dest: string) {
  if (!fs.existsSync(src)) return
  fs.mkdirSync(dest, { recursive: true })
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name)
    const destPath = path.join(dest, entry.name)
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath)
    } else {
      fs.copyFileSync(srcPath, destPath)
    }
  }
}

function copyCloudFunctionsPlugin(): Plugin {
  let outDir = ''
  return {
    name: 'copy-cloudfunctions',
    configResolved(config) {
      outDir = config.build.outDir
    },
    closeBundle() {
      if (process.env.UNI_PLATFORM !== 'mp-weixin') return
      const resolvedOutDir = path.isAbsolute(outDir) ? outDir : path.resolve(process.cwd(), outDir)
      const cloudSrc = path.resolve(process.cwd(), 'cloudfunctions')
      const cloudDest = path.join(resolvedOutDir, 'cloudfunctions')
      if (fs.existsSync(cloudSrc)) {
        copyDirRecursive(cloudSrc, cloudDest)
      }

      const projectConfigPath = path.join(resolvedOutDir, 'project.config.json')
      if (fs.existsSync(projectConfigPath)) {
        try {
          const raw = fs.readFileSync(projectConfigPath, 'utf-8')
          const parsed = JSON.parse(raw)
          if (parsed.cloudfunctionRoot !== 'cloudfunctions/') {
            parsed.cloudfunctionRoot = 'cloudfunctions/'
            fs.writeFileSync(projectConfigPath, JSON.stringify(parsed, null, 2), 'utf-8')
          }
        } catch (err) {
          console.warn('[copy-cloudfunctions] Failed to patch project.config.json:', err)
        }
      }
    },
  }
}

export default defineConfig({
  plugins: [uni(), copyCloudFunctionsPlugin()],
  build: {
    target: 'es2015',
  },
})
