// Input is the cropped digit strip, converted to PNG by the browser.
// This module only recognizes text. It never writes to the database.
'use strict';
const { Worker, workerData, parentPort, isMainThread } = require('node:worker_threads');
const fs = require('node:fs');
const path = require('node:path');

async function recognize(png) {
  const createCore = require('../vendor/ocr/tesseract-core-lstm.js');
  const core = await createCore({});
  const trained = fs.readFileSync(path.join(__dirname, '../vendor/ocr/eng.traineddata'));
  core.FS.writeFile('/eng.traineddata', trained);
  const api = new core.TessBaseAPI();
  if (api.Init(null, 'eng', 1) !== 0) throw Error('Không khởi tạo được OCR');
  try {
    api.SetVariable('tessedit_char_whitelist', '0123456789.,');
    api.SetVariable('tessedit_pageseg_mode', '7');
    core.FS.writeFile('/input', png);
    if (api.SetImageFile(1, 0) === 1) throw Error('Không giải mã được ảnh');
    api.Recognize(null);
    const text = api.GetUTF8Text().trim();
    const confidence = api.MeanTextConf();
    const digits = /^\d{1,12}([.,]\d{1,3})?$/.test(text) ? text.replace(',', '.') : null;
    return { text, digits, confidence };
  } finally { api.End(); }
}

let busy = false;
async function readMeter(png) {
  if (!Buffer.isBuffer(png) || png.length < 33 || png.length > 3*1024*1024 ||
      png.toString('hex', 0, 8) !== '89504e470d0a1a0a' || png.readUInt32BE(8)!==13 ||
      png.toString('ascii',12,16) !== 'IHDR') throw Error('Cần ảnh PNG hợp lệ, tối đa 3 MiB');
  const w=png.readUInt32BE(16), h=png.readUInt32BE(20);
  if (!w || !h || w>4096 || h>2048 || w*h>4000000) throw Error('Hãy cắt sát vùng chỉ số');
  if (busy) throw Error('OCR đang bận, hãy thử lại');
  busy = true;
  let job, timer;
  try {
    return await new Promise((resolve, reject) => {
      job = new Worker(__filename,{workerData:{png}});
      timer = setTimeout(()=>reject(Error('OCR quá 30 giây, hãy thử ảnh khác')),30000);
      job.once('error', reject);
      job.once('exit', () => reject(Error('OCR đã dừng trước khi có kết quả')));
      job.once('message', result => result.error ? reject(Error(result.error)) : resolve(result));
    });
  } finally {
    clearTimeout(timer);
    try { if (job) await job.terminate(); } finally { busy = false; }
  }
}
if (!isMainThread && workerData?.png && require.main === module) {
  recognize(workerData.png).then(x=>parentPort.postMessage(x))
    .catch(e=>parentPort.postMessage({error:e.message}));
}
module.exports = {readMeter};
