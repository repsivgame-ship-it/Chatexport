export class ExportError extends Error {
  constructor(code,message,status=422,retryable=false){super(message);this.code=code;this.status=status;this.retryable=retryable;}
}
const genericUser=['[data-message-author-role="user"]','[data-message-role="user"]','[data-role="user"]','[data-author="user"]','[data-testid="user-message"]','[data-testid="human-message"]','[data-is-user-message="true"]','[data-sender="user"]','.user-message','.message-user'];
const genericAssistant=['[data-message-author-role="assistant"]','[data-message-role="assistant"]','[data-role="assistant"]','[data-role="bot"]','[data-author="assistant"]','[data-testid="assistant-message"]','[data-testid="bot-message"]','[data-is-assistant-message="true"]','[data-sender="assistant"]','.assistant-message','.message-assistant','.bot-message'];
const spec=(name,hosts,path,user,assistant,resources=[])=>({name,hosts,path,user:[...new Set([...user,...genericUser])],assistant:[...new Set([...assistant,...genericAssistant])],resources});
export const providers=[
  spec('ChatGPT',['chatgpt.com','chat.openai.com'],/^\/share\/[\w-]+\/?$/,[],[],['openai.com','oaistatic.com','oaiusercontent.com']),
  spec('Claude',['claude.ai'],/^\/share\/[\w-]+\/?$/,['[data-testid="user-message"]','.font-user-message'],['[data-testid="assistant-message"]','.font-claude-message','.font-claude-response'],['anthropic.com','claude.ai']),
  spec('Gemini',['gemini.google.com'],/^\/share\/[\w-]+\/?$/,['user-query','[data-test-id="user-query"]','.user-query-container'],['model-response','[data-test-id="model-response"]','.model-response'],['google.com','gstatic.com','googleusercontent.com']),
  {...spec('Google AI Mode',['share.google','www.google.com','google.com','www.google.de','google.de'],/^(?:\/aimode\/[\w-]+\/?|\/search)$/,[],[],['google.com','google.de','gstatic.com','googleusercontent.com','googleapis.com']),googleMode:true},
  spec('Grok',['grok.com','www.grok.com','x.com'],/^\/(?:i\/grok\/)?share\/[\w=%.-]+\/?$/,['[data-testid="user-message"]','[data-message-type="user"]'],['[data-testid="assistant-message"]','[data-message-type="assistant"]'],['x.ai','grok.com','x.com','twimg.com']),
  spec('Perplexity',['www.perplexity.ai','perplexity.ai'],/^\/search\/[\w.-]+\/?$/,['[data-testid="user-message"]','[data-testid="query-text"]','[data-testid="search-query"]'],['[data-testid="assistant-message"]','[data-testid="answer"]','[data-testid="answer-content"]'],['perplexity.ai','pplx.ai']),
  spec('Copilot',['copilot.microsoft.com'],/^\/shares?\/[\w-]+\/?$/,['[data-content="user-message"]','[data-testid="user-message"]'],['[data-content="ai-message"]','[data-testid="assistant-message"]'],['microsoft.com','bing.com','msn.com','azureedge.net']),
  spec('DeepSeek',['chat.deepseek.com'],/^\/share\/[\w-]+\/?$/,['[data-role="user"]','[data-role="human"]'],['[data-role="assistant"]','[data-role="model"]'],['deepseek.com']),
  spec('Qwen',['chat.qwen.ai','qianwen.com','www.qianwen.com'],/^\/(?:s|share\/chat)\/[\w-]+\/?$/,['[data-message-type="user"]','.chat-user-message'],['[data-message-type="assistant"]','.chat-assistant-message'],['qwen.ai','qianwen.com','alicdn.com','aliyuncs.com']),
  spec('Mistral',['chat.mistral.ai'],/^\/chat\/[\w-]+\/?$/,['[data-testid="user-message"]','[data-role="user"]'],['[data-testid="assistant-message"]','[data-role="assistant"]'],['mistral.ai']),
  spec('Kimi',['kimi.com','www.kimi.com'],/^\/share\/[\w-]+\/?$/,['[data-role="user"]','.segment-user'],['[data-role="assistant"]','.segment-assistant'],['kimi.com','moonshot.cn','moonshot.ai']),
  spec('Poe',['poe.com','www.poe.com'],/^\/s\/[\w-]+\/?$/,['[data-testid="user-message"]','[data-role="user"]'],['[data-testid="bot-message"]','[data-role="bot"]'],['poe.com','quora.com','quoracdn.net']),
  spec('Z.ai',['chat.z.ai','chatglm.cn','www.chatglm.cn'],/^\/(?:s|share)\/[\w-]+\/?$/,['[data-role="user"]','.user-message'],['[data-role="assistant"]','.assistant-message'],['z.ai','chatglm.cn','bigmodel.cn']),
  spec('Manus',['manus.im','www.manus.im'],/^\/share\/[\w-]+\/?$/,['[data-role="user"]','[data-testid="human-message"]'],['[data-role="assistant"]','[data-testid="agent-message"]'],['manus.im','manuscdn.com']),
  spec('Doubao',['doubao.com','www.doubao.com'],/^\/thread\/[\w-]+\/?$/,['[data-role="user"]','[data-testid="user-message"]'],['[data-role="assistant"]','[data-testid="assistant-message"]'],['doubao.com','byteimg.com','bytedance.com'])
];
export function identify(value){
  let u;
  try{u=new URL(value);}catch{throw new ExportError('INVALID_URL','Bitte einen gültigen öffentlichen Freigabelink eingeben.',400);}
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.href.length>2000)throw new ExportError('INVALID_URL','Nur HTTPS-Freigabelinks ohne Zugangsdaten sind erlaubt.',400);
  if(u.hostname==='g.co'&&/^\/gemini\/share\/[\w-]+\/?$/.test(u.pathname))u=new URL('https://gemini.google.com'+u.pathname.replace('/gemini',''));
  const p=providers.find(p=>p.hosts.includes(u.hostname)&&p.path.test(u.pathname)&&(!p.googleMode||(u.hostname==='share.google'?u.pathname.startsWith('/aimode/'):u.pathname==='/search'&&u.searchParams.get('udm')==='50'&&!!u.searchParams.get('smstk')&&/^sh\/x\/aim\//.test(u.searchParams.get('source')||''))));
  if(!p)throw new ExportError('UNSUPPORTED_URL','Dieser Link ist kein unterstützter öffentlicher KI-Freigabelink.',400);
  // Percent-encoded separators and path traversal are not valid IDs.
  if(/%(?:2f|5c|2e|00)/i.test(u.pathname))throw new ExportError('INVALID_URL','Ungültiger Freigabepfad.',400);
  u.hash='';if(!p.googleMode||u.hostname==='share.google')u.search='';return {url:u.href,provider:p};
}
export function allowedResource(raw,p){
  try{const u=new URL(raw);if(u.protocol==='data:'||u.protocol==='blob:')return true;if(u.protocol!=='https:'||u.username||u.password||u.port)return false;return [...p.hosts,...p.resources].some(h=>u.hostname===h||u.hostname.endsWith('.'+h));}catch{return false;}
}
