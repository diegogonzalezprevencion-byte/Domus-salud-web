/* Generador XLSX local (OOXML + ZIP sin comprimir). No servicios externos ni CDN. */
(function (root) {
  'use strict';
  const utf8=new TextEncoder();
  const xml=(s)=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
  function crc32(bytes) {
    let crc=0xffffffff;
    for(const byte of bytes){crc^=byte;for(let b=0;b<8;b++)crc=(crc&1)?(crc>>>1)^0xedb88320:crc>>>1;}
    return (crc^0xffffffff)>>>0;
  }
  function zipStored(entries) {
    const local=[],central=[];let offset=0;
    const number=(view,at,value,len)=>len===2?view.setUint16(at,value,true):view.setUint32(at,value,true);
    for(const [filename,content] of entries){
      const name=utf8.encode(filename), data=utf8.encode(content), crc=crc32(data);
      const localHeader=new Uint8Array(30+name.length),h=new DataView(localHeader.buffer);
      number(h,0,0x04034b50,4);number(h,4,20,2);number(h,6,0x0800,2);number(h,8,0,2);
      number(h,14,crc,4);number(h,18,data.length,4);number(h,22,data.length,4);
      number(h,26,name.length,2);localHeader.set(name,30);
      const centralHeader=new Uint8Array(46+name.length),c=new DataView(centralHeader.buffer);
      number(c,0,0x02014b50,4);number(c,4,20,2);number(c,6,20,2);number(c,8,0x0800,2);
      number(c,16,crc,4);number(c,20,data.length,4);number(c,24,data.length,4);
      number(c,28,name.length,2);number(c,42,offset,4);centralHeader.set(name,46);
      local.push(localHeader,data);central.push(centralHeader);
      offset+=localHeader.length+data.length;
    }
    const centralSize=central.reduce((n,bytes)=>n+bytes.length,0);
    const end=new Uint8Array(22),e=new DataView(end.buffer);
    number(e,0,0x06054b50,4);number(e,8,entries.length,2);number(e,10,entries.length,2);
    number(e,12,centralSize,4);number(e,16,offset,4);
    return new Blob([...local,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  }
  function makeXlsx(rows, sheetName="Entrevistas") {
    const cell=(v)=>typeof v==='number'&&Number.isFinite(v)?`<c t="n"><v>${v}</v></c>`:`<c t="inlineStr"><is><t xml:space="preserve">${xml(String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,''))}</t></is></c>`;
    const sheet=`<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData>${rows.map((r,i)=>`<row r="${i+1}">${r.map(cell).join('')}</row>`).join('')}</sheetData></worksheet>`;
    return zipStored([['[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],['_rels/.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],['xl/workbook.xml',`<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xml(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`],['xl/_rels/workbook.xml.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],['xl/worksheets/sheet1.xml',sheet]]);
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={makeXlsx};
  if(root)root.DomusInterviewXlsx={makeXlsx};
})(typeof window!=='undefined'?window:undefined);
