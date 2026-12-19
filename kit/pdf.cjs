// A4, embedded DejaVu Sans, Unicode text and automatic table pagination.
// Inputs are plain text and numbers, no HTML or remote resources.
'use strict';
const fs=require('node:fs'), path=require('node:path'), {deflateSync}=require('node:zlib');
const metrics=require('../vendor/widths.json');
const asBuffer=v=>Buffer.isBuffer(v)?v:Buffer.from(v,'binary');
const join=items=>Buffer.concat(items.map(asBuffer));
let font;
function stream(data,params='') {
  const body=deflateSync(asBuffer(data));
  return join(['<< /Length '+body.length+' /Filter /FlateDecode '+params+' >>\nstream\n',body,'\nendstream']);
}
function document(objects) {
  const parts=[asBuffer('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n')], offsets=[];
  let pos=parts[0].length;
  for(const obj of objects) {
    offsets.push(pos);
    const item=join([offsets.length+' 0 obj\n',obj,'\nendobj\n']);
    pos+=item.length; parts.push(item);
  }
  const count=objects.length+1;
  parts.push(asBuffer('xref\n0 '+count+'\n0000000000 65535 f \n'+
    offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+
    'trailer\n<< /Size '+count+' /Root 1 0 R >>\nstartxref\n'+pos+'\n%%EOF\n'));
  return Buffer.concat(parts);
}
const hex=n=>n.toString(16).padStart(4,'0');
const print=v=>typeof v==='number'?v.toLocaleString('vi-VN',{maximumFractionDigits:4}):String(v??'');
const clean=v=>[...print(v).normalize('NFC').replace(/\s+/g,' ').trim()].map(c=>metrics[c.codePointAt(0)]?c:'?').join('');
const measure=(s,size)=>[...s].reduce((n,c)=>n+metrics[c.codePointAt(0)][1]*size/1000,0);
function wrap(value,size,maxWidth) {
  const lines=[]; let line='';
  for(const word of clean(value).split(' ')) {
    if(line && measure(line+' '+word,size)>maxWidth) {lines.push(line);line='';}
    if(line) line+=' ';
    for(const c of word) {
      if(line && measure(line+c,size)>maxWidth) {lines.push(line);line='';}
      line+=c;
    }
  }
  return [...lines,line];
}
function pdf({title,subtitle='',headers,rows,widths,footer=''}) {
  const n=headers.length;
  if(!n || n>9 || rows.some(r=>r.length!==n)) throw Error('Bảng PDF cần 1–9 cột và đủ ô mỗi dòng');
  const weights=widths||Array(n).fill(1);
  if(weights.length!==n || weights.some(v=>!Number.isFinite(v)||v<=0)) throw Error('Sai tỷ lệ cột');
  const total=weights.reduce((a,b)=>a+b,0), cols=weights.map(w=>515*w/total);
  if(cols.some(w=>w<30)) throw Error('Cột PDF quá hẹp');
  const cids=new Map(), cps=[0], pages=[];
  const ink='0.07 0.15 0.22', teal='0.04 0.34 0.34', grey='0.28 0.37 0.44';
  let ops=[],y;
  function text(value,x,top,size,color=ink) {
    const s=clean(value);
    const encoded=[...s].map(c=>{
      const cp=c.codePointAt(0);
      if(!cids.has(cp)) {cids.set(cp,cps.length);cps.push(cp);}
      return hex(cids.get(cp));
    }).join('');
    ops.push('BT /F '+size+' Tf '+color+' rg '+x.toFixed(2)+' '+(842-top)+' Td <'+encoded+'> Tj ET');
  }
  function rect(x,top,w,h,color) {
    ops.push(color+' rg '+x+' '+(842-top-h)+' '+w+' '+h+' re f');
  }
  function row(data,i) {
    const head=i===-1, cells=data.map((v,j)=>wrap(v,10,cols[j]-14));
    const h=Math.max(...cells.map(c=>c.length))*14+12;
    if(h>600) throw Error('Hãy chia nhỏ nội dung hàng PDF');
    if(!head && y+h>780) start();
    if(y+h>780) throw Error('Tiêu đề hoặc dòng PDF quá dài');
    if(head || i%2===1) rect(40,y,515,h,head?teal:'0.94 0.97 0.97');
    let x=40;
    cells.forEach((lines,j)=>{
      lines.forEach((s,k)=>text(s,x+(typeof data[j]==='number'?cols[j]-7-measure(s,10):7),
        y+16+14*k,10,head?'1 1 1':ink));
      x+=cols[j];
    });
    y+=h;
  }
  function start() {
    ops=[]; pages.push(ops);y=52;
    text('QUẢN LÝ NHÀ TRỌ',40,y,10,teal);
    y+=33;
    for(const s of wrap(title,21,515)) {text(s,40,y,21);y+=27;}
    for(const s of wrap(subtitle,10,515)) if(s) {text(s,40,y-3,10,grey);y+=15;}
    y+=6;row(headers,-1);
  }
  start();rows.forEach(row);
  if(footer) {
    const lines=wrap(footer,12,501);
    if(y+lines.length*18+25>780) start();
    if(y+lines.length*18+25>780) throw Error('Phần tổng kết quá dài');
    y+=10;rect(40,y,515,1,teal);
    for(const s of lines) {y+=18;text(s,47,y,12,teal);}
  }
  pages.forEach((p,i)=>{ops=p;rect(40,795,515,0.6,'0.78 0.83 0.86');text('Trang '+(i+1)+' / '+pages.length,40,813,9,grey);});
  const map=Buffer.alloc(cps.length*2);
  const widthsPdf=cps.slice(1).map((cp,i)=>{
    map.writeUInt16BE(metrics[cp][0],2*(i+1));return metrics[cp][1];
  });
  const cmap=['/CIDInit /ProcSet findresource begin','12 dict begin','begincmap',
    '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def',
    '/CMapName /VN def','/CMapType 2 def','1 begincodespacerange','<0000> <FFFF>','endcodespacerange'];
  for(let i=1;i<cps.length;i+=100) {
    const group=cps.slice(i,i+100);
    cmap.push(group.length+' beginbfchar',...group.map((cp,k)=>'<'+hex(i+k)+'> <'+hex(cp)+'>'),'endbfchar');
  }
  cmap.push('endcmap','CMapName currentdict /CMap defineresource pop','end','end');
  if(!font) {
    const ttf=fs.readFileSync(path.join(__dirname,'../vendor/DejaVuSans.ttf'));
    font=stream(ttf,'/Length1 '+ttf.length);
  }
  const objs=[
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((p,i)=>(9+2*i)+' 0 R').join(' ')+'] >>',
    '<< /Type /Font /Subtype /Type0 /BaseFont /DejaVuSans /Encoding /Identity-H /DescendantFonts [4 0 R] /ToUnicode 8 0 R >>',
    '<< /Type /Font /Subtype /CIDFontType2 /BaseFont /DejaVuSans /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor 5 0 R /CIDToGIDMap 7 0 R /W [1 ['+widthsPdf.join(' ')+']] >>',
    '<< /Type /FontDescriptor /FontName /DejaVuSans /Flags 32 /FontBBox [-1021 -463 1794 1233] /ItalicAngle 0 /Ascent 928 /Descent -236 /CapHeight 729 /StemV 80 /FontFile2 6 0 R >>',
    font,stream(map),stream(cmap.join('\n'))
  ];
  pages.forEach((p,i)=>objs.push(
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F 3 0 R >> >> /Contents '+(10+2*i)+' 0 R >>',
    stream(p.join('\n'))));
  return document(objs);
}
module.exports={pdf};
