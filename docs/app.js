import {identify,bookmarklet,rules} from './capture.js';
import {exportFiles} from './export-local.js';
const $=id=>document.getElementById(id);
const formatList=[['pdf','PDF','Druck & Archiv'],['txt','TXT','Klartext'],['html','HTML','Offline-Webseite'],['md','Markdown','Strukturierter Text'],['docx','Word','Bearbeitbares DOCX'],['json','JSON','Strukturierte Daten'],['csv','CSV','Tabellen & Analyse']];
let imported=null;
const selected=()=>[...document.querySelectorAll('#formats input:checked')].map(e=>e.value);
function updateForm(){const n=selected().length;$('toggleAll').textContent=n===formatList.length?'Auswahl leeren':'Alle wählen';$('submitText').textContent=n>1?'ZIP exportieren ('+n+' Formate)':'Chat exportieren';}
for(const [id,title,sub] of formatList){
  const label=document.createElement('label');label.className='format';
  const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.value=id;checkbox.checked=id==='pdf';checkbox.addEventListener('change',updateForm);
  const strong=document.createElement('strong');strong.textContent=title;const small=document.createElement('small');small.textContent=sub;label.append(checkbox,strong,small);$('formats').append(label);
}
$('toggleAll').addEventListener('click',()=>{const all=selected().length===formatList.length;document.querySelectorAll('#formats input').forEach(e=>e.checked=!all);updateForm();});
function status(text,type=''){$('status').hidden=false;$('status').className='status '+type;$('status').textContent=text;}
function normalize(value){
  if(!value||!Array.isArray(value.messages)||!value.messages.length)throw Error('Keine Nachrichten im JSON gefunden.');
  const messages=value.messages.map(m=>{if(typeof m.text!=='string')throw Error('Ungültige Chatnachricht.');return {role:['user','assistant'].includes(m.role)?m.role:'chat',text:m.text,...(typeof m.markdown==='string'?{markdown:m.markdown}:{})};}).filter(m=>m.text.trim());
  if(!messages.length)throw Error('Der Chat ist leer.');
  const data={schemaVersion:1,title:String(value.title||'KI-Chat').slice(0,200),provider:String(value.provider||'Import').slice(0,50),source:typeof value.source==='string'?value.source.slice(0,2000):'',exportedAt:new Date().toISOString(),verification:String(value.verification||'manual-import'),messageCount:messages.length,messages};
  if(JSON.stringify(data).length>3_000_000)throw Error('Der Chat überschreitet das Limit von 3 MB.');
  return data;
}
function parse(text){
  if(text.length>3_000_000)throw Error('Datei ist zu groß.');
  if(!text.trim())throw Error('Bitte zuerst einen Chat importieren.');
  if(text.trim().startsWith('{')){
    try{const o=JSON.parse(text);if(o.messages)return normalize(o);}catch(e){if(e instanceof SyntaxError){}else throw e;}
  }
  const segments=text.split(/\n(?=(?:Nutzer|User|Mensch|You|KI|Assistant|Assistent|ChatGPT|Claude|Gemini|Grok):?\s*(?:\n|$))/i);
  const messages=segments.map(s=>{const match=s.match(/^(Nutzer|User|Mensch|You|KI|Assistant|Assistent|ChatGPT|Claude|Gemini|Grok):?\s*\n/i);return {role:match?/^(Nutzer|User|Mensch|You)$/i.test(match[1])?'user':'assistant':'chat',text:match?s.slice(match[0].length).trim():s.trim()};});
  return normalize({title:'KI-Chat',source:'',messages});
}
function importData(data){imported=data;$('content').value=data.messages.map(m=>(m.role==='user'?'Nutzer\n':m.role==='assistant'?'KI\n':'')+m.text).join('\n\n');$('importInfo').textContent=data.messageCount+' Nachrichten · '+data.provider+' · '+(data.verification==='stable-dom-heuristic'?'Ladeprüfung durchgeführt':'Vollständigkeit selbst prüfen');}
$('content').addEventListener('input',()=>{imported=null;try{const data=parse($('content').value);$('importInfo').textContent=data.messageCount+' Textabschnitte erkannt · Vollständigkeit selbst prüfen';}catch{$('importInfo').textContent='Noch kein Chat importiert.';}});
$('clear').addEventListener('click',()=>{imported=null;$('content').value='';$('file').value='';$('importInfo').textContent='Noch kein Chat importiert.';$('status').hidden=true;});
$('file').addEventListener('change',async()=>{try{const file=$('file').files[0];if(!file)return;if(file.size>3_000_000)throw Error('Datei ist zu groß.');importData(parse(await file.text()));status('Datei erfolgreich importiert.','success');}catch(e){status(e.message,'error');}});
$('url').addEventListener('input',()=>{try{const {rule}=identify($('url').value.trim());$('provider').textContent=rule.name;$('provider').hidden=false;}catch{$('provider').hidden=true;}});
$('actionExport').addEventListener('click',()=>{
  let source;
  try{source=identify($('url').value.trim());}catch(e){status(e.message,'error');return;}
  const picks=selected(),format=picks.length===1?picks[0]:'zip';
  const actionUrl='https://github.com/repsivgame-ship-it/Chatexport/actions/workflows/export-chat.yml';
  window.open(actionUrl,'_blank','noopener,noreferrer');
  navigator.clipboard?.writeText(source.url).then(()=>status('Link kopiert. In GitHub „Run workflow“ öffnen, Link einfügen und Format '+format+' wählen.','success')).catch(()=>status('Kopiere den Link aus dem Eingabefeld. In GitHub „Run workflow“ öffnen und Format '+format+' wählen.'));
});
$('openChat').addEventListener('click',()=>{try{const {url}=identify($('url').value.trim());window.open(url,'_blank','noopener,noreferrer');}catch(e){status(e.message,'error');}});
$('bookmark').href=bookmarklet;
$('copyBookmark').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(bookmarklet);status('Lesezeichen-Code kopiert. Speichere ihn als URL eines neuen Lesezeichens.','success');}catch{status('Kopieren nicht möglich. Ziehe das Lesezeichen in die Browser-Lesezeichenleiste.','error');}});
$('direct').addEventListener('click',async()=>{
  let source;
  try{source=identify($('url').value.trim());}catch(e){status(e.message,'error');return;}
  $('direct').disabled=true;status('Öffentliche HTML-Seite wird direkt abgerufen …','loading');
  try{
    const response=await fetch(source.url,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error('Anbieter meldet HTTP '+response.status());
    const html=await response.text();if(html.length>8_000_000)throw Error('Seite ist zu groß.');
    const doc=new DOMParser().parseFromString(html,'text/html'),nodes=[];
    for(const [role,selectors] of [['user',source.rule.user],['assistant',source.rule.assistant]])for(const selector of selectors){
      const matches=[...doc.querySelectorAll(selector)].filter(n=>n.textContent.trim());
      if(matches.length){for(const n of matches.filter(n=>!matches.some(m=>m!==n&&m.contains(n))))nodes.push({role,n});break;}
    }
    nodes.sort((a,b)=>a.n.compareDocumentPosition(b.n)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
    const messages=nodes.map(({role,n})=>{n.querySelectorAll('button,script,style,svg,[aria-hidden="true"]').forEach(x=>x.remove());return {role,text:n.textContent.trim()};});
    if(!messages.some(m=>m.role==='user')||!messages.some(m=>m.role==='assistant'))throw Error('Keine vollständig erkennbaren Nachrichten im statischen HTML. Die Website benötigt wahrscheinlich JavaScript.');
    importData(normalize({title:doc.title,provider:source.rule.name,source:source.url,messages,verification:'static-html-unverified'}));
    status('Statische Nachrichten importiert. Vollständigkeit nicht bestätigt – bitte mit dem geöffneten Chat vergleichen.','success');
  }catch(e){status((e instanceof TypeError?'Direktabruf vom Anbieter/Browserschutz blockiert (CORS).':e.message)+'\nÖffne den Chat und nutze das Lesezeichen oder kopiere den geladenen Text.','error');}
  finally{$('direct').disabled=false;}
});
$('exportForm').addEventListener('submit',async e=>{
  e.preventDefault();$('submit').disabled=true;status('Datei wird lokal erstellt …','loading');
  try{
    const data=imported||parse($('content').value);
    const {blob,filename}=await exportFiles(data,selected());
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
    status('Export fertig · '+data.messageCount+' Abschnitte · '+filename+' · '+Math.max(1,Math.round(blob.size/1024))+' KB','success');
  }catch(err){status(err.message,'error');}finally{$('submit').disabled=false;}
});
const params=new URLSearchParams(location.search);if(params.has('url')){$('url').value=params.get('url');$('url').dispatchEvent(new Event('input'));}
updateForm();
