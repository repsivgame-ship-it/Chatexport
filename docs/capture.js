export const rules=[
  {name:'ChatGPT',hosts:['chatgpt.com','chat.openai.com'],prefix:'/share/',user:['[data-message-author-role="user"]'],assistant:['[data-message-author-role="assistant"]']},
  {name:'Claude',hosts:['claude.ai'],prefix:'/share/',user:['[data-testid="user-message"]','[data-is-user-message="true"]'],assistant:['[data-testid="assistant-message"]','[data-is-assistant-message="true"]','.font-claude-message']},
  {name:'Gemini',hosts:['gemini.google.com'],prefix:'/share/',user:['user-query','[data-test-id="user-query"]'],assistant:['model-response','[data-test-id="model-response"]']},
  {name:'Grok',hosts:['grok.com','www.grok.com'],prefix:'/share/',user:['[data-message-author-role="user"]','[data-testid="user-message"]','[data-role="user"]'],assistant:['[data-message-author-role="assistant"]','[data-testid="assistant-message"]','[data-role="assistant"]']},
  {name:'Perplexity',hosts:['perplexity.ai','www.perplexity.ai'],prefix:'/search/',user:['[data-testid="user-message"]','[data-testid="query-text"]','[data-role="user"]'],assistant:['[data-testid="assistant-message"]','[data-testid="answer"]','[data-role="assistant"]']},
  {name:'Copilot',hosts:['copilot.microsoft.com'],prefix:'/shares/',user:['[data-content="user-message"]','[data-testid="user-message"]','[data-role="user"]'],assistant:['[data-content="ai-message"]','[data-testid="assistant-message"]','[data-role="assistant"]']},
  {name:'DeepSeek',hosts:['chat.deepseek.com'],prefix:'/share/',user:['[data-role="user"]','[data-testid="user-message"]','[data-message-author-role="user"]'],assistant:['[data-role="assistant"]','[data-testid="assistant-message"]','[data-message-author-role="assistant"]']}
];
export function identify(value){
  const u=new URL(value);
  if(u.protocol!=='https:'||u.port||u.password||u.username)throw Error('Nur HTTPS-Freigabelinks sind erlaubt.');
  const rule=rules.find(p=>p.hosts.includes(u.hostname)&&u.pathname.startsWith(p.prefix)&&/^[\w.-]+\/?$/.test(u.pathname.slice(p.prefix.length)));
  if(!rule)throw Error('Kein unterstützter öffentlicher Freigabelink.');
  u.hash='';u.search='';return {url:u.href,rule};
}
// Executed by the user on the already opened share page, not by a remote service.
async function capture(rules){
  const r=rules.find(p=>p.hosts.includes(location.hostname)&&location.protocol==='https:'&&location.pathname.startsWith(p.prefix)&&/^[\w.-]+\/?$/.test(location.pathname.slice(p.prefix.length)));
  if(!r){alert('ChatExport: Öffne zuerst einen unterstützten öffentlichen Freigabelink.');return;}
  if(document.getElementById('chatexport-progress'))return;
  const overlay=document.createElement('div');overlay.id='chatexport-progress';overlay.style.cssText='position:fixed;z-index:2147483647;inset:auto 16px 16px auto;max-width:300px;padding:16px;border-radius:12px;color:#fff;background:#176e55;font:14px system-ui;box-shadow:0 4px 20px #0005';document.body.append(overlay);
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  function snap(){
    const nodes=[];
    for(const [role,selectors] of [['user',r.user],['assistant',r.assistant]]){
      for(const s of selectors){
        const matched=[...document.querySelectorAll(s)].filter(n=>n.getClientRects().length&&n.innerText.trim());
        if(matched.length){for(const node of matched.filter(n=>!matched.some(x=>x!==n&&x.contains(n))))nodes.push({role,node});break;}
      }
    }
    nodes.sort((a,b)=>a.node.compareDocumentPosition(b.node)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
    return nodes.map(({role,node})=>{const c=node.cloneNode(true);c.querySelectorAll('button,svg,script,style,[aria-hidden="true"],[role="button"],input,textarea').forEach(n=>n.remove());return {role,text:node.innerText.trim()||c.textContent.trim()};});
  }
  try{
    let last='',stable=0,previous=new Set(),seen=new Set(),messages=[];
    const deadline=Date.now()+45000;
    while(Date.now()<deadline){
      messages=snap();const current=new Set(messages.map(m=>m.role+'\0'+m.text));
      for(const key of current)if(previous.has(key))seen.add(key);previous=current;
      if(JSON.stringify(messages).length>3_000_000)throw Error('Chat ist zu groß.');
      overlay.textContent='ChatExport · '+messages.length+' Nachrichten erkannt – Ladeprüfung …';
      let atEnd=true;
      for(const e of new Set([document.scrollingElement,...document.querySelectorAll('main,[role="main"],[class*="overflow-y"],[class*="overflow-auto"]')].filter(Boolean))){
        if(e.clientHeight>100&&e.scrollHeight-e.clientHeight-e.scrollTop>8){atEnd=false;e.scrollTop+=Math.max(300,e.clientHeight*.85);}
      }
      const signature=JSON.stringify(messages);
      if(atEnd&&signature===last&&messages.some(m=>m.role==='user')&&messages.some(m=>m.role==='assistant')&&!document.querySelector('[aria-busy="true"],[data-testid="loading"]'))stable++;else stable=0;
      last=signature;
      if(stable>=4){
        if([...seen].some(x=>!current.has(x)))throw Error('Nachrichten haben sich verändert oder sind verschwunden. Vollständigkeit nicht prüfbar.');
        const u=new URL(location.href);u.search='';u.hash='';
        const data={schemaVersion:1,provider:r.name,title:document.title||r.name+'-Chat',source:u.href,exportedAt:new Date().toISOString(),verification:'stable-dom-heuristic',messages};
        const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);
        const a=document.createElement('a');a.href=url;a.download='chatexport-import.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
        overlay.textContent='ChatExport · '+messages.length+' Nachrichten gespeichert. JSON in ChatExport importieren.';await wait(4000);return;
      }
      await wait(650);
    }
    throw Error('Zeitlimit: keine stabile vollständige Unterhaltung erkannt.');
  }catch(e){alert('ChatExport: '+e.message);}finally{overlay.remove();}
}
export const bookmarklet='javascript:('+capture.toString()+')('+JSON.stringify(rules)+')';
