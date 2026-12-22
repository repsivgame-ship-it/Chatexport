import {writeFile} from 'node:fs/promises';
import {launch,scrape} from './scrape.mjs';
import {formats,render} from './formats.mjs';
import {identify} from './providers.mjs';
const [url,format='pdf',output,selection='']=process.argv.slice(2);
let browser;
try{
  identify(url);
  if(![...formats,'zip'].includes(format))throw Error('Formate: '+[...formats,'zip'].join(', '));
  console.log('Chat wird geladen und geprüft …');
  browser=await launch();
  const chat=await scrape(url,browser);
  const selected=selection?selection.split(','):formats;
  if(selected.some(f=>!formats.includes(f))||new Set(selected).size!==selected.length)throw Error('Ungültige ZIP-Auswahl.');
  const data=await render(chat,format,browser,selected);
  const name=output||'chat-'+chat.provider.toLowerCase()+'.'+format;
  await writeFile(name,data);console.log(chat.messageCount+' Nachrichten – '+name);
}catch(e){console.error((e.code?e.code+': ':'')+e.message);process.exitCode=1;}finally{await browser?.close();}
