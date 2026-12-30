import fs from 'node:fs';
import {Config} from '@remotion/cli/config';

const detectChromeExecutable = (): string | null => {
  const envPath = process.env.REMOTION_CHROME_EXECUTABLE;
  if (envPath && fs.existsSync(envPath)) {
    return envPath;
  }

  const localAppData = process.env.LOCALAPPDATA;
  const candidates = [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    ...(localAppData ? [`${localAppData}\\Google\\Chrome\\Application\\chrome.exe`] : []),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return null;
};

const chromeExecutable = detectChromeExecutable();
if (chromeExecutable) {
  Config.setBrowserExecutable(chromeExecutable);
  // Chrome 130+ / 158 使用本机可执行文件时必须配合 chrome-for-testing 模式
  Config.setChromeMode('chrome-for-testing');
}

Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
Config.setPixelFormat('yuv420p');
Config.setCodec('h264');
