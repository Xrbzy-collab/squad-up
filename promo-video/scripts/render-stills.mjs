import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const TIMING_PATH = path.join(ROOT, 'src', 'generated', 'voiceover-timing.ts');
const OUT_DIR = path.join(ROOT, 'out', 'stills');

fs.mkdirSync(OUT_DIR, {recursive: true});

const content = fs.readFileSync(TIMING_PATH, 'utf-8');
const match = content.match(/export const SCENES_TIMING: SceneTiming\[\] = (\[[\s\S]*\]);/);
if (!match) {
  throw new Error('无法解析 voiceover-timing.ts 中的 SCENES_TIMING');
}
const scenes = JSON.parse(match[1]);
const byId = Object.fromEntries(scenes.map((s) => [s.id, s]));

const at = (id, ratio) => {
  const s = byId[id];
  if (!s) throw new Error(`缺少场景: ${id}`);
  return s.startFrame + Math.min(s.durationInFrames - 2, Math.max(1, Math.round(s.durationInFrames * ratio)));
};

const showSafeZone = process.env.SHOW_SAFE_ZONE === '1';

const shots = [
  {name: '01a-hook-pain.png', frame: at('hook', 0.42)},
  {name: '01b-hook-logo.png', frame: at('hook', 0.78)},
  {name: '02-squad-switch.png', frame: at('squad', 0.62)},
  {name: '03a-create-catalog.png', frame: at('create', 0.3)},
  {name: '03b-create-tags-default.png', frame: at('create', 0.92)},
  {name: '04-clipboard-closeup.png', frame: at('clipboard', 0.74)},
  {name: '05a-room-ready-notify.png', frame: at('ready', 0.34)},
  {name: '05b-room-all-ready.png', frame: at('ready', 0.61)},
  {name: '05c-ready-climax.png', frame: at('ready', 0.85)},
  {name: '06-outro.png', frame: at('outro', 0.68)},
];

const remotionBin = path.join(
  ROOT,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'remotion.cmd' : 'remotion',
);

const propsJson = JSON.stringify({showSafeZone});

for (const shot of shots) {
  const outPath = path.join(OUT_DIR, shot.name);
  console.log(`导出关键帧 ${shot.name} (frame ${shot.frame})...`);
  execFileSync(
    remotionBin,
    ['still', 'src/index.ts', 'ReadyLemaDouyinPromo', outPath, `--frame=${shot.frame}`, `--props=${propsJson}`],
    {cwd: ROOT, stdio: 'inherit'},
  );
}

console.log(`\n全部关键帧已导出至: ${path.relative(ROOT, OUT_DIR)}`);
