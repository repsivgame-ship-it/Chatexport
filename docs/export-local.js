const enc=new TextEncoder();
const utf8=s=>enc.encode(s);
const escape=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const role=m=>m.role==='user'?'Nutzer':m.role==='assistant'?'KI':'Chat';
export const formats=['pdf','txt','html','md','docx','json','csv'];
const mime={pdf:'application/pdf',txt:'text/plain;charset=utf-8',html:'text/html;charset=utf-8',md:'text/markdown;charset=utf-8',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',json:'application/json;charset=utf-8',csv:'text/csv;charset=utf-8',zip:'application/zip'};
const meta=c=>[c.provider,c.source,c.exportedAt].filter(Boolean).join(' · ');
const plain=c=>c.title+'\n'+meta(c)+'\n\n'+c.messages.map(m=>role(m)+'\n'+m.text).join('\n\n––––––––––––\n\n');
const markdown=c=>'# '+c.title+'\n\n'+meta(c)+'\n\n'+c.messages.map(m=>'## '+role(m)+'\n\n'+(m.markdown||m.text)).join('\n\n---\n\n');
const html=c=>'<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>'+escape(c.title)+'</title><style>body{font:16px/1.55 system-ui,sans-serif;max-width:860px;margin:40px auto;padding:0 20px;color:#172a2a}article{border:1px solid #dce7e2;border-radius:12px;padding:18px;margin:16px 0;white-space:pre-wrap;overflow-wrap:anywhere}article.user{background:#eaf4ef}h2{font-size:14px;color:#176e55;margin:0 0 12px}small{color:#60706e;overflow-wrap:anywhere}@media print{body{margin:0}}</style></head><body><h1>'+escape(c.title)+'</h1><small>'+escape(meta(c))+'</small>'+c.messages.map(m=>'<article class="'+(m.role==='user'?'user':'assistant')+'"><h2>'+role(m)+'</h2>'+escape(m.text)+'</article>').join('')+'</body></html>';
const csvCell=v=>{let s=String(v??'');if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
const csv=c=>'\uFEFF'+[['Nummer','Rolle','Nachricht'],...c.messages.map((m,i)=>[i+1,role(m),m.text])].map(r=>r.map(csvCell).join(',')).join('\r\n');
function join(parts){const n=parts.reduce((s,p)=>s+p.length,0);if(n>60_000_000)throw Error('Export überschreitet 60 MB.');const out=new Uint8Array(n);let i=0;for(const p of parts){out.set(p,i);i+=p.length;}return out;}
function header(n){const data=new Uint8Array(n),v=new DataView(data.buffer);return {data,u16:(i,x)=>v.setUint16(i,x,true),u32:(i,x)=>v.setUint32(i,x,true)};}
const crcTable=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;crcTable[n]=c>>>0;}
export function crc32(a){let c=0xffffffff;for(const x of a)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
export function zipFiles(files){
  let offset=0;const chunks=[],central=[];
  for(const [name,value] of Object.entries(files)){
    const filename=utf8(name),data=typeof value==='string'?utf8(value):value,crc=crc32(data);
    const l=header(30);l.u32(0,0x04034b50);l.u16(4,20);l.u16(6,0x800);l.u32(14,crc);l.u32(18,data.length);l.u32(22,data.length);l.u16(26,filename.length);
    const c=header(46);c.u32(0,0x02014b50);c.u16(4,20);c.u16(6,20);c.u16(8,0x800);c.u32(16,crc);c.u32(20,data.length);c.u32(24,data.length);c.u16(28,filename.length);c.u32(42,offset);
    chunks.push(l.data,filename,data);central.push(c.data,filename);offset+=l.data.length+filename.length+data.length;
  }
  const directory=join(central),end=header(22),count=Object.keys(files).length;end.u32(0,0x06054b50);end.u16(8,count);end.u16(10,count);end.u32(12,directory.length);end.u32(16,offset);
  return join([...chunks,directory,end.data]);
}
export function docx(c){
  const clean=s=>escape(String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,''));
  const p=(s,size,bold)=>'<w:p><w:r><w:rPr><w:sz w:val="'+size+'"/>'+(bold?'<w:b/>':'')+'</w:rPr><w:t xml:space="preserve">'+clean(s)+'</w:t></w:r></w:p>';
  const content=p(c.title,40,true)+p(meta(c),20,false)+c.messages.map(m=>p(role(m),28,true)+String(m.text).split('\n').map(l=>p(l,22,false)).join('')).join('');
  return zipFiles({
    '[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+content+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>'
  });
}
// Raster pages allow local PDF generation without font downloads or a server.
// Text remains visible but is not searchable. Print the HTML export for selectable text.
export function pdfFromJpegs(pages){
  const objects=[null,null];
  for(const page of pages){
    const base=objects.length+1,img=base+1,content=base+2;
    objects.push(utf8('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 '+img+' 0 R >> >> /Contents '+content+' 0 R >>'));
    objects.push(join([utf8('<< /Type /XObject /Subtype /Image /Width '+page.width+' /Height '+page.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+page.bytes.length+' >>\nstream\n'),page.bytes,utf8('\nendstream')]));
    const command=utf8('q 595.28 0 0 841.89 0 0 cm /Im0 Do Q\n');
    objects.push(join([utf8('<< /Length '+command.length+' >>\nstream\n'),command,utf8('endstream')]));
  }
  objects[0]=utf8('<< /Type /Catalog /Pages 2 0 R >>');
  objects[1]=utf8('<< /Type /Pages /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] /Count '+pages.length+' >>');
  const chunks=[utf8('%PDF-1.4\n')],offsets=[0];let length=chunks[0].length;
  for(let i=0;i<objects.length;i++){offsets.push(length);const part=join([utf8((i+1)+' 0 obj\n'),objects[i],utf8('\nendobj\n')]);chunks.push(part);length+=part.length;}
  chunks.push(utf8('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+length+'\n%%EOF\n'));
  return join(chunks);
}
async function pdf(c){
  const w=1240,h=1754,margin=96;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');const pages=[];let y=margin;
  const start=()=>{ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.fillStyle='#176e55';ctx.font='bold 22px system-ui';ctx.fillText('ChatExport',margin,50);ctx.fillStyle='#172a2a';y=margin;};
  async function finish(){ctx.fillStyle='#60706e';ctx.font='20px system-ui';ctx.fillText(String(pages.length+1),w-margin,h-40);const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.91));if(!blob)throw Error('PDF-Seite konnte nicht erzeugt werden.');pages.push({width:w,height:h,bytes:new Uint8Array(await blob.arrayBuffer())});if(pages.length>150)throw Error('PDF überschreitet 150 Seiten.');}
  async function lines(text,size,bold=false,color='#172a2a'){
    const font=(bold?'bold ':'')+size+'px system-ui,sans-serif',step=Math.ceil(size*1.48);
    const line=async t=>{if(y+step>h-margin){await finish();start();}ctx.font=font;ctx.fillStyle=color;ctx.fillText(t,margin,y+size);y+=step;};
    ctx.font=font;
    for(const paragraph of String(text).split('\n')){
      if(!paragraph){await line('');continue;}
      // Line wrapping by Unicode code point, including long code/URLs.
      let s='';
      for(const token of paragraph.match(/\S+\s*|\s+/gu)||[]){
        if(s&&ctx.measureText(s+token).width>w-2*margin){await line(s.trimEnd());s='';}
        if(ctx.measureText(token).width>w-2*margin){
          for(const ch of token){if(s&&ctx.measureText(s+ch).width>w-2*margin){await line(s);s='';}s+=ch;}
        }else s+=token;
      }
      if(s)await line(s.trimEnd());
    }
  }
  start();await lines(c.title,47,true);await lines(meta(c),22,false,'#60706e');y+=28;
  for(const m of c.messages){await lines(role(m),27,true,'#176e55');await lines(m.text,28);y+=20;}
  await finish();return pdfFromJpegs(pages);
}
export async function makeFile(c,format){
  switch(format){
    case 'txt':return utf8(plain(c));case 'html':return utf8(html(c));case 'md':return utf8(markdown(c));case 'csv':return utf8(csv(c));case 'json':return utf8(JSON.stringify(c,null,2));case 'docx':return docx(c);case 'pdf':return pdf(c);default:throw Error('Unbekanntes Format.');
  }
}
export async function exportFiles(c,selected){
  if(!selected.length)throw Error('Bitte mindestens ein Format auswählen.');
  let bytes,extension=selected.length===1?selected[0]:'zip';
  if(extension==='zip'){const files={};for(const f of selected)files['chat.'+f]=await makeFile(c,f);bytes=zipFiles(files);}else bytes=await makeFile(c,extension);
  return {blob:new Blob([bytes],{type:mime[extension]}),filename:'chat.'+extension};
}
