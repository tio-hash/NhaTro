'use strict';
const { chromium } = require('../vendor/playwright-core/index.js');
const fs = require('node:fs');
async function openBrowser() {
  const options = [];
  if (process.env.NHATRO_BROWSER) options.push({executablePath:process.env.NHATRO_BROWSER});
  if (process.platform === 'win32') {
    const roots=[process.env['ProgramFiles(x86)'],process.env.ProgramFiles,process.env.LOCALAPPDATA].filter(Boolean);
    for (const suffix of ['Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe']) {
      for (const root of roots) {
        const p = require('node:path').join(root,suffix);
        if (fs.existsSync(p)) options.push({executablePath:p});
      }
    }
  } else {
    for (const p of ['/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']) {
      if (fs.existsSync(p)) options.push({executablePath:p});
    }
  }
  const errors = [];
  for(const opt of options) {
    try {
      return await chromium.launch({...opt, headless:true, timeout:15000});
    } catch (err) { errors.push(err.message.split('\n')[0]); }
  }
  throw Error('Không mở được Edge/Chrome. Kiểm tra đường dẫn NHATRO_BROWSER. ' + errors.join(' | '));
}
module.exports = { openBrowser };
