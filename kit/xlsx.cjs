// Single-sheet OOXML export. Plain strings stay strings, even if they start with "=".
'use strict';
const { crc32, deflateRawSync } = require('node:zlib');

function zip(parts) {
  const blocks=[], index=[];
  let offset=0;
  for (const [path,xml] of Object.entries(parts)) {
    const name=Buffer.from(path), data=Buffer.from(xml,'utf8'), body=deflateRawSync(data);
    const local=Buffer.alloc(30), central=Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50);
    local.writeUInt16LE(20,4);
    local.writeUInt16LE(8,8);
    local.writeUInt16LE(0x5821,12);
    local.writeUInt32LE(crc32(data),14);
    local.writeUInt32LE(body.length,18);
    local.writeUInt32LE(data.length,22);
    local.writeUInt16LE(name.length,26);
    central.writeUInt32LE(0x02014b50);
    central.writeUInt16LE(20,4);
    local.copy(central,6,4,30);
    central.writeUInt32LE(offset,42);
    blocks.push(local,name,body);
    index.push(central,name);
    offset += local.length+name.length+body.length;
  }
  const dir=Buffer.concat(index), count=index.length/2, end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(count,8); end.writeUInt16LE(count,10);
  end.writeUInt32LE(dir.length,12); end.writeUInt32LE(offset,16);
  return Buffer.concat([...blocks,dir,end]);
}

function escapeXml(value) {
  const s=String(value??'');
  if(s.length>32767) throw RangeError('Nội dung ô quá dài');
  return s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function xlsx({ headers, rows }) {
  if (!headers.length || headers.length>26 || rows.length>100000 ||
      rows.some(r=>r.length!==headers.length)) throw RangeError('Kiểm tra số cột và số dòng Excel');
  const col=i=>String.fromCharCode(65+i);
  const sheet=[headers,...rows].map((r,y)=>{
    const cells=r.map((v,x)=>{
      const ref=col(x)+(y+1);
      if(y && Number.isFinite(v)) return '<c r="'+ref+'" t="n"><v>'+v+'</v></c>';
      return '<c r="'+ref+'" t="inlineStr" s="'+(y?0:1)+'"><is><t xml:space="preserve">'+escapeXml(v)+'</t></is></c>';
    });
    return '<row r="'+(y+1)+'">'+cells.join('')+'</row>';
  }).join('');
  const ss='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const pr='http://schemas.openxmlformats.org/package/2006/relationships';
  const ct='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const range='A1:'+col(headers.length-1)+(rows.length+1);
  const parts={
    '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+ct+'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+ct+'worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="'+ct+'styles+xml"/></Types>',
    '_rels/.rels':'<Relationships xmlns="'+pr+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml':'<workbook xmlns="'+ss+'" xmlns:r="'+rel+'"><sheets><sheet name="Báo cáo" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':'<Relationships xmlns="'+pr+'"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>',
    'xl/styles.xml':'<styleSheet xmlns="'+ss+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF12585D"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
    'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+ss+'"><dimension ref="'+range+'"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="'+headers.length+'" width="26" customWidth="1"/></cols><sheetData>'+sheet+'</sheetData><autoFilter ref="'+range+'"/></worksheet>'
  };
  return zip(parts);
}
module.exports={xlsx};
