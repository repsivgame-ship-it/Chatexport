import http from 'node:http';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {identify,ExportError} from './providers.mjs';
import {launch,scrape} from './scrape.mjs';
import {formats,mime,render} from './formats.mjs';

const root=fileURLToPath(new URL('../docs/',import.meta.url));
const port=Number(process.env.PORT||8787);
const maxConcurrent=Math.max(1,Math.min(3,Number(process.env.MAX_CONCURRENT)||1));
const maxPerMinute=Math.max(1,Number(process.env.MAX_PER_MINUTE)||8);
const allowedOrigin=process.env.ALLOWED_ORIGIN||'*';
let active=0, starts=[];
function json(res,status,body){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(body));}
function cors(res){res.setHeader('Access-Control-Allow-Origin',allowedOrigin);res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Access-Control-Expose-Headers','Content-Disposition, X-Message-Count, X-Chat-Provider, X-Verification');res.setHeader('X-Content-Type-Options','nosniff');}
async function body(req){
  let bytes=0,parts=[];
  for await(const part of req){bytes+=part.length;if(bytes>8192)throw new ExportError('BODY_TOO_LARGE','Anfrage zu groß.',413);parts.push(part);}
  try{return JSON.parse(Buffer.concat(parts).toString('utf8'));}catch{throw new ExportError('INVALID_JSON','Ungültiger JSON-Inhalt.',400);}
}
function error(res,e){
  if(!res.headersSent) json(res,e.status||500,{ok:false,error:{code:e.code||'INTERNAL_ERROR',message:e instanceof ExportError?e.message:'Interner Exportfehler. Bitte später erneut versuchen.'}});
  else res.end();
}
const server=http.createServer(async(req,res)=>{
  cors(res);
  let u;
  try{u=new URL(req.url,'http://localhost');}catch{return json(res,400,{ok:false,error:{code:'INVALID_REQUEST',message:'Ungültige Anfrage.'}});}
  if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
  if(u.pathname==='/api/health'&&req.method==='GET')return json(res,200,{ok:true,version:'0.1.0',formats:[...formats,'zip'],busy:active>=maxConcurrent});
  if(u.pathname==='/api/export'&&req.method==='POST'){
    let browser,slot=false;
    try{
      const input=await body(req);
      if(!input||typeof input.url!=='string')throw new ExportError('INVALID_URL','URL fehlt.',400);
      identify(input.url);
      const format=input.format||'pdf';
      if(![...formats,'zip'].includes(format))throw new ExportError('INVALID_FORMAT','Dieses Exportformat ist nicht verfügbar.',400);
      const selected=input.formats===undefined?formats:input.formats;
      if(format==='zip'&&(!Array.isArray(selected)||!selected.length||selected.length>formats.length||selected.some(f=>!formats.includes(f))))throw new ExportError('INVALID_FORMAT','Ungültige ZIP-Auswahl.',400);
      starts=starts.filter(t=>Date.now()-t<60000);
      if(active>=maxConcurrent)throw new ExportError('BUSY','Der Server verarbeitet gerade einen anderen Export. Bitte etwas später erneut versuchen.',429);
      if(starts.length>=maxPerMinute)throw new ExportError('RATE_LIMIT','Zu viele Exporte in kurzer Zeit. Warte ungefähr eine Minute.',429);
      active++;slot=true;starts.push(Date.now());
      browser=await launch();
      const conversation=await scrape(input.url,browser);
      const data=await render(conversation,format,browser,format==='zip'?[...new Set(selected)]:formats);
      if(data.length>30_000_000)throw new ExportError('OUTPUT_TOO_LARGE','Die Exportdatei ist zu groß.',413);
      res.writeHead(200,{'Content-Type':mime[format],'Content-Disposition':`attachment; filename="chat-${conversation.provider.toLowerCase()}.${format}"`,'Content-Length':data.length,'Cache-Control':'no-store','X-Message-Count':String(conversation.messageCount),'X-Chat-Provider':conversation.provider,'X-Verification':conversation.verification});
      res.end(data);
    }catch(e){if(!(e instanceof ExportError))console.error('Export failed:',e?.name);error(res,e);}
    finally{try{if(browser)await browser.close();}finally{if(slot)active--;}}
    return;
  }
  if(req.method==='GET'){
    const files={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/styles.css':'styles.css','/github-export.js':'github-export.js','/capture.js':'capture.js','/export-local.js':'export-local.js'};
    const file=files[u.pathname];
    if(file){try{const data=await fs.readFile(path.join(root,file));res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'application/javascript; charset=utf-8','Cache-Control':'no-cache'});return res.end(data);}catch{}}
  }
  json(res,404,{ok:false,error:{code:'NOT_FOUND',message:'Endpunkt nicht gefunden.'}});
});
server.requestTimeout=420000;
server.headersTimeout=15000;
server.listen(port,'0.0.0.0',()=>console.log('ChatExport listening on '+port));
