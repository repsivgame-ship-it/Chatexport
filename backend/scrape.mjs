import {chromium} from 'playwright';
import {createHash} from 'node:crypto';
import {identify,allowedResource,ExportError} from './providers.mjs';

export const launch = () => chromium.launch({
  headless:true,
  ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH}:{}),
  args:['--disable-dev-shm-usage']
});

export async function snapshot(page,provider) {
  return page.evaluate(({user,assistant,googleMode})=>{
    const nodes=[];
    // Prefer the first matching adapter selector per role to avoid duplicate nested messages.
    for(const [role,selectors] of [['user',user],['assistant',assistant]]) {
      for(const selector of selectors) {
        const matches=[...document.querySelectorAll(selector)].filter(n=>n.getClientRects().length && (n.innerText||'').trim());
        if(matches.length){
          for(const node of matches.filter(n=>!matches.some(m=>m!==n&&m.contains(n)))) nodes.push({role,node});
          break;
        }
      }
    }
    // Experimental AI Mode fallback. Only accept pairs of separate visible prompt
    // and answer blocks; do not dump unrelated search results as a conversation.
    if(googleMode&&!nodes.length){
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
    const safeTags=new Set(['p','br','strong','b','em','i','s','del','code','pre','blockquote','ul','ol','li','h1','h2','h3','h4','h5','h6','table','thead','tbody','tfoot','tr','th','td','hr','a','div','span','sup','sub','dl','dt','dd']);
    const skip='button,script,style,svg,noscript,textarea,input,select,iframe,canvas,video,audio,[aria-hidden="true"],[role="button"],[data-testid*="copy"]';
    const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    function clean(n){
      if(n.nodeType===3)return esc(n.nodeValue||'');
      if(n.nodeType!==1||n.matches(skip))return '';
      let tag=n.tagName.toLowerCase();
      if(tag==='img') return esc(n.getAttribute('alt')?'[Bild: '+n.getAttribute('alt')+']':'[Bild]');
      const inner=[...n.childNodes].map(clean).join('');
      if(!safeTags.has(tag))return inner;
      if(tag==='br'||tag==='hr')return '<'+tag+'>';
      let attr='';
      if(tag==='a'){try{const u=new URL(n.getAttribute('href')||'',location.href);if(u.protocol==='https:'||u.protocol==='http:')attr=' href="'+esc(u.href)+'" rel="noopener noreferrer"';}catch{}}
      return '<'+tag+attr+'>'+inner+'</'+tag+'>';
    }
    function md(n){
      if(n.nodeType===3)return n.nodeValue||'';
      if(n.nodeType!==1||n.matches(skip))return '';
      const tag=n.tagName.toLowerCase(), inner=()=>[...n.childNodes].map(md).join('');
      if(tag==='img')return '[Bild'+(n.alt?': '+n.alt:'')+']';
      if(tag==='pre')return '\n\n````\n'+n.innerText.trim()+'\n````\n\n';
      if(tag==='code')return '`'+n.innerText+'`';
      if(tag==='table') {
        const rows=[...n.querySelectorAll('tr')].map(tr=>[...tr.querySelectorAll('th,td')].map(td=>td.innerText.trim().replace(/\|/g,'\\|').replace(/\n/g,' ')));
        if(!rows.length)return '';
        const width=Math.max(...rows.map(r=>r.length));
        const line=r=>'| '+Array.from({length:width},(_,i)=>r[i]||'').join(' | ')+' |';
        return '\n\n'+[line(rows[0]),line(Array(width).fill('---')),...rows.slice(1).map(line)].join('\n')+'\n\n';
      }
      const s=inner();
      if(tag==='br')return '\n';
      if(tag==='hr')return '\n---\n';
      if(/^h[1-6]$/.test(tag))return '\n\n'+'#'.repeat(Number(tag[1]))+' '+s.trim()+'\n\n';
      if(tag==='li')return '\n'+(n.parentElement?.tagName==='OL'?([...n.parentElement.children].indexOf(n)+1)+'. ':'- ')+s.trim();
      if(tag==='strong'||tag==='b')return '**'+s+'**';
      if(tag==='em'||tag==='i')return '*'+s+'*';
      if(tag==='blockquote')return '\n'+s.trim().split('\n').map(l=>'> '+l).join('\n')+'\n';
      if(tag==='a'){try{const u=new URL(n.getAttribute('href')||'',location.href);if(['http:','https:'].includes(u.protocol))return '['+s+']('+u.href+')';}catch{}}
      if(['div','p','ul','ol'].includes(tag))return '\n'+s+'\n';
      return s;
    }
    return {
      title:document.title,
      busy:!!document.querySelector('[aria-busy="true"],[data-testid="loading"],[data-testid="message-loading"]'),
      messages:nodes.map(({role,node})=>{
        // Some providers wrap toolbars and message text together.
        const content=node;
        const copy=content.cloneNode(true);
        copy.querySelectorAll(skip).forEach(n=>n.remove());
        // innerText on a detached element is inconsistent; derive plain text from the rendered node,
        // preferring Markdown when the content has been structured.
        const plain=n=>{
          if(n.nodeType===3)return n.nodeValue||'';
          if(n.nodeType!==1||n.matches(skip))return '';
          if(n.tagName==='BR')return '\n';
          if(n.tagName==='IMG')return '[Bild'+(n.alt?': '+n.alt:'')+']';
          if(n.tagName==='PRE')return '\n'+n.innerText+'\n';
          const value=[...n.childNodes].map(plain).join('');
          return ['DIV','P','LI','TR','H1','H2','H3','H4','H5','H6','BLOCKQUOTE'].includes(n.tagName)?'\n'+value+'\n':['TD','TH'].includes(n.tagName)?value+'\t':value;
        };
        const text=plain(content).replace(/\n{3,}/g,'\n\n').trim();
        return {role,text,markdown:md(content).trim(),html:clean(copy)};
      }).filter(m=>m.text)
    };
  },{user:provider.user,assistant:provider.assistant,googleMode:!!provider.googleMode});
}
const hash=s=>createHash('sha256').update(s).digest('hex');
const fingerprint=messages=>hash(JSON.stringify(messages.map(m=>[m.role,m.text])));
export async function waitForConversation(page,provider,limitMs=95000){
  const until=Date.now()+limitMs;
  let previous='', unchanged=0, result, appeared=new Set(), previousMessages=new Set(), resetToTop=false;
  while(Date.now()<until){
    const sample=await snapshot(page,provider);
    const currentMessages=new Set(sample.messages.map(m=>hash(m.role+'\0'+m.text)));
    for(const h of currentMessages)if(previousMessages.has(h))appeared.add(h);
    previousMessages=currentMessages;
    if(sample.messages.length && JSON.stringify(sample.messages).length>3_000_000) throw new ExportError('TOO_LARGE','Der Chat überschreitet das Exportlimit.');
    if(!resetToTop&&sample.messages.some(m=>m.role==='user')){
      await page.evaluate(()=>{for(const e of new Set([document.scrollingElement,...document.querySelectorAll('main,[role="main"],[class*="overflow-y"],[class*="overflow-auto"]')].filter(Boolean)))e.scrollTop=0;});
      resetToTop=true;
    }
    const scroll=await page.evaluate(()=>{
      const all=[document.scrollingElement,...document.querySelectorAll('main, [role="main"], [class*="overflow-y"], [class*="overflow-auto"]')].filter(Boolean);
      const containers=[...new Set(all)].filter(e=>e.scrollHeight>e.clientHeight+8 && e.clientHeight>100);
      let atEnd=true;
      for(const e of containers){
        const bottom=e.scrollHeight-e.clientHeight;
        if(e.scrollTop<bottom-5){atEnd=false;e.scrollTop=Math.min(bottom,e.scrollTop+Math.max(300,e.clientHeight*.85));}
      }
      return {atEnd};
    });
    const fp=fingerprint(sample.messages);
    const roles=new Set(sample.messages.map(m=>m.role));
    if(scroll.atEnd&&!sample.busy&&roles.has('user')&&roles.has('assistant')&&(!provider.googleMode||(sample.messages.length%2===0&&sample.messages.every((m,i)=>m.role===(i%2?'assistant':'user'))))&&fp===previous)unchanged++;else unchanged=0;
    previous=fp;result=sample;
    if(unchanged>=4){
      const current=new Set(sample.messages.map(m=>hash(m.role+'\0'+m.text)));
      // A disappearing message may be an unloaded/virtualized turn. Fail rather than silently omit.
      if([...appeared].some(x=>!current.has(x))) {
        // Streaming or late text updates can also change the fingerprint, so use a conservative failure.
        throw new ExportError('CONTENT_CHANGED','Der Chat enthält nachgeladene oder veränderte Nachrichten. Ein vollständiger Export konnte nicht bestätigt werden.',422,true);
      }
      return result;
    }
    await page.waitForTimeout(650);
  }
  if(!result?.messages.length)throw new ExportError('NO_MESSAGES','Keine Chatnachrichten erkannt. Der Link könnte privat, gelöscht, blockiert oder das Seitenlayout geändert sein.',422,true);
  throw new ExportError('LOAD_TIMEOUT','Der Chat wurde nicht rechtzeitig vollständig und stabil geladen.',504,true);
}
export async function scrape(input,browser){
  const {url,provider}=identify(input);
  let last;
  for(let attempt=1;attempt<=3;attempt++){
    console.log('Browser-Abruf: Versuch '+attempt+'/3 ('+provider.name+')');
    const ctx=await browser.newContext({locale:'de-DE',viewport:{width:1200,height:850},serviceWorkers:'block',acceptDownloads:false});
    let blocked=false;
    try{
      // Do not turn this service into an arbitrary web proxy.
      await ctx.route('**/*',route=>{
        const req=route.request();
        if(!allowedResource(req.url(),provider))return route.abort();
        if(req.isNavigationRequest()){
          let top=true;try{top=req.frame().parentFrame()===null;}catch{}
          if(top){if(provider.googleMode&&/^\/sorry(?:\/|$)/.test(new URL(req.url()).pathname)){blocked=true;return route.abort();}try{const id=identify(req.url());if(id.provider.name!==provider.name)return route.abort();}catch{return route.abort();}}
        }
        if(req.resourceType()==='media')return route.abort();
        return route.continue();
      });
      if(ctx.routeWebSocket)await ctx.routeWebSocket('**/*',ws=>ws.close());
      const page=await ctx.newPage();
      const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
      if(!response)throw new ExportError('NO_RESPONSE','Keine Antwort vom Anbieter.',502,true);
      if([401,403,404,410,429].includes(response.status()))throw new ExportError('SOURCE_'+response.status(),'Der Anbieter meldet HTTP '+response.status()+'. Prüfe die öffentliche Freigabe.',422);
      if(response.status()>=400)throw new ExportError('SOURCE_HTTP','Der Anbieter meldet HTTP '+response.status()+'.',502,true);
      try{if(identify(page.url()).provider.name!==provider.name)throw Error();}catch{throw new ExportError('SOURCE_REDIRECT','Der Anbieter hat auf eine Anmeldeseite oder nicht unterstützte Seite umgeleitet.',422);}
      if(provider.googleMode&&await page.locator('form#captcha-form, iframe[src*="recaptcha"]').count())throw new ExportError('SOURCE_BLOCKED','Google blockiert den automatisierten Abruf durch eine Sicherheitsabfrage.',422);
      const result=await waitForConversation(page,provider);
      return {schemaVersion:1,provider:provider.name,title:result.title||provider.name+'-Chat',source:url,exportedAt:new Date().toISOString(),messageCount:result.messages.length,verification:'stable-dom-heuristic',messages:result.messages};
    }catch(error){
      last=blocked?new ExportError('SOURCE_BLOCKED','Google blockiert den automatisierten Abruf durch eine Sicherheitsabfrage.',422):error instanceof ExportError?error:new ExportError('BROWSER_ERROR','Die Quellseite konnte nicht geladen oder gelesen werden.',502,true);
      console.warn(last.code+': '+last.message);
      if(!last.retryable||attempt===3)throw last;
    }finally{await ctx.close();}
  }
  throw last;
}
