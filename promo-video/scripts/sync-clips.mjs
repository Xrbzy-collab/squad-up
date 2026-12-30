import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CLIPS_SRC_DIR = path.join(ROOT, 'clips');
const CLIPS_PUBLIC_DIR = path.join(ROOT, 'public', 'clips');
const MANIFEST_PATH = path.join(ROOT, 'src', 'generated', 'clips-manifest.ts');

const SLOTS = ['hook', 'ready', 'logo'];

fs.mkdirSync(CLIPS_SRC_DIR, {recursive: true});
fs.mkdirSync(CLIPS_PUBLIC_DIR, {recursive: true});
fs.mkdirSync(path.dirname(MANIFEST_PATH), {recursive: true});

const manifest = {};

console.log('=== 扫描 Google Flow 素材卡槽 ===');
for (const slot of SLOTS) {
  const filename = `${slot}.mp4`;
  const srcPath = path.join(CLIPS_SRC_DIR, filename);
  const dstPath = path.join(CLIPS_PUBLIC_DIR, filename);

  if (fs.existsSync(srcPath) && fs.statSync(srcPath).size > 0) {
    fs.copyFileSync(srcPath, dstPath);
    const bytes = fs.statSync(dstPath).size;
    manifest[slot] = {
      available: true,
      src: `clips/${filename}`,
      bytes,
    };
    console.log(`[Flow 素材已就绪] ${slot}.mp4 (${(bytes / 1024 / 1024).toFixed(2)} MB)`);
  } else {
    if (fs.existsSync(dstPath)) {
      fs.unlinkSync(dstPath);
    }
    manifest[slot] = {
      available: false,
      src: null,
      bytes: 0,
    };
    console.log(`[留空卡槽 -> 自动启用高质感动效兜底] ${slot}.mp4`);
  }
}

const ts = `// 此文件由 scripts/sync-clips.mjs 自动生成，请勿手动编辑
export interface ClipSlotInfo {
  available: boolean;
  src: string | null;
  bytes: number;
}

export const CLIPS_MANIFEST: Record<'hook' | 'ready' | 'logo', ClipSlotInfo> = ${JSON.stringify(
  manifest,
  null,
  2,
)};
`;

fs.writeFileSync(MANIFEST_PATH, ts, 'utf-8');
console.log(`已刷新卡槽清单: ${path.relative(ROOT, MANIFEST_PATH)}`);
