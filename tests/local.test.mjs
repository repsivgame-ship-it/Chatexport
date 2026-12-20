import {test} from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {makeFile,zipFiles,pdfFromJpegs} from '../docs/export-local.js';
import {identify,bookmarklet} from '../docs/capture.js';
const chat={title:'Prüfchat',provider:'ChatGPT',messages:[{role:'user',text:'Hallo <script>!'},{role:'assistant',text:'Antwort'}]};
test('local export files, valid ZIP & DOCX',async()=>{
  for(const f of ['txt','html','md','csv','json','docx']){
    const b=await makeFile(chat,f);assert.ok(b.length>15);
    if(f==='html')assert.doesNotMatch(new TextDecoder().decode(b),/<script>/);
    if(f==='docx'){const z=await JSZip.loadAsync(b);assert.match(await z.file('word/document.xml').async('string'),/Hallo &lt;script&gt;/);}
  }
  const z=await JSZip.loadAsync(zipFiles({'chat.txt':'Hallo','chat.json':'{}'}));assert.equal(await z.file('chat.txt').async('string'),'Hallo');
});
test('PDF container has correct header, xref and page count',()=>{
  const text=new TextDecoder().decode(pdfFromJpegs([{width:1,height:1,bytes:new Uint8Array([255,216,255,217])}]));
  assert.match(text,/^%PDF-1.4/);assert.match(text,/\/Count 1/);assert.match(text,/xref/);
});
test('reader accepts only public shares',()=>{
  assert.equal(identify('https://chatgpt.com/share/test').rule.name,'ChatGPT');
  assert.throws(()=>identify('https://chatgpt.com/c/private'));assert.throws(()=>identify('https://chatgpt.com.evil.example/share/x'));
  assert.ok(bookmarklet.startsWith('javascript:'));
});
