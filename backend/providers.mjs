export class ExportError extends Error {
  constructor(code, message, status = 422, retryable = false) {
    super(message); this.code = code; this.status = status; this.retryable = retryable;
  }
}
const spec = (name, hosts, path, user, assistant, resources = []) => ({name, hosts, path, user, assistant, resources});
export const providers = [
  spec('ChatGPT', ['chatgpt.com','chat.openai.com'], /^\/share\/[\w-]+\/?$/, ['[data-message-author-role="user"]'], ['[data-message-author-role="assistant"]'], ['openai.com','oaistatic.com','oaiusercontent.com']),
  spec('Claude', ['claude.ai'], /^\/share\/[\w-]+\/?$/, ['[data-testid="user-message"]','[data-is-user-message="true"]'], ['[data-testid="assistant-message"]','[data-is-assistant-message="true"]','.font-claude-message'], ['anthropic.com','claude.ai']),
  spec('Gemini', ['gemini.google.com'], /^\/share\/[\w-]+\/?$/, ['user-query','[data-test-id="user-query"]'], ['model-response','[data-test-id="model-response"]'], ['google.com','gstatic.com','googleusercontent.com']),
  spec('Grok', ['grok.com','www.grok.com'], /^\/share\/[\w-]+\/?$/, ['[data-message-author-role="user"]','[data-testid="user-message"]','[data-role="user"]'], ['[data-message-author-role="assistant"]','[data-testid="assistant-message"]','[data-role="assistant"]'], ['x.ai','grok.com']),
  spec('Perplexity', ['www.perplexity.ai','perplexity.ai'], /^\/search\/[\w.-]+\/?$/, ['[data-testid="user-message"]','[data-testid="query-text"]','[data-role="user"]'], ['[data-testid="assistant-message"]','[data-testid="answer"]','[data-role="assistant"]'], ['perplexity.ai','pplx.ai']),
  spec('Copilot', ['copilot.microsoft.com'], /^\/shares?\/[\w-]+\/?$/, ['[data-content="user-message"]','[data-testid="user-message"]','[data-role="user"]'], ['[data-content="ai-message"]','[data-testid="assistant-message"]','[data-role="assistant"]'], ['microsoft.com','bing.com','msn.com','azureedge.net']),
  spec('DeepSeek', ['chat.deepseek.com'], /^\/share\/[\w-]+\/?$/, ['[data-role="user"]','[data-testid="user-message"]','[data-message-author-role="user"]'], ['[data-role="assistant"]','[data-testid="assistant-message"]','[data-message-author-role="assistant"]'], ['deepseek.com'])
];
export function identify(value) {
  let u;
  try { u = new URL(value); } catch { throw new ExportError('INVALID_URL','Bitte einen gültigen öffentlichen Freigabelink eingeben.',400); }
  if (u.protocol !== 'https:' || u.username || u.password || u.port || u.href.length > 2000) throw new ExportError('INVALID_URL','Nur HTTPS-Freigabelinks ohne Zugangsdaten sind erlaubt.',400);
  const p = providers.find(p => p.hosts.includes(u.hostname) && p.path.test(u.pathname));
  if (!p) throw new ExportError('UNSUPPORTED_URL','Dieser Link ist kein unterstützter öffentlicher KI-Freigabelink.',400);
  u.hash=''; u.search='';
  return {url:u.href, provider:p};
}
export function allowedResource(raw,p) {
  try {
    const u=new URL(raw);
    if(u.protocol==='data:' || u.protocol==='blob:') return true;
    if(u.protocol!=='https:' || u.username || u.password || u.port) return false;
    return [...p.hosts,...p.resources].some(h=>u.hostname===h||u.hostname.endsWith('.'+h));
  } catch { return false; }
}
