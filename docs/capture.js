export const rules=[
  {
    "name": "ChatGPT",
    "hosts": [
      "chatgpt.com",
      "chat.openai.com"
    ],
    "path": "^\\/share\\/[\\w-]+\\/?$",
    "user": [
      "[data-message-author-role=\"user\"]",
      "[data-message-role=\"user\"]",
      "[data-role=\"user\"]",
      "[data-author=\"user\"]",
      "[data-testid=\"user-message\"]",
      "[data-testid=\"human-message\"]",
      "[data-is-user-message=\"true\"]",
      "[data-sender=\"user\"]",
      ".user-message",
      ".message-user"
    ],
    "assistant": [
      "[data-message-author-role=\"assistant\"]",
      "[data-message-role=\"assistant\"]",
      "[data-role=\"assistant\"]",
      "[data-role=\"bot\"]",
      "[data-author=\"assistant\"]",
      "[data-testid=\"assistant-message\"]",
      "[data-testid=\"bot-message\"]",
      "[data-is-assistant-message=\"true\"]",
      "[data-sender=\"assistant\"]",
      ".assistant-message",
      ".message-assistant",
      ".bot-message"
    ]
  },
  {
    "name": "Claude",
    "hosts": [
      "claude.ai"
    ],
    "path": "^\\/share\\/[\\w-]+\\/?$",
    "user": [
      "[data-testid=\"user-message\"]",
      ".font-user-message",
      "[data-message-author-role=\"user\"]",
      "[data-message-role=\"user\"]",
      "[data-role=\"user\"]",
      "[data-author=\"user\"]",
      "[data-testid=\"human-message\"]",
      "[data-is-user-message=\"true\"]",
      "[data-sender=\"user\"]",
      ".user-message",
      ".message-user"
    ],
    "assistant": [
      "[data-testid=\"assistant-message\"]",
      ".font-claude-message",
      ".font-claude-response",
      "[data-message-author-role=\"assistant\"]",
      "[data-message-role=\"assistant\"]",
      "[data-role=\"assistant\"]",
      "[data-role=\"bot\"]",
      "[data-author=\"assistant\"]",
      "[data-testid=\"bot-message\"]",
      "[data-is-assistant-message=\"true\"]",
      "[data-sender=\"assistant\"]",
      ".assistant-message",
      ".message-assistant",
      ".bot-message"
    ]
  },
  {
    "name": "Gemini",
    "hosts": [
      "gemini.google.com"
    ],
    "path": "^\\/share\\/[\\w-]+\\/?$",
    "user": [
      "user-query",
      "[data-test-id=\"user-query\"]",
      ".user-query-container",
      "[data-message-author-role=\"user\"]",
      "[data-message-role=\"user\"]",
      "[data-role=\"user\"]",
      "[data-author=\"user\"]",
      "[data-testid=\"user-message\"]",
      "[data-testid=\"human-message\"]",
      "[data-is-user-message=\"true\"]",
      "[data-sender=\"user\"]",
      ".user-message",
      ".message-user"
    ],
    "assistant": [
      "model-response",
      "[data-test-id=\"model-response\"]",
      ".model-response",
      "[data-message-author-role=\"assistant\"]",
      "[data-message-role=\"assistant\"]",
      "[data-role=\"assistant\"]",
      "[data-role=\"bot\"]",
      "[data-author=\"assistant\"]",
      "[data-testid=\"assistant-message\"]",
      "[data-testid=\"bot-message\"]",
      "[data-is-assistant-message=\"true\"]",
      "[data-sender=\"assistant\"]",
      ".assistant-message",
      ".message-assistant",
      ".bot-message"
    ]
  },
  {
    "name": "Google AI Mode",
    "hosts": [
      "share.google",
      "www.google.com",
      "google.com",
      "www.google.de",
      "google.de"
    ],
    "path": "^(?:\\/aimode\\/[\\w-]+\\/?|\\/search)$",
    "user": [
      "[data-message-author-role=\"user\"]",
      "[data-message-role=\"user\"]",
      "[data-role=\"user\"]",
      "[data-author=\"user\"]",
      "[data-testid=\"user-message\"]",
      "[data-testid=\"human-message\"]",
      "[data-is-user-message=\"true\"]",
      "[data-sender=\"user\"]",
      ".user-message",
      ".message-user"
    ],
    "assistant": [
      "[data-message-author-role=\"assistant\"]",
      "[data-message-role=\"assistant\"]",
      "[data-role=\"assistant\"]",
      "[data-role=\"bot\"]",
      "[data-author=\"assistant\"]",
      "[data-testid=\"assistant-message\"]",
      "[data-testid=\"bot-message\"]",
      "[data-is-assistant-message=\"true\"]",
      "[data-sender=\"assistant\"]",
      ".assistant-message",
      ".message-assistant",
      ".bot-message"
    ],
    "googleMode": true
  },
  {
    "name": "Grok",
    "hosts": [
      "grok.com",
      "www.grok.com",
      "x.com"
    ],
    "path": "^\\/(?:i\\/grok\\/)?share\\/[\\w=%.-]+\\/?$",
    "user": [
      "[data-testid=\"user-message\"]",
      "[data-message-type=\"user\"]",
      "[data-message-author-role=\"user\"]",
      "[data-message-role=\"user\"]",
      "[data-role=\"user\"]",
      "[data-author=\"user\"]",
      "[data-testid=\"human-message\"]",
      "[data-is-user-message=\"true\"]",
      "[data-sender=\"user\"]",
      ".user-message",
      ".message-user"
    ],
    "assistant": [
      "[data-testid=\"assistant-message\"]",
      "[data-message-type=\"assistant\"]",
      "[data-message-author-role=\"assistant\"]",
      "[data-message-role=\"assistant\"]",
      "[data-role=\"assistant\"]",
      "[data-role=\"bot\"]",
      "[data-author=\"assistant\"]",
      "[data-testid=\"bot-message\"]",
      "[data-is-assistant-message=\"true\"]",
      "[data-sender=\"assistant\"]",
      ".assistant-message",
      ".message-assistant",
      ".bot-message"
    ]
  },
  {
    "name": "Perplexity",
    "hosts": [
      "www.perplexity.ai",
      "perplexity.ai"
    ],
    "path": "^\\/search\\/[\\w.-]+\\/?$",
    "user": [
      "[data-testid=\"user-message\"]",
      "[data-testid=\"query-text\"]",
      "[data-testid=\"search-query\"]",
      "[data-message-author-role=\"user\"]",
      "[data-message-role=\"user\"]",
      "[data-role=\"user\"]",
      "[data-author=\"user\"]",
      "[data-testid=\"human-message\"]",
      "[data-is-user-message=\"true\"]",
      "[data-sender=\"user\"]",
      ".user-message",
      ".message-user"
    ],
    "assistant": [
      "[data-testid=\"assistant-message\"]",
      "[data-testid=\"answer\"]",
      "[data-testid=\"answer-content\"]",
      "[data-message-author-role=\"assistant\"]",
      "[data-message-role=\"assistant\"]",
      "[data-role=\"assistant\"]",
      "[data-role=\"bot\"]",
      "[data-author=\"assistant\"]",
      "[data-testid=\"bot-message\"]",
      "[data-is-assistant-message=\"true\"]",
      "[data-sender=\"assistant\"]",
      ".assistant-message",
      ".message-assistant",
      ".bot-message"
    ]
  },
  {
    "name": "Copilot",
    "hosts": [
      "copilot.microsoft.com"
    ],
    "path": "^\\/shares?\\/[\\w-]+\\/?$",
    "user": [
      "[data-content=\"user-message\"]",
      "[data-testid=\"user-message\"]",
      "[data-message-author-role=\"user\"]",
      "[data-message-role=\"user\"]",
      "[data-role=\"user\"]",
      "[data-author=\"user\"]",
      "[data-testid=\"human-message\"]",
      "[data-is-user-message=\"true\"]",
      "[data-sender=\"user\"]",
      ".user-message",
      ".message-user"
    ],
    "assistant": [
      "[data-content=\"ai-message\"]",
      "[data-testid=\"assistant-message\"]",
      "[data-message-author-role=\"assistant\"]",
      "[data-message-role=\"assistant\"]",
      "[data-role=\"assistant\"]",
      "[data-role=\"bot\"]",
      "[data-author=\"assistant\"]",
      "[data-testid=\"bot-message\"]",
      "[data-is-assistant-message=\"true\"]",
      "[data-sender=\"assistant\"]",
      ".assistant-message",
      ".message-assistant",
      ".bot-message"
    ]
  },
  {
    "name": "DeepSeek",
    "hosts": [
      "chat.deepseek.com"
    ],
    "path": "^\\/share\\/[\\w-]+\\/?$",
    "user": [
      "[data-role=\"user\"]",
      "[data-role=\"human\"]",
      "[data-message-author-role=\"user\"]",
      "[data-message-role=\"user\"]",
      "[data-author=\"user\"]",
      "[data-testid=\"user-message\"]",
      "[data-testid=\"human-message\"]",
      "[data-is-user-message=\"true\"]",
      "[data-sender=\"user\"]",
      ".user-message",
      ".message-user"
    ],
    "assistant": [
      "[data-role=\"assistant\"]",
      "[data-role=\"model\"]",
      "[data-message-author-role=\"assistant\"]",
      "[data-message-role=\"assistant\"]",
      "[data-role=\"bot\"]",
      "[data-author=\"assistant\"]",
      "[data-testid=\"assistant-message\"]",
      "[data-testid=\"bot-message\"]",
      "[data-is-assistant-message=\"true\"]",
      "[data-sender=\"assistant\"]",
      ".assistant-message",
      ".message-assistant",
      ".bot-message"
    ]
  },
  {
    "name": "Qwen",
    "hosts": [
      "chat.qwen.ai",
      "qianwen.com",
      "www.qianwen.com"
    ],
    "path": "^\\/(?:s|share\\/chat)\\/[\\w-]+\\/?$",
    "user": [
      "[data-message-type=\"user\"]",
      ".chat-user-message",
      "[data-message-author-role=\"user\"]",
      "[data-message-role=\"user\"]",
      "[data-role=\"user\"]",
      "[data-author=\"user\"]",
      "[data-testid=\"user-message\"]",
      "[data-testid=\"human-message\"]",
      "[data-is-user-message=\"true\"]",
      "[data-sender=\"user\"]",
      ".user-message",
      ".message-user"
    ],
    "assistant": [
      "[data-message-type=\"assistant\"]",
      ".chat-assistant-message",
      "[data-message-author-role=\"assistant\"]",
      "[data-message-role=\"assistant\"]",
      "[data-role=\"assistant\"]",
      "[data-role=\"bot\"]",
      "[data-author=\"assistant\"]",
      "[data-testid=\"assistant-message\"]",
      "[data-testid=\"bot-message\"]",
      "[data-is-assistant-message=\"true\"]",
      "[data-sender=\"assistant\"]",
      ".assistant-message",
      ".message-assistant",
      ".bot-message"
    ]
  },
  {
    "name": "Mistral",
    "hosts": [
      "chat.mistral.ai"
    ],
    "path": "^\\/chat\\/[\\w-]+\\/?$",
    "user": [
      "[data-testid=\"user-message\"]",
      "[data-role=\"user\"]",
      "[data-message-author-role=\"user\"]",
      "[data-message-role=\"user\"]",
      "[data-author=\"user\"]",
      "[data-testid=\"human-message\"]",
      "[data-is-user-message=\"true\"]",
      "[data-sender=\"user\"]",
      ".user-message",
      ".message-user"
    ],
    "assistant": [
      "[data-testid=\"assistant-message\"]",
      "[data-role=\"assistant\"]",
      "[data-message-author-role=\"assistant\"]",
      "[data-message-role=\"assistant\"]",
      "[data-role=\"bot\"]",
      "[data-author=\"assistant\"]",
      "[data-testid=\"bot-message\"]",
      "[data-is-assistant-message=\"true\"]",
      "[data-sender=\"assistant\"]",
      ".assistant-message",
      ".message-assistant",
      ".bot-message"
    ]
  },
  {
    "name": "Kimi",
    "hosts": [
      "kimi.com",
      "www.kimi.com"
    ],
    "path": "^\\/share\\/[\\w-]+\\/?$",
    "user": [
      "[data-role=\"user\"]",
      ".segment-user",
      "[data-message-author-role=\"user\"]",
      "[data-message-role=\"user\"]",
      "[data-author=\"user\"]",
      "[data-testid=\"user-message\"]",
      "[data-testid=\"human-message\"]",
      "[data-is-user-message=\"true\"]",
      "[data-sender=\"user\"]",
      ".user-message",
      ".message-user"
    ],
    "assistant": [
      "[data-role=\"assistant\"]",
      ".segment-assistant",
      "[data-message-author-role=\"assistant\"]",
      "[data-message-role=\"assistant\"]",
      "[data-role=\"bot\"]",
      "[data-author=\"assistant\"]",
      "[data-testid=\"assistant-message\"]",
      "[data-testid=\"bot-message\"]",
      "[data-is-assistant-message=\"true\"]",
      "[data-sender=\"assistant\"]",
      ".assistant-message",
      ".message-assistant",
      ".bot-message"
    ]
  },
  {
    "name": "Poe",
    "hosts": [
      "poe.com",
      "www.poe.com"
    ],
    "path": "^\\/s\\/[\\w-]+\\/?$",
    "user": [
      "[data-testid=\"user-message\"]",
      "[data-role=\"user\"]",
      "[data-message-author-role=\"user\"]",
      "[data-message-role=\"user\"]",
      "[data-author=\"user\"]",
      "[data-testid=\"human-message\"]",
      "[data-is-user-message=\"true\"]",
      "[data-sender=\"user\"]",
      ".user-message",
      ".message-user"
    ],
    "assistant": [
      "[data-testid=\"bot-message\"]",
      "[data-role=\"bot\"]",
      "[data-message-author-role=\"assistant\"]",
      "[data-message-role=\"assistant\"]",
      "[data-role=\"assistant\"]",
      "[data-author=\"assistant\"]",
      "[data-testid=\"assistant-message\"]",
      "[data-is-assistant-message=\"true\"]",
      "[data-sender=\"assistant\"]",
      ".assistant-message",
      ".message-assistant",
      ".bot-message"
    ]
  },
  {
    "name": "Z.ai",
    "hosts": [
      "chat.z.ai",
      "chatglm.cn",
      "www.chatglm.cn"
    ],
    "path": "^\\/(?:s|share)\\/[\\w-]+\\/?$",
    "user": [
      "[data-role=\"user\"]",
      ".user-message",
      "[data-message-author-role=\"user\"]",
      "[data-message-role=\"user\"]",
      "[data-author=\"user\"]",
      "[data-testid=\"user-message\"]",
      "[data-testid=\"human-message\"]",
      "[data-is-user-message=\"true\"]",
      "[data-sender=\"user\"]",
      ".message-user"
    ],
    "assistant": [
      "[data-role=\"assistant\"]",
      ".assistant-message",
      "[data-message-author-role=\"assistant\"]",
      "[data-message-role=\"assistant\"]",
      "[data-role=\"bot\"]",
      "[data-author=\"assistant\"]",
      "[data-testid=\"assistant-message\"]",
      "[data-testid=\"bot-message\"]",
      "[data-is-assistant-message=\"true\"]",
      "[data-sender=\"assistant\"]",
      ".message-assistant",
      ".bot-message"
    ]
  },
  {
    "name": "Manus",
    "hosts": [
      "manus.im",
      "www.manus.im"
    ],
    "path": "^\\/share\\/[\\w-]+\\/?$",
    "user": [
      "[data-role=\"user\"]",
      "[data-testid=\"human-message\"]",
      "[data-message-author-role=\"user\"]",
      "[data-message-role=\"user\"]",
      "[data-author=\"user\"]",
      "[data-testid=\"user-message\"]",
      "[data-is-user-message=\"true\"]",
      "[data-sender=\"user\"]",
      ".user-message",
      ".message-user"
    ],
    "assistant": [
      "[data-role=\"assistant\"]",
      "[data-testid=\"agent-message\"]",
      "[data-message-author-role=\"assistant\"]",
      "[data-message-role=\"assistant\"]",
      "[data-role=\"bot\"]",
      "[data-author=\"assistant\"]",
      "[data-testid=\"assistant-message\"]",
      "[data-testid=\"bot-message\"]",
      "[data-is-assistant-message=\"true\"]",
      "[data-sender=\"assistant\"]",
      ".assistant-message",
      ".message-assistant",
      ".bot-message"
    ]
  },
  {
    "name": "Doubao",
    "hosts": [
      "doubao.com",
      "www.doubao.com"
    ],
    "path": "^\\/thread\\/[\\w-]+\\/?$",
    "user": [
      "[data-role=\"user\"]",
      "[data-testid=\"user-message\"]",
      "[data-message-author-role=\"user\"]",
      "[data-message-role=\"user\"]",
      "[data-author=\"user\"]",
      "[data-testid=\"human-message\"]",
      "[data-is-user-message=\"true\"]",
      "[data-sender=\"user\"]",
      ".user-message",
      ".message-user"
    ],
    "assistant": [
      "[data-role=\"assistant\"]",
      "[data-testid=\"assistant-message\"]",
      "[data-message-author-role=\"assistant\"]",
      "[data-message-role=\"assistant\"]",
      "[data-role=\"bot\"]",
      "[data-author=\"assistant\"]",
      "[data-testid=\"bot-message\"]",
      "[data-is-assistant-message=\"true\"]",
      "[data-sender=\"assistant\"]",
      ".assistant-message",
      ".message-assistant",
      ".bot-message"
    ]
  }
];
export function identify(value){
  let u=new URL(value);
  if(u.hostname==='g.co'&&/^\/gemini\/share\/[\w-]+\/?$/.test(u.pathname))u=new URL('https://gemini.google.com'+u.pathname.replace('/gemini',''));
  if(u.protocol!=='https:'||u.port||u.password||u.username)throw Error('Nur HTTPS-Freigabelinks sind erlaubt.');
  const rule=rules.find(p=>p.hosts.includes(u.hostname)&&new RegExp(p.path).test(u.pathname)&&(!p.googleMode||(u.hostname==='share.google'?u.pathname.startsWith('/aimode/'):u.pathname==='/search'&&u.searchParams.get('udm')==='50'&&!!u.searchParams.get('smstk')&&/^sh\/x\/aim\//.test(u.searchParams.get('source')||''))));
  if(!rule||/%(?:2f|5c|2e|00)/i.test(u.pathname))throw Error('Kein unterstützter öffentlicher Freigabelink.');
  u.hash='';if(!rule.googleMode||u.hostname==='share.google')u.search='';return {url:u.href,rule};
}
// Executed by the user on the already opened share page, not by a remote service.
async function capture(rules){
  const r=rules.find(p=>p.hosts.includes(location.hostname)&&location.protocol==='https:'&&new RegExp(p.path).test(location.pathname)&&(!p.googleMode||(location.hostname==='share.google'?location.pathname.startsWith('/aimode/'):location.pathname==='/search'&&new URLSearchParams(location.search).get('udm')==='50'&&!!new URLSearchParams(location.search).get('smstk')&&/^sh\/x\/aim\//.test(new URLSearchParams(location.search).get('source')||''))));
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
    // Experimental AI Mode fallback. Only accept pairs of separate visible prompt
    // and answer blocks; do not dump unrelated search results as a conversation.
    if(r.googleMode&&!nodes.length){
      const root=document.querySelector('[data-async-type="folsrch"]');
      if(root){
        const prompt=/^(?:You (?:said|sent):|Du hast (?:gesagt|gesendet|geschrieben):)/i;
        const candidates=[...root.querySelectorAll('h2,h3,[role="heading"],div')].filter(e=>e.getClientRects().length&&prompt.test(e.innerText.trim()));
        const headers=candidates.filter(e=>!candidates.some(c=>c!==e&&e.contains(c)));
        const pairs=[];
        for(const header of headers){
          let anchor=header,answer=null;
          while(anchor&&anchor!==root){
            const next=anchor.nextElementSibling;
            if(next&&next.getClientRects().length&&next.innerText.trim()&&!headers.some(h=>next.contains(h))&&next.matches('div,section,article')&&next.querySelector('p,ul,ol,table,h2,h3')){
              answer=next;break;
            }
            anchor=anchor.parentElement;
          }
          if(!answer||pairs.some(p=>p.node===answer||p.node.contains(answer)||answer.contains(p.node)))break;
          pairs.push({role:'user',node:header},{role:'assistant',node:answer});
        }
        if(headers.length&&pairs.length===headers.length*2)nodes.push(...pairs);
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
        const u=new URL(location.href);if(!r.googleMode||u.hostname==='share.google')u.search='';u.hash='';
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
