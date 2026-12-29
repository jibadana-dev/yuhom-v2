import http from 'node:http';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const root = path.dirname(fileURLToPath(import.meta.url));
if (existsSync(path.join(root, '.env'))) process.loadEnvFile(path.join(root, '.env'));
const publicDir = path.join(root, 'public');
const dataDir = process.env.DATA_DIR || path.join(root, 'data', 'inquiries');
const sessions = new Map();
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.md':'text/markdown; charset=utf-8'};
const services = ['Website / web app','Mobile app','AI & automation','Other / not sure'];
function json(res, status, data, headers = {}) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers});
  res.end(JSON.stringify(data));
}
async function body(req) {
  let value = '';
  for await (const chunk of req) {
    value += chunk;
    if (value.length > 18000) throw new Error('Request too large.');
  }
  return JSON.parse(value);
}
function session(req) {
  const token = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith('yuhom_session='))?.split('=')[1];
  const expires = sessions.get(token);
  if (!expires || expires < Date.now()) { sessions.delete(token); return false; }
  return true;
}
function validate(input) {
  const clean = Object.fromEntries(['name','email','business','service','idea'].map(k => [k, typeof input[k] === 'string' ? input[k].trim() : '']));
  if (!clean.name || clean.name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email) || clean.email.length > 254 ||
      clean.business.length > 150 || !services.includes(clean.service) || !clean.idea || clean.idea.length > 5000)
    throw new Error('Please check your name, email, service and idea.');
  return clean;
}
async function notify(record) {
  const { RESEND_API_KEY, INQUIRY_EMAIL, FROM_EMAIL } = process.env;
  if (!RESEND_API_KEY || !INQUIRY_EMAIL || !FROM_EMAIL) return 'not configured';
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method:'POST', headers:{Authorization:'Bearer ' + RESEND_API_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({from:FROM_EMAIL,to:[INQUIRY_EMAIL],reply_to:record.email,
        subject:'New YUHOM inquiry: ' + record.service,
        text: `Name: ${record.name}\nEmail: ${record.email}\nBusiness: ${record.business || 'Not provided'}\nService: ${record.service}\n\n${record.idea}`})
    });
    return response.ok ? 'sent' : 'failed';
  } catch { return 'failed'; }
}
async function save(record) {
  await mkdir(dataDir, {recursive:true});
  await writeFile(path.join(dataDir, record.id + '.json'), JSON.stringify(record, null, 2));
}
async function handle(req,res) {
  const url = new URL(req.url, 'http://localhost');
  const route = url.pathname;
  if (req.method === 'POST' && route === '/api/inquiries') {
    let fields;
    try { fields = validate(await body(req)); } catch (error) { return json(res,400,{error:error.message}); }
    const record = {id:randomUUID(),createdAt:new Date().toISOString(),...fields,notification:'pending'};
    await save(record);
    record.notification = await notify(record);
    await save(record);
    return json(res,201,{ok:true});
  }
  if (req.method === 'POST' && route === '/api/login') {
    if (!process.env.ADMIN_PASSWORD) return json(res,503,{error:'Dashboard access has not been configured.'});
    let input;
    try { input = await body(req); } catch { return json(res,400,{error:'Invalid request.'}); }
    if (input.password !== process.env.ADMIN_PASSWORD) return json(res,401,{error:'Incorrect password.'});
    const token = randomUUID();
    sessions.set(token,Date.now()+8*60*60*1000);
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    return json(res,200,{ok:true},{'Set-Cookie':`yuhom_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${secure}`});
  }
  if (route === '/api/dashboard' && req.method === 'GET') {
    if (!session(req)) return json(res,401,{error:'Please sign in.'});
    const files = existsSync(dataDir) ? await readdir(dataDir) : [];
    const records = await Promise.all(files.filter(f => f.endsWith('.json')).map(async f => JSON.parse(await readFile(path.join(dataDir,f),'utf8'))));
    return json(res,200,{records:records.sort((a,b) => b.createdAt.localeCompare(a.createdAt))});
  }
  if (route === '/api/logout' && req.method === 'POST') {
    const token = (req.headers.cookie || '').match(/(?:^|;\s*)yuhom_session=([^;]+)/)?.[1];
    sessions.delete(token);
    return json(res,200,{ok:true},{'Set-Cookie':'yuhom_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'});
  }
  if (route.startsWith('/api/')) return json(res,404,{error:'Not found.'});
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res,405,{error:'Method not allowed.'});
  const pages = {'/':'index.html','/dashboard':'dashboard.html','/brand':'brand.html','/brand.md':'brand.md'};
  const relative = pages[route] || decodeURIComponent(route).replace(/^\/+/, '');
  const file = path.resolve(publicDir,relative);
  if (!file.startsWith(publicDir + path.sep)) return json(res,404,{error:'Not found.'});
  try {
    const content = await readFile(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream'});
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch { json(res,404,{error:'Not found.'}); }
}
export function createServer() {
  return http.createServer((req,res) => handle(req,res).catch(() => {
    if (!res.headersSent) json(res,500,{error:'Something went wrong. Please try again.'});
    else res.end();
  }));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  createServer().listen(port, () => console.log('YUHOM is running at http://localhost:' + port));
}

