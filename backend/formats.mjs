import {Document,Packer,Paragraph,TextRun,HeadingLevel} from 'docx';
import JSZip from 'jszip';
export const formats=['pdf','txt','html','md','docx','json','csv'];
export const mime={
  pdf:'application/pdf', txt:'text/plain;charset=utf-8', html:'text/html;charset=utf-8',
  md:'text/markdown;charset=utf-8',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  json:'application/json;charset=utf-8',csv:'text/csv;charset=utf-8',zip:'application/zip'
};
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const label=m=>m.role==='user'?'Nutzer':'KI';
const meta=c=>`${c.provider} · ${c.messageCount} Nachrichten · ${c.exportedAt}\nQuelle: ${c.source}`;
export function html(c){
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${esc(c.title)}</title><style>
  *{box-sizing:border-box}body{font:15px/1.6 system-ui,sans-serif;background:#f8fafc;color:#17233a;max-width:980px;margin:0 auto;padding:36px 22px}header{margin-bottom:28px}h1{font-size:30px;line-height:1.2;margin:0 0 10px;overflow-wrap:anywhere}small{color:#53647a;overflow-wrap:anywhere}article{border:1px solid #dfe5ec;border-radius:12px;padding:20px;margin:14px 0;background:white;overflow-wrap:anywhere}article.user{background:#e8f4ef;border-color:#cfe6dc}label{font-weight:700;color:#1b6751;display:block;margin-bottom:10px;text-transform:uppercase;font-size:12px;letter-spacing:1px}p{margin:8px 0}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#eef2f6;padding:12px;border-radius:7px;tab-size:2}code{font-family:monospace;font-size:.92em}table{border-collapse:collapse;max-width:100%;font-size:13px}td,th{border:1px solid #cbd5e1;padding:6px;vertical-align:top}th{background:#e9eef4}blockquote{border-left:3px solid #96b5aa;padding-left:12px;margin-left:0}a{color:#126657}footer{margin-top:24px;color:#53647a;font-size:12px}@media print{body{background:white;padding:0;max-width:none}article{break-inside:auto;margin:10px 0}label{break-after:avoid}pre,table{break-inside:auto}}
  </style></head><body><header><h1>${esc(c.title)}</h1><small>${esc(meta(c)).replace(/\n/g,'<br>')}</small></header>${c.messages.map(m=>`<article class="${m.role==='user'?'user':'assistant'}"><label>${label(m)}</label>${m.html||'<p>'+esc(m.text)+'</p>'}</article>`).join('')}<footer>Erstellt mit ChatExport · Automatische Ladeprüfung (keine Garantie bei Änderungen der Quellseite).</footer></body></html>`;
}
const plain=c=>`${c.title}\n${meta(c)}\n\n`+c.messages.map(m=>`${label(m)}\n${m.text}`).join('\n\n--------------------\n\n');
const markdown=c=>`# ${c.title.replace(/\n/g,' ')}\n\n${meta(c)}\n\n`+c.messages.map(m=>`## ${label(m)}\n\n${m.markdown||m.text}`).join('\n\n---\n\n');
const csvCell=v=>{let s=String(v??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
export async function render(c,format,browser,selected=formats){
  switch(format){
    case 'txt':return Buffer.from(plain(c));
    case 'html':return Buffer.from(html(c));
    case 'md':return Buffer.from(markdown(c));
    case 'json':return Buffer.from(JSON.stringify(c,null,2));
    case 'csv':return Buffer.from('\uFEFF'+[['Nummer','Rolle','Nachricht'],...c.messages.map((m,i)=>[i+1,m.role,m.text])].map(r=>r.map(csvCell).join(',')).join('\r\n'));
    case 'docx':{
      const children=[new Paragraph({text:c.title,heading:HeadingLevel.TITLE}),new Paragraph({text:meta(c)}),...c.messages.flatMap(m=>[
        new Paragraph({text:label(m),heading:HeadingLevel.HEADING_2}),
        ...m.text.split('\n').map(line=>new Paragraph({children:[new TextRun(line)],spacing:{after:100}}))
      ])];
      return Packer.toBuffer(new Document({sections:[{children}]}));
    }
    case 'pdf':{
      const page=await browser.newPage({serviceWorkers:'block'});
      try{await page.route('**/*',r=>r.abort());await page.setContent(html(c),{waitUntil:'load',timeout:10000});return Buffer.from(await page.pdf({format:'A4',printBackground:true,margin:{top:'15mm',bottom:'15mm',left:'14mm',right:'14mm'}}));}finally{await page.close();}
    }
    case 'zip':{
      const zip=new JSZip();
      for(const f of selected)zip.file('chat.'+f,await render(c,f,browser));
      return zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'});
    }
    default:throw Error('Unknown format');
  }
}
