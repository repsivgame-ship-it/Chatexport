const API='https://api.github.com';
const VERSION='2026-03-10';
const delay=(ms,signal)=>new Promise((resolve,reject)=>{
  if(signal?.aborted)return reject(new DOMException('Abgebrochen','AbortError'));
  const timer=setTimeout(()=>{signal?.removeEventListener('abort',abort);resolve();},ms);
  function abort(){clearTimeout(timer);reject(new DOMException('Abgebrochen','AbortError'));}
  signal?.addEventListener('abort',abort,{once:true});
});
export function validRepo(value){
  const name=String(value).trim();
  if(!/^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9_.-]{1,100}$/.test(name)||name.endsWith('/.')||name.endsWith('/..'))throw Error('Repository im Format Besitzer/Name eingeben.');
  return name;
}
export class GitHubExportClient {
  #token; #fetch;
  constructor(repo,token,fetcher=globalThis.fetch){
    this.repo=validRepo(repo);
    if(typeof token!=='string'||!token.startsWith('github_pat_')||/\s/.test(token))throw Error('Bitte einen fein granularen GitHub-Token (github_pat_…) eingeben.');
    this.#token=token;this.#fetch=fetcher;
  }
  clear(){this.#token='';}
  async request(path,options={}){
    if(!this.#token)throw Error('GitHub ist nicht verbunden.');
    if(!path.startsWith('/')||path.startsWith('//'))throw Error('Ungültiger API-Pfad.');
    const {follow=false,signal,method='GET',payload,raw=false}=options;
    const init={method,signal,redirect:follow?'follow':'error',cache:'no-store',credentials:'omit',
      headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':VERSION,Authorization:'Bearer '+this.#token,...(payload?{'Content-Type':'application/json'}:{})},...(payload?{body:JSON.stringify(payload)}:{})};
    let response;
    try{response=await this.#fetch(API+path,init);}catch(e){if(e.name==='AbortError')throw e;throw Error('GitHub-Anfrage fehlgeschlagen (Netzwerk oder Browser-Schutz).');}
    if(!response.ok){
      const issues={401:'Der GitHub-Token ist ungültig oder abgelaufen.',403:'Keine Berechtigung oder GitHub-Limit erreicht. Actions: Read and write prüfen.',404:'Repository, Workflow oder Artefakt nicht gefunden. Prüfe Repository und Berechtigung.',409:'GitHub kann diesen Workflow gerade nicht ausführen.',410:'Das Download-Artefakt ist abgelaufen.',422:'GitHub hat die Workflow-Eingaben abgelehnt. Prüfe, ob die aktuelle Version veröffentlicht ist.'};
      throw Error((issues[response.status]||'GitHub meldet HTTP '+response.status+'.'));
    }
    if(raw)return response;
    if(response.status===204)return null;
    return response.json();
  }
  base(path){return '/repos/'+this.repo+path;}
  async connect(){
    const repo=await this.request(this.base(''));
    if(repo.permissions&&!(repo.permissions.push||repo.permissions.admin||repo.permissions.maintain))throw Error('Du brauchst Schreibzugriff auf dieses Repository.');
    const workflow=await this.request(this.base('/actions/workflows/export-chat.yml'));
    if(workflow.state!=='active')throw Error('Der Export-Workflow ist nicht aktiv.');
    return {repo:repo.full_name||this.repo,branch:repo.default_branch||'main',private:!!repo.private};
  }
  async start({url,format,formats,branch='main',consent,signal,requestId=globalThis.crypto.randomUUID()}){
    if(!consent)throw Error('Bitte bestätige die öffentliche Freigabe.');
    const dispatch=await this.request(this.base('/actions/workflows/export-chat.yml/dispatches'),{method:'POST',signal,payload:{ref:branch,inputs:{url,format,formats:(formats||[]).join(','),request_id:requestId,public_ok:true}}});
    const id=Number(dispatch?.workflow_run_id);
    if(Number.isSafeInteger(id)&&id>0)return id;
    // Older GitHub API versions can return 204. Correlate by the unique run-name.
    for(let i=0;i<30;i++){
      const data=await this.request(this.base('/actions/workflows/export-chat.yml/runs?event=workflow_dispatch&per_page=30'),{signal});
      const run=data.workflow_runs?.find(r=>r.display_title==='ChatExport · '+requestId);
      if(run?.id)return run.id;
      await delay(2000,signal);
    }
    throw Error('Workflow wurde ausgelöst, aber GitHub hat noch keine Lauf-ID gemeldet. Bitte nicht sofort erneut starten.');
  }
  async getRun(id,signal){
    if(!Number.isSafeInteger(Number(id))||Number(id)<1)throw Error('Ungültige Workflow-ID.');
    return this.request(this.base('/actions/runs/'+id),{signal});
  }
  async watch(id,{signal,onUpdate=()=>{},interval=5000,maxMs=900000}={}){
    const until=Date.now()+maxMs;
    do{
      const run=await this.getRun(id,signal);
      let steps=[];
      try{const jobs=await this.request(this.base('/actions/runs/'+id+'/jobs?per_page=50'),{signal});steps=jobs.jobs?.flatMap(j=>j.steps||[])||[];}catch(e){if(e.name==='AbortError')throw e;}
      const active=steps.find(s=>s.status==='in_progress');
      const failed=steps.find(s=>s.conclusion==='failure');
      const finished=steps.filter(s=>s.status==='completed').length;
      onUpdate({run,steps,active,failed,finished,total:steps.length});
      if(run.status==='completed')return {run,steps,failed};
      await delay(interval,signal);
    }while(Date.now()<until);
    throw Error('Überwachung hat das Zeitlimit erreicht. Der GitHub-Lauf kann noch weiterlaufen.');
  }
  async artifacts(id,signal){
    const data=await this.request(this.base('/actions/runs/'+id+'/artifacts'),{signal});
    return (data.artifacts||[]).filter(a=>!a.expired);
  }
  async download(artifactId,signal){
    if(!Number.isSafeInteger(Number(artifactId)))throw Error('Ungültige Artefakt-ID.');
    // Fetch strips the Authorization header automatically on cross-origin redirects.
    const response=await this.request(this.base('/actions/artifacts/'+artifactId+'/zip'),{signal,follow:true,raw:true});
    const size=Number(response.headers.get('Content-Length')||0);
    if(size>65_000_000)throw Error('Download ist zu groß.');
    const blob=await response.blob();if(!blob.size||blob.size>65_000_000)throw Error('Ungültige Download-Datei.');
    return blob;
  }
  artifactUrl(runId,artifactId){return 'https://github.com/'+this.repo+'/actions/runs/'+Number(runId)+'/artifacts/'+Number(artifactId);}
  runUrl(id){return 'https://github.com/'+this.repo+'/actions/runs/'+Number(id);}
}
const types={pdf:'application/pdf',txt:'text/plain;charset=utf-8',html:'text/html;charset=utf-8',md:'text/markdown;charset=utf-8',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',json:'application/json;charset=utf-8',csv:'text/csv;charset=utf-8',zip:'application/zip'};
// GitHub wraps each uploaded artifact in a ZIP. Unwrap the actual selected file locally.
export async function extractArtifact(zipBlob,expectedName){
  const bytes=new Uint8Array(await zipBlob.arrayBuffer());
  const view=new DataView(bytes.buffer);
  let eocd=-1;
  for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(view.getUint32(i,true)===0x06054b50&&i+22+view.getUint16(i+20,true)===bytes.length){eocd=i;break;}
  if(eocd<0)throw Error('Artefakt ist kein gültiges ZIP.');
  const entries=view.getUint16(eocd+10,true);let offset=view.getUint32(eocd+16,true);
  for(let i=0;i<entries;i++){
    if(offset+46>bytes.length||view.getUint32(offset,true)!==0x02014b50)throw Error('Ungültiges ZIP-Verzeichnis.');
    const flags=view.getUint16(offset+8,true),method=view.getUint16(offset+10,true);
    const compressed=view.getUint32(offset+20,true),uncompressed=view.getUint32(offset+24,true);
    const nameLen=view.getUint16(offset+28,true),extraLen=view.getUint16(offset+30,true),commentLen=view.getUint16(offset+32,true);
    const local=view.getUint32(offset+42,true);
    const name=new TextDecoder().decode(bytes.subarray(offset+46,offset+46+nameLen));
    offset+=46+nameLen+extraLen+commentLen;
    if(name.split('/').pop()!==expectedName)continue;
    if((flags&1)||uncompressed>60_000_000||local+30>bytes.length||view.getUint32(local,true)!==0x04034b50)throw Error('Nicht unterstütztes ZIP-Format.');
    const start=local+30+view.getUint16(local+26,true)+view.getUint16(local+28,true);
    if(start+compressed>bytes.length)throw Error('Beschädigtes ZIP.');
    const data=bytes.subarray(start,start+compressed);
    let output;
    if(method===0)output=data;
    else if(method===8&&globalThis.DecompressionStream){
      const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      const parts=[];let total=0;
      while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>uncompressed||total>60_000_000){await reader.cancel();throw Error('ZIP überschreitet das angegebene Limit.');}parts.push(value);}
      output=new Uint8Array(total);let at=0;for(const p of parts){output.set(p,at);at+=p.length;}
    }else throw Error('Dieser Browser kann das ZIP nicht direkt entpacken.');
    if(output.length!==uncompressed)throw Error('Beschädigtes ZIP.');
    return new Blob([output],{type:types[expectedName.split('.').pop()]||'application/octet-stream'});
  }
  throw Error('Datei fehlt im GitHub-Artefakt.');
}
