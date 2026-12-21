const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, 'public');
const port = Number(process.env.UI_PORT || 3000);
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8'};
function json(res, status, value) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store'});
  res.end(JSON.stringify(value));
}
function baseURL(value) {
  const u = new URL(value);
  const local = ['localhost','127.0.0.1','[::1]'].includes(u.hostname);
  if (u.username || u.password || u.search || u.hash || !(local && ['http:','https:'].includes(u.protocol) || u.protocol === 'https:' && u.hostname.endsWith('.trycloudflare.com'))) throw new Error('Use a local API URL or an HTTPS trycloudflare.com tunnel.');
  return u.origin;
}
const server = http.createServer(async (req,res) => {
  if (req.method === 'POST' && ['/api/query','/api/check'].includes(req.url)) {
    try {
      if (req.headers.origin && req.headers.origin !== 'http://'+req.headers.host) return json(res,403,{detail:'Invalid origin'});
      let body = '';
      for await (const chunk of req) { body += chunk; if (body.length > 100000) return json(res,413,{detail:'Request too large'}); }
      const {url,key,question} = JSON.parse(body);
      const base = baseURL(url);
      const check = req.url === '/api/check';
      if (!check && (typeof question !== 'string' || !question.trim())) return json(res,400,{detail:'Enter a question.'});
      const result = await fetch(base+(check?'/':'/query'), {
        method:check?'GET':'POST', redirect:'error',
        headers:check?{}:{'Content-Type':'application/json','X-API-Key':String(key||'')},
        body:check?undefined:JSON.stringify({question}),
        signal:AbortSignal.timeout(check?10000:180000)
      });
      const raw = await result.text();
      let data; try { data=JSON.parse(raw); } catch { return json(res,502,{detail:'API returned a non-JSON response ('+result.status+').'}); }
      return json(res,result.status,data);
    } catch (e) { return json(res,502,{detail:e.message==='fetch failed'?'Cannot reach the API. Start FastAPI and check the URL.':e.message}); }
  }
  const files = {'/':'index.html','/index.html':'index.html','/style.css':'style.css','/app.js':'app.js'};
  const file = files[req.url];
  if (req.method !== 'GET' || !file) return json(res,404,{detail:'Not found'});
  res.writeHead(200,{'Content-Type':mime[path.extname(file)],'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
  fs.createReadStream(path.join(root,file)).pipe(res);
});
server.listen(port,'127.0.0.1',()=>console.log('RAG Chat UI: http://127.0.0.1:'+port));
