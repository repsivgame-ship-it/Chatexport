import {identify,bookmarklet,rules} from './capture.js';
import {exportFiles} from './export-local.js';
import {GitHubExportClient,extractArtifact} from './github-export.js';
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
$('bookmark').href=bookmarklet;
$('copyBookmark').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(bookmarklet);status('Lesezeichen-Code kopiert. Speichere ihn als URL eines neuen Lesezeichens.','success');}catch{status('Kopieren nicht möglich. Ziehe das Lesezeichen in die Browser-Lesezeichenleiste.','error');}});
function saveBlob(blob,filename){
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),20000);
}
let client=null,branch='main',job=null,controller=null,prepared=null,connecting=false;
function busy(locked){
  $('submit').disabled=locked;$('connect').disabled=locked||connecting;
  $('disconnect').disabled=locked;$('repo').disabled=locked||!!client;
  $('token').disabled=locked||!!client;
}
function connectionUI(){
  $('connectionBadge').textContent=client?'Verbunden':'Nicht verbunden';
  $('disconnect').hidden=!client;$('connect').hidden=!!client;
  busy(!!controller);
}
$('connect').addEventListener('click',async()=>{
  if(connecting||controller)return;
  connecting=true;busy(true);
  let candidate;
  try{
    candidate=new GitHubExportClient($('repo').value,$('token').value.trim());
    const info=await candidate.connect();
    client?.clear();client=candidate;branch=info.branch;
    $('repo').value=info.repo;
    $('connectionInfo').textContent='Verbunden mit '+info.repo+' · Token bleibt nur in diesem Tab.';
    $('connectionPanel').open=false;
    status('GitHub verbunden. Du kannst jetzt hier exportieren.','success');
  }catch(e){candidate?.clear();$('connectionInfo').textContent=e.message;status(e.message,'error');}
  finally{$('token').value='';connecting=false;connectionUI();}
});
$('disconnect').addEventListener('click',()=>{
  if(controller)return;
  client?.clear();client=null;job=null;prepared=null;
  $('job').hidden=true;$('connectionInfo').textContent='Nicht verbunden. Für GitHub Actions wird Schreibzugriff benötigt.';
  connectionUI();status('Verbindung getrennt.');
});
function jobUI(state,detail){
  $('job').hidden=false;$('jobState').textContent=state;$('jobDetail').textContent=detail;
}
function resetJob(){
  prepared=null;$('download').hidden=true;$('downloadFallback').hidden=true;$('resume').hidden=true;
  $('jobLink').hidden=true;$('progress').removeAttribute('value');
}
function updateJob({run,active,finished,total}){
  if(total){$('progress').max=total;$('progress').value=finished;}else $('progress').removeAttribute('value');
  if(run.status==='completed')jobUI('Abgeschlossen','Ergebnis wird geprüft …');
  else if(active)jobUI('Läuft',active.name);
  else jobUI('Wartet','GitHub bereitet den Browser vor. Das kann einige Minuten dauern.');
}
async function follow(signal){
  const current=job;
  const {run,failed}=await current.client.watch(current.id,{signal,onUpdate:updateJob});
  const all=await current.client.artifacts(current.id,signal);
  if(run.conclusion!=='success'){
    const artifact=all.find(a=>a.name==='ChatExport-error-'+current.id);
    let explanation='';
    if(artifact)try{
      const zip=await current.client.download(artifact.id,signal);
      explanation=(await (await extractArtifact(zip,'error.txt')).text()).trim().slice(0,2000);
    }catch(e){if(signal.aborted)throw e;}
    current.done=true;
    jobUI('Fehler',explanation||('GitHub: '+(failed?.name||run.conclusion||'Export fehlgeschlagen')));
    status(explanation||('Export fehlgeschlagen: '+(failed?.name||run.conclusion||'Unbekannter Fehler')),'error');return;
  }
  jobUI('Download','GitHub hat den Export erstellt. Datei wird abgerufen …');
  const artifact=all.find(a=>a.name==='ChatExport-'+current.id);
  if(!artifact)throw Error('GitHub hat keinen fertigen Download bereitgestellt.');
  $('downloadFallback').href=current.client.artifactUrl(current.id,artifact.id);
  try{
    const zip=await current.client.download(artifact.id,signal);
    try{
      const filename='chat.'+current.format;
      prepared={blob:await extractArtifact(zip,filename),filename};
    }catch{prepared={blob:zip,filename:'ChatExport-artifact.zip'};}
    $('download').hidden=false;$('download').textContent=prepared.filename+' herunterladen ↓';
    current.done=true;jobUI('Fertig','Deine Datei ist bereit.');
    status('Export fertig · '+prepared.filename,'success');
  }catch(e){
    if(signal.aborted)throw e;
    $('downloadFallback').hidden=false;current.done=true;
    jobUI('Fertig','GitHub hat die Datei erstellt. Dein Browser blockiert den direkten Abruf.');
    status('Direkter Download nicht verfügbar. Verwende den GitHub-Download.','error');
  }
  $('progress').max=1;$('progress').value=1;
}
async function monitor(start){
  const active=new AbortController();controller=active;busy(true);
  $('stop').hidden=false;$('resume').hidden=true;
  try{
    if(start){
      jobUI('Startet','Exportauftrag wird an GitHub gesendet …');
      const id=await job.client.start({...start,signal:active.signal});
      job.id=id;$('jobLink').href=job.client.runUrl(id);$('jobLink').hidden=false;
    }
    await follow(active.signal);
  }catch(e){
    const paused=e.name==='AbortError';
    jobUI(paused?'Pausiert':'Fehler',paused?'Nur die Überwachung ist gestoppt. GitHub kann weiterarbeiten.':e.message);
    status(paused?'Überwachung angehalten.':e.message,paused?'':'error');
    $('resume').hidden=!(job?.id&&!job.done);
  }finally{controller=null;busy(false);$('stop').hidden=true;}
}
$('stop').addEventListener('click',()=>controller?.abort());
$('resume').addEventListener('click',()=>{if(job?.id&&!controller&&!job.done)monitor();});
$('download').addEventListener('click',()=>{if(prepared)saveBlob(prepared.blob,prepared.filename);});
$('exportForm').addEventListener('submit',async e=>{
  e.preventDefault();if(controller||connecting)return;
  try{
    const source=identify($('url').value.trim()),picks=selected();
    if(!picks.length)throw Error('Wähle mindestens ein Dateiformat.');
    if(!$('consent').checked)throw Error('Bitte bestätige die öffentliche Freigabe.');
    if(!client){$('connectionPanel').open=true;$('token').focus();throw Error('Verbinde zuerst dein GitHub-Repository.');}
    resetJob();
    job={client,format:picks.length===1?picks[0]:'zip',id:null,done:false};
    status('Export wird gestartet …','loading');
    await monitor({url:source.url,format:job.format,formats:picks,branch,consent:true});
  }catch(e){status(e.message,'error');}
});
$('localExport').addEventListener('click',async()=>{
  const button=$('localExport');button.disabled=true;status('Datei wird lokal erstellt …','loading');
  try{
    const data=imported||parse($('content').value);
    const {blob,filename}=await exportFiles(data,selected());
    saveBlob(blob,filename);
    status('Lokaler Export fertig · '+data.messageCount+' Abschnitte · '+filename,'success');
  }catch(e){status(e.message,'error');}finally{button.disabled=false;}
});
connectionUI();
const params=new URLSearchParams(location.search);if(params.has('url')){$('url').value=params.get('url');$('url').dispatchEvent(new Event('input'));}
updateForm();
