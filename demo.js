// The alert is a local simulation. Never connect this form to a live firewall.
const alertDemo = document.querySelector('.alert');
const controls = alertDemo.querySelector('.controls');
const result = alertDemo.querySelector('.result');
const statusText = result.querySelector('[role="status"]');

alertDemo.addEventListener('submit', event => {
  event.preventDefault();
  const { host, duration } = Object.fromEntries(new FormData(alertDemo));
  const verdict = event.submitter?.value || 'deny';
  const target = host.startsWith('*.') ? 'all subdomains of sketchy-cli.io' : host;
  const effect = verdict === 'allow' ? 'allow' : 'block';
  const time = duration === 'once' ? 'for this request only' : duration;

  controls.hidden = true;
  result.hidden = false;
  result.dataset.verdict = verdict;
  statusText.textContent = `Snatch would ${effect} connections from curl to ${target} ${time}.`;
  statusText.focus({ preventScroll: true });
});

alertDemo.addEventListener('reset', () => {
  result.hidden = true;
  controls.hidden = false;
  alertDemo.elements.host[0].focus({ preventScroll: true });
});
alertDemo.hidden = false;
