const byId = id => document.getElementById(id);
const pesos = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 });
const clamp = (value, max) => Math.max(0, Math.min(max, Number(value) || 0));
function updateOpportunity() {
  const visitors = clamp(byId('visitors').value, 1000000);
  const conversion = clamp(byId('conversion').value, 100);
  const sale = clamp(byId('sale').value, 10000000);
  const sales = Math.round(visitors * conversion / 100 * 100) / 100;
  byId('op-result').textContent = pesos.format(sales * sale);
  byId('op-detail').textContent = `${sales.toLocaleString('en-PH')} potential sales × ${pesos.format(sale)}`;
}
['visitors','conversion','sale'].forEach(id => byId(id).addEventListener('input', updateOpportunity));
const ranges = {
  web: [[25000,50000],[60000,120000],[130000,250000]],
  mobile: [[80000,150000],[160000,300000],[320000,600000]],
  ai: [[15000,35000],[40000,90000],[100000,200000]]
};
function updateEstimate() {
  const index = ['basic','standard','advanced'].indexOf(byId('scope').value);
  const [low,high] = ranges[byId('project-type').value][index];
  byId('estimate-result').textContent = `${pesos.format(low)} – ${pesos.format(high)}`;
}
['project-type','scope'].forEach(id => byId(id).addEventListener('change', updateEstimate));
document.querySelectorAll('[data-service]').forEach(link => link.addEventListener('click', () => {
  byId('project-type').value = link.dataset.service;
  updateEstimate();
}));
byId('estimate-inquire').addEventListener('click', () => {
  const type = byId('project-type').selectedOptions[0].textContent;
  document.querySelector('#inquiry-form [name="service"]').value = type === 'Website / web app' ? type : type;
});
let demoTimers = [];
byId('run-demo').addEventListener('click', () => {
  demoTimers.forEach(clearTimeout);
  const steps = [...document.querySelectorAll('.demo-step')];
  steps.forEach(step => step.classList.remove('active'));
  byId('run-demo').disabled = true;
  byId('run-demo').textContent = 'Running…';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const delay = reduced ? 0 : 650;
  steps.forEach((step, index) => demoTimers.push(setTimeout(() => {
    step.classList.add('active');
    if (index === steps.length - 1) {
      byId('run-demo').disabled = false;
      byId('run-demo').textContent = 'Run again';
    }
  }, delay * index)));
});
const toggle = document.querySelector('.menu-toggle');
toggle.addEventListener('click', () => {
  const open = document.querySelector('nav').classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
document.querySelectorAll('nav a').forEach(link => link.addEventListener('click', () => {
  document.querySelector('nav').classList.remove('open');
  toggle.setAttribute('aria-expanded','false');
}));
byId('inquiry-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button');
  const status = byId('form-status');
  button.disabled = true;
  status.textContent = 'Sending your inquiry…';
  try {
    const response = await fetch('/api/inquiries', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Unable to send your inquiry.');
    status.textContent = 'Thank you! Your inquiry has been saved for the YUHOM team.';
    form.reset();
  } catch (error) {
    status.textContent = error.message || 'Something went wrong. Please try again.';
  } finally { button.disabled = false; }
});
updateOpportunity();
updateEstimate();
