import {test} from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {GitHubExportClient,extractArtifact,validRepo} from '../docs/github-export.js';
const response=value=>new Response(JSON.stringify(value),{status:200,headers:{'Content-Type':'application/json'}});
test('GitHub API dispatch, polling, result download and selected ZIP extraction',async()=>{
  const zip=new JSZip();zip.file('chat.txt','Ein Test');
  const blob=await zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
  const calls=[];
  const fetcher=async(url,init)=>{
    assert.equal(new URL(url).origin,'https://api.github.com');
    assert.equal(init.headers.Authorization,'Bearer github_pat_test');
    calls.push([url,init.method]);
    if(url.endsWith('/repos/owner/ChatExport'))return response({permissions:{push:true},default_branch:'main'});
    if(url.endsWith('/export-chat.yml'))return response({state:'active'});
    if(url.endsWith('/dispatches')){const b=JSON.parse(init.body);assert.deepEqual(b.inputs,{url:'https://share.google/aimode/test',format:'txt',formats:'txt',request_id:'abc',public_ok:true});return response({workflow_run_id:23});}
    if(url.endsWith('/runs/23'))return response({status:'completed',conclusion:'success'});
    if(url.endsWith('/jobs?per_page=50'))return response({jobs:[{steps:[{status:'completed',name:'Export'}]}]});
    if(url.endsWith('/runs/23/artifacts'))return response({artifacts:[{id:42,name:'ChatExport-23',expired:false}]});
    if(url.endsWith('/artifacts/42/zip'))return new Response(blob);
    throw Error('Unexpected API request: '+url);
  };
  const client=new GitHubExportClient('owner/ChatExport','github_pat_test',fetcher);
  assert.equal((await client.connect()).branch,'main');
  const id=await client.start({url:'https://share.google/aimode/test',format:'txt',formats:['txt'],consent:true,requestId:'abc'});
  assert.equal(id,23);
  assert.equal((await client.watch(id)).run.conclusion,'success');
  assert.equal((await client.artifacts(id))[0].id,42);
  assert.equal(await (await extractArtifact(await client.download(42),'chat.txt')).text(),'Ein Test');
  assert.equal(calls.length,7);
  client.clear();
  await assert.rejects(()=>client.connect(),/nicht verbunden/);
});
test('repository and consent validation plus older GitHub dispatch responses',async()=>{
  assert.throws(()=>validRepo('owner/../bad'));
  const client=new GitHubExportClient('owner/repo','github_pat_test',async(url)=>{
    if(url.endsWith('/dispatches'))return new Response(null,{status:204});
    return response({workflow_runs:[{id:12,display_title:'ChatExport · request-1'}]});
  });
  await assert.rejects(()=>client.start({consent:false}),/bestätige/);
  assert.equal(await client.start({url:'https://chatgpt.com/share/test',format:'pdf',consent:true,requestId:'request-1'}),12);
});
