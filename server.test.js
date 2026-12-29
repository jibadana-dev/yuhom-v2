import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

test('landing page and inquiry dashboard flow', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(),'yuhom-test-'));
  process.env.DATA_DIR = dir;
  process.env.ADMIN_PASSWORD = 'test-only-password';
  const { createServer } = await import('./server.js');
  const server = createServer();
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const post = (url,data) => fetch(base + url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  try {
    assert.equal((await fetch(base)).status,200);
    assert.equal((await fetch(base + '/brand')).status,200);
    assert.equal((await fetch(base + '/api/dashboard')).status,401);
    assert.equal((await post('/api/inquiries',{})).status,400);
    const inquiry = {name:'Test customer',email:'test@example.com',business:'Sample shop',service:'Website / web app',idea:'A booking site'};
    assert.equal((await post('/api/inquiries',inquiry)).status,201);
    const login = await post('/api/login',{password:'test-only-password'});
    assert.equal(login.status,200);
    const cookie = login.headers.get('set-cookie').split(';')[0];
    const dashboard = await fetch(base + '/api/dashboard',{headers:{Cookie:cookie}});
    const { records } = await dashboard.json();
    assert.equal(records.length,1);
    assert.equal(records[0].idea,inquiry.idea);
  } finally {
    await new Promise(resolve => server.close(resolve));
    await rm(dir,{recursive:true,force:true});
  }
});
