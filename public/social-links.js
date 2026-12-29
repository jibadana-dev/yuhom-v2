/* Add your full profile URLs between the quotes when ready. */
const socialProfiles = [
  { name: 'Facebook', url: '', icon: '<path d="M14 21v-8h3l.5-4H14V7c0-1 .4-2 2-2h2V2.4c-.8-.2-2-.4-3.2-.4C11.6 2 10 4 10 7v2H7v4h3v8"/>' },
  { name: 'Instagram', url: '', icon: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.1"/>' },
  { name: 'LinkedIn', url: '', icon: '<path d="M5 9v11M5 5h.1M10 20V9h4v2c1-3 6-3 6 2v7M14 20v-7"/>' },
  { name: 'TikTok', url: '', icon: '<path d="M14 3v13a4 4 0 1 1-4-4m4-9c1 4 3 6 7 6"/>' }
];
const socialContainer = document.getElementById('social-links');
socialProfiles.forEach(profile => {
  let destination = '';
  try {
    const parsed = new URL(profile.url);
    if (parsed.protocol === 'https:') destination = parsed.href;
  } catch {}
  const item = document.createElement(destination ? 'a' : 'span');
  item.className = 'social-link';
  if (destination) {
    item.href = destination;
    item.target = '_blank';
    item.rel = 'noopener noreferrer';
  } else {
    item.setAttribute('aria-disabled', 'true');
  }
  item.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + profile.icon + '</svg>';
  const name = document.createElement('span');
  name.textContent = profile.name;
  item.append(name);
  if (!destination) {
    const status = document.createElement('small');
    status.className = 'social-status';
    status.textContent = 'Soon';
    item.append(status);
  }
  socialContainer.append(item);
});
