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
test('recognizes original providers including canonical Gemini shortlinks',()=>{
  const examples=[
    ['https://chatgpt.com/share/example','ChatGPT'],['https://claude.ai/share/example','Claude'],
    ['https://g.co/gemini/share/example','Gemini'],['https://grok.com/share/abc%3D%3D_123','Grok'],
    ['https://x.com/i/grok/share/example','Grok'],['https://perplexity.ai/search/example','Perplexity'],
    ['https://copilot.microsoft.com/shares/example','Copilot'],['https://chat.deepseek.com/share/example','DeepSeek'],
    ['https://chat.qwen.ai/s/example','Qwen'],['https://chat.mistral.ai/chat/example','Mistral'],
    ['https://kimi.com/share/example','Kimi'],['https://poe.com/s/example','Poe'],
    ['https://chat.z.ai/s/example','Z.ai'],['https://manus.im/share/example','Manus'],
    ['https://www.doubao.com/thread/example','Doubao']
  ];
  for(const [url,name] of examples)assert.equal(identify(url).provider.name,name);
  assert.equal(identify(examples[2][0]).url,'https://gemini.google.com/share/example');
});
test('all provider adapters have semantic role fallback',{skip:skipBrowser},async()=>{
  const page=await browser.newPage();
  try{
    await page.setContent('<section data-role="user">Frage</section><section data-role="assistant">Antwort</section>');
    for(const provider of providers){
      const s=await snapshot(page,provider);
      assert.equal(s.messages.length,2,provider.name);assert.equal(s.messages[0].role,'user');assert.equal(s.messages[1].role,'assistant');
    }
  }finally{await page.close();}
});

test('Google AI Mode share URLs and verified redirect parameters are accepted',async()=>{
  const front=await import('../docs/capture.js');
  const short='https://share.google/aimode/test_123';
  const full='https://www.google.com/search?smstk=test&udm=50&source=sh%2Fx%2Faim%2Fm1%2F1&q=Frage';
  for(const u of [short,full]){
    assert.equal(identify(u).provider.name,'Google AI Mode');
    assert.equal(front.identify(u).rule.name,'Google AI Mode');
    assert.equal(identify(u).url,u);
  }
  for(const u of ['https://www.google.com/search?q=hello','https://share.google/search?smstk=x&udm=50&source=sh/x/aim/x','https://www.google.com/search?udm=50&smstk=x','https://share.google/other/123','https://www.google.com/sorry/index']){
    assert.throws(()=>identify(u));assert.throws(()=>front.identify(u));
  }
});
test('Google AI Mode separates prompt and answer blocks',{skip:skipBrowser},async()=>{
  const page=await browser.newPage();
  try{
    await page.setContent('<main><div data-async-type="folsrch"><section><h2>You said: Hello</h2><div><p>First answer</p></div></section><section><h2>You said: Next</h2><div><p>Second answer</p></div></section></div></main>');
    const s=await snapshot(page,providers.find(p=>p.googleMode));
    assert.deepEqual(s.messages.map(m=>[m.role,m.text]),[['user','You said: Hello'],['assistant','First answer'],['user','You said: Next'],['assistant','Second answer']]);
  }finally{await page.close();}
});
