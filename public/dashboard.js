const login = document.getElementById('login');
const records = document.getElementById('records');
const status = document.getElementById('login-status');
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
async function loadRecords() {
  const response = await fetch('/api/dashboard');
  if (!response.ok) { login.hidden = false; records.hidden = true; return; }
  const data = await response.json();
  login.hidden = true; records.hidden = false;
  document.getElementById('count').textContent = data.records.length + ' inquiries';
  const list = document.getElementById('record-list');
  list.replaceChildren();
  if (!data.records.length) list.append(element('p','No inquiries yet.','panel'));
  data.records.forEach(record => {
    const card = element('article',null,'panel record-card');
    card.append(element('h3',record.name));
    card.append(element('p',record.email + (record.business ? ' · ' + record.business : '')));
    card.append(element('p',record.service + ' · ' + new Date(record.createdAt).toLocaleString()));
    card.append(element('p',record.idea,'record-idea'));
    card.append(element('small','Email notification: ' + record.notification,'fine'));
    list.append(card);
  });
}
login.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    const response = await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(login)))});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    login.reset(); status.textContent = ''; await loadRecords();
  } catch (error) { status.textContent = error.message || 'Unable to sign in.'; }
});
document.getElementById('logout').addEventListener('click', async () => {
  await fetch('/api/logout',{method:'POST'});
  await loadRecords();
});
loadRecords().catch(() => { status.textContent = 'Unable to load dashboard.'; });
