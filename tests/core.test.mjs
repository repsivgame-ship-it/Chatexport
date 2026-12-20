import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {identify,allowedResource,providers} from '../backend/providers.mjs';
import {launch,snapshot,waitForConversation} from '../backend/scrape.mjs';
import {formats,render} from '../backend/formats.mjs';
import JSZip from 'jszip';
let browser;
const skipBrowser=process.env.SKIP_BROWSER_TESTS==='1';
before(async()=>{if(!skipBrowser)browser=await launch()});
after(async()=>{await browser?.close()});
test('URL allowlist rejects credentials, spoof domains and private links',()=>{
  assert.equal(identify('https://chatgpt.com/share/test').provider.name,'ChatGPT');
  for(const u of ['http://chatgpt.com/share/test','https://chatgpt.com.evil.example/share/x','https://user@chatgpt.com/share/x','https://chatgpt.com/c/private','https://127.0.0.1/share/x','https://chatgpt.com:9999/share/x'])assert.throws(()=>identify(u));
  assert.equal(allowedResource('https://127.0.0.1/',providers[0]),false);
  assert.equal(allowedResource('https://abc.oaistatic.com/icon',providers[0]),true);
});
test('extracts ordered messages, waits for late content and preserves formatting',{skip:skipBrowser},async()=>{
  const page=await browser.newPage();
  try{
    await page.setContent('<title>Prüfchat</title><article data-message-author-role="user"><p>Hallo &amp; Welt!</p></article><article data-message-author-role="assistant"><p>Antwort</p><pre><code>let a = 1;</code></pre><table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table><button>Copy</button><a href="javascript:alert(1)">Unsicher</a></article>');
    await page.evaluate(()=>setTimeout(()=>{let n=document.createElement('article');n.setAttribute('data-message-author-role','user');n.innerHTML='<p>Später geladen</p>';document.body.append(n)},1100));
    const s=await waitForConversation(page,providers[0],10000);
    assert.equal(s.messages.length,3);assert.equal(s.messages[0].role,'user');assert.equal(s.messages[1].role,'assistant');
    assert.match(s.messages[1].html,/<table>/);assert.doesNotMatch(s.messages[1].html,/javascript:|<button>|Copy/);assert.match(s.messages[1].markdown,/\| A \| B \|/);
    const c={provider:'ChatGPT',title:s.title,source:'https://chatgpt.com/share/test',exportedAt:new Date().toISOString(),messageCount:s.messages.length,messages:s.messages};
    for(const format of formats){
      const data=await render(c,format,browser);assert.ok(data.length>20,format);
      if(format==='pdf')assert.equal(data.subarray(0,4).toString(),'%PDF');
      if(format==='docx')assert.ok((await JSZip.loadAsync(data)).file('word/document.xml'));
      if(format==='json')assert.equal(JSON.parse(data).messages.length,3);
    }
    const zip=await JSZip.loadAsync(await render(c,'zip',browser,['txt','html']));
    assert.deepEqual(Object.keys(zip.files).sort(),['chat.html','chat.txt']);
  }finally{await page.close();}
});
test('rejects unknown chat markup rather than returning an empty export',{skip:skipBrowser},async()=>{
  const page=await browser.newPage();
  try{await page.setContent('<p>Not a chat</p>');assert.equal((await snapshot(page,providers[0])).messages.length,0);await assert.rejects(()=>waitForConversation(page,providers[0],1000),e=>e.code==='NO_MESSAGES');}
  finally{await page.close();}
});

test('six non-PDF formats, DOCX and selected-format ZIP work without a browser',async()=>{
  const c={provider:'ChatGPT',title:'Testchat',source:'https://chatgpt.com/share/test',exportedAt:'2026-12-20T00:00:00.000Z',messageCount:2,messages:[{role:'user',text:'Hallo',html:'<p>Hallo</p>',markdown:'Hallo'},{role:'assistant',text:'Antwort',html:'<p><b>Antwort</b></p>',markdown:'**Antwort**'}]};
  for(const f of formats.filter(x=>x!=='pdf')){
    const data=await render(c,f,null);assert.ok(data.length>20,f);
    if(f==='docx')assert.ok((await JSZip.loadAsync(data)).file('word/document.xml'));
    if(f==='json')assert.equal(JSON.parse(data).messageCount,2);
    if(f==='md')assert.match(data.toString(),/\*\*Antwort\*\*/);
  }
  const z=await JSZip.loadAsync(await render(c,'zip',null,['html','txt']));
  assert.deepEqual(Object.keys(z.files).sort(),['chat.html','chat.txt']);
});
test('load-check waits through a changing conversation until stable',async()=>{
  let reads=0;
  const message=(role,text)=>({role,text,markdown:text,html:'<p>'+text+'</p>'});
  const page={
    evaluate:async(_fn,arg)=>{
      if(!arg)return {atEnd:true};
      reads++;
      return {title:'Test',busy:false,messages:[message('user','A'),message('assistant','B'),...(reads>=3?[message('user','C')]:[])]};
    },
    waitForTimeout:async()=>{}
  };
  const out=await waitForConversation(page,providers[0],1000);
  assert.equal(out.messages.length,3);assert.ok(reads>=7);
});
