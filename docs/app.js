'use strict';
const $=id=>document.getElementById(id);
const formatList=[['pdf','PDF','Druck & Archiv'],['txt','TXT','Klartext'],['html','HTML','Offline-Webseite'],['md','Markdown','Strukturierter Text'],['docx','Word','Bearbeitbares DOCX'],['json','JSON','Strukturierte Daten'],['csv','CSV','Tabellen & Analyse']];
const hostNames={'chatgpt.com':'ChatGPT','chat.openai.com':'ChatGPT','claude.ai':'Claude','gemini.google.com':'Gemini','grok.com':'Grok','www.grok.com':'Grok','www.perplexity.ai':'Perplexity','perplexity.ai':'Perplexity','copilot.microsoft.com':'Copilot','chat.deepseek.com':'DeepSeek'};
let endpoint='';
try{endpoint=localStorage.getItem('chatexport.backend')||window.CHATEXPORT_API||'';}catch{endpoint=window.CHATEXPORT_API||'';}
if(!endpoint&&!location.hostname.endsWith('.github.io')&&location.protocol!=='file:')endpoint=location.origin;
function safeEndpoint(raw){
  const u=new URL(raw);
  if(u.username||u.password||u.search||u.hash||u.pathname!=='/'||!(u.protocol==='https:'||u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('Bitte eine HTTPS-Backend-Adresse ohne Pfad eingeben.');
  return u.origin;
}
function selected(){return [...document.querySelectorAll('#formats input:checked')].map(e=>e.value);}
function updateForm(){
  const count=selected().length;
  $('toggleAll').textContent=count===formatList.length?'Auswahl leeren':'Alle wählen';
  $('submitText').textContent=count>1?'ZIP exportieren ('+count+' Formate)':'Chat exportieren';
}
for(const [id,title,sub] of formatList){
  const label=document.createElement('label');label.className='format';
  const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.value=id;checkbox.checked=id==='pdf';
  checkbox.addEventListener('change',updateForm);
  const strong=document.createElement('strong');strong.textContent=title;
  const small=document.createElement('small');small.textContent=sub;
  label.append(checkbox,strong,small);$('formats').append(label);
}
$('toggleAll').addEventListener('click',()=>{const all=selected().length===formatList.length;document.querySelectorAll('#formats input').forEach(e=>e.checked=!all);updateForm();});
$('url').addEventListener('input',()=>{
  let provider='';
  try{provider=hostNames[new URL($('url').value.trim()).hostname]||'';}catch{}
  $('provider').textContent=provider;$('provider').hidden=!provider;
});
function showStatus(text,type=''){
  $('status').hidden=false;$('status').className='status '+type;$('status').textContent=text;
}
function setExample(){
  const target=(endpoint||'https://dein-backend.example')+'/api/export';
  $('apiExample').textContent='curl -X POST '+target+' \\\n  -H "Content-Type: application/json" \\\n  -d \'{"url":"https://chatgpt.com/share/DEIN-LINK","format":"pdf"}\' \\\n  --output chat.pdf';
}
async function check(){
  if(!endpoint){$('connection').textContent='Noch kein Backend konfiguriert.';return;}
  $('connection').textContent='Verbindung wird geprüft …';
  try{
    const r=await fetch(endpoint+'/api/health',{signal:AbortSignal.timeout(20000),cache:'no-store'});
    if(!r.ok||!(await r.json()).ok)throw Error();
    $('connection').textContent='Backend erreichbar.';
  }catch{$('connection').textContent='Backend nicht erreichbar. Es könnte noch starten oder die Adresse ist falsch.';}
}
$('endpoint').value=endpoint;setExample();updateForm();
$('saveEndpoint').addEventListener('click',()=>{
  try{endpoint=safeEndpoint($('endpoint').value.trim());try{localStorage.setItem('chatexport.backend',endpoint);}catch{}setExample();check();}
  catch(e){$('connection').textContent=e.message;}
});
$('copyApi').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText($('apiExample').textContent);$('copyApi').textContent='Kopiert';}catch{$('copyApi').textContent='Bitte Beispiel manuell kopieren';}
});
$('exportForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const picks=selected();
  if(!picks.length){showStatus('Bitte mindestens ein Dateiformat auswählen.','error');return;}
  if(!endpoint){$('api').open=true;showStatus('Der Exportserver ist noch nicht verbunden. Trage unter „API & Verbindung“ eine Backend-Adresse ein.','error');return;}
  try{endpoint=safeEndpoint(endpoint);}catch(err){showStatus(err.message,'error');return;}
  const format=picks.length===1?picks[0]:'zip';
  const request={url:$('url').value.trim(),format,...(format==='zip'?{formats:picks}:{})};
  showStatus('Chat wird abgerufen und auf nachgeladene Nachrichten geprüft. Das kann etwa ein bis zwei Minuten dauern.','loading');
  $('submit').disabled=true;
  const start=Date.now();
  const interval=setInterval(()=>showStatus('Chat wird abgerufen und geprüft … '+Math.floor((Date.now()-start)/1000)+' s\nBei einem kalten Backend-Start kann es länger dauern.','loading'),1000);
  try{
    const response=await fetch(endpoint+'/api/export',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request),signal:AbortSignal.timeout(160000),cache:'no-store'});
    if(!response.ok){
      let detail;try{detail=(await response.json()).error;}catch{}
      throw Error(detail?.message ? detail.message+(detail.code?' ['+detail.code+']':'') : 'HTTP '+response.status());
    }
    const data=await response.blob();
    if(!data.size||data.type.includes('text/html')&&format!=='html'&&format!=='zip')throw Error('Der Server hat keine gültige Exportdatei zurückgegeben.');
    const filename=response.headers.get('Content-Disposition')?.match(/filename="([\w.-]+)"/)?.[1]||'chat.'+format;
    const url=URL.createObjectURL(data);const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
    showStatus('Export fertig. '+(response.headers.get('X-Message-Count')||'')+' Nachrichten erkannt.\n'+filename+' · '+Math.max(1,Math.round(data.size/1024))+' KB\nDie Ladeprüfung ist eine Heuristik, keine Vollständigkeitsgarantie.','success');
  }catch(err){
    showStatus(err.name==='TimeoutError'?'Zeitlimit überschritten. Prüfe den Link und versuche es erneut.':err instanceof TypeError?'Verbindung zum Backend fehlgeschlagen. Prüfe die Adresse oder versuche es später erneut.':err.message,'error');
  }finally{clearInterval(interval);$('submit').disabled=false;}
});
const params=new URLSearchParams(location.search);
if(params.has('url')){$('url').value=params.get('url');$('url').dispatchEvent(new Event('input'));}
