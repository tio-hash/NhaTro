// Local preflight for the student project. Never installs or uploads anything.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const http=require('node:http');
const root=__dirname;
const out=path.join(root,'.local','kiem-tra');
const pass=s=>console.log('[OK] '+s);
const warn=s=>console.log('[LUU Y] '+s);
async function main() {
  const major=Number(process.versions.node.split('.')[0]);
  assert(major>=24,'Hãy dùng Node.js 24 hoặc 26 LTS, rồi mở lại VS Code.');
  pass('Node.js '+process.version+' ('+process.platform+' '+process.arch+')');
  fs.mkdirSync(out,{recursive:true});
  const statusFile=path.join(out,'result.json');
  fs.writeFileSync(statusFile,JSON.stringify({ready:false}));
  for(const rel of ['PROMPT_CODEX.md','DE_BAI.md','NGHIEM_THU.md','kit/README.md'])
    fs.accessSync(path.join(root,rel),fs.constants.R_OK);
  let git=false, browser=false;
  try {
    const version=execFileSync('git',['--version'],{encoding:'utf8',timeout:7000,windowsHide:true}).trim();
    pass(version); git=true;
  } catch {warn('Thiếu Git trong PATH. Cần Git hoặc GitHub Desktop để đưa bài lên GitHub sau.');}

  const {openDb}=require('./kit/sqlite.cjs');
  const tmp=fs.mkdtempSync(path.join(out,'db-')),filename=path.join(tmp,'thu.sqlite');
  let db;
  try {
    db=openDb(filename);
    db.exec('CREATE TABLE room(code TEXT PRIMARY KEY); BEGIN;');
    db.prepare('INSERT INTO room VALUES (?)').run('A101');
    db.exec('COMMIT; BEGIN; DELETE FROM room; ROLLBACK;');
    db.close();db=openDb(filename);
    assert.equal(db.prepare('SELECT code FROM room').get().code,'A101');
    assert.equal(db.prepare('PRAGMA foreign_keys').get().foreign_keys,1);
    pass('SQLite đọc, ghi tệp, khóa ngoại và rollback');
  } finally {
    if(db?.isOpen!==false) db?.close();
    fs.rmSync(tmp,{recursive:true,force:true});
  }
  const srv=http.createServer((req,res)=>res.end('OK'));
  await new Promise((resolve,reject)=>{srv.on('error',reject);srv.listen(0,'127.0.0.1',resolve);});
  try {
    const url='http://127.0.0.1:'+srv.address().port+'/';
    assert.equal(await (await fetch(url,{signal:AbortSignal.timeout(6000)})).text(),'OK');
    pass('Máy chủ HTTP dùng 127.0.0.1 với cổng trống');
  } finally { srv.closeAllConnections();srv.close(); }
  const sample={
    title:'Kiểm tra hóa đơn mẫu', subtitle:'Dữ liệu giả lập cho phòng A101',
    headers:['Khoản thu','Số lượng','Đơn giá (đ)','Thành tiền (đ)'], widths:[1.25,0.8,1,1.15],
    rows:[['Tiền phòng',1,3000000,3000000],['Điện (kWh)',50,3500,175000],['Nước (m³)',4,15000,60000],
      ['Internet',1,100000,100000],['Giữ xe',1,80000,80000],['Vệ sinh',1,50000,50000]]
  };
  const total=sample.rows.reduce((sum,row)=>sum+row[3],0);
  assert.equal(total,3465000);
  sample.rows.push(['Tổng cộng','','',total],['Đã thu','','',2000000],['Còn phải thu','','',total-2000000]);
  const {pdf}=require('./kit/pdf.cjs'), {xlsx}=require('./kit/xlsx.cjs');
  const p=pdf(sample), x=xlsx(sample);
  assert(p.length>5000 && p.subarray(0,5).toString()==='%PDF-');
  assert(x.length>1000 && x.readUInt32LE(0)===0x04034b50);
  const run=fs.mkdtempSync(path.join(out,'mau-'));
  fs.writeFileSync(path.join(run,'thu.pdf'),p); fs.writeFileSync(path.join(run,'thu.xlsx'),x);
  pass('PDF và Excel mẫu tại '+path.relative(root,run));
  const {readMeter}=require('./kit/ocr.cjs');
  for(const digits of ['12345','60789','00432']) {
    const result=await readMeter(fs.readFileSync(path.join(root,'vi-du',digits+'.png')));
    assert.equal(result.digits,digits,'OCR đọc sai '+digits);
    pass('OCR '+digits+' · độ tin cậy '+result.confidence+'/100');
  }
  const {openBrowser}=require('./kit/browser.cjs');
  let instance;
  try {
    instance=await openBrowser();
    const page=await instance.newPage();
    await page.setContent('<main>Nhà trọ</main>');
    assert.equal(await page.textContent('main'),'Nhà trọ');
    pass('Trình duyệt cho kiểm thử tự động '+instance.version());browser=true;
  } catch(e) {warn('Chưa kiểm thử tự động bằng trình duyệt. Có thể kiểm tra thủ công. '+e.message.split('\n')[0]);}
  finally {if(instance) await instance.close();}
  fs.writeFileSync(statusFile,JSON.stringify({ready:true,node:process.version,git,browser,at:new Date().toISOString()},null,2));
  console.log('\nSAN SANG — có thể giao bài cho Codex. Đây là kiểm tra môi trường, chưa kiểm thử website.');
}
main().catch(e=>{
  console.error('\nCHUA SAN SANG — '+e.message);
  console.error('Đọc mục xử lý lỗi trong DOC_TRUOC.md. Chưa giao Codex viết ứng dụng.');
  process.exitCode=1;
});
