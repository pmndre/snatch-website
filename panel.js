// Illustrative traffic only. Nothing here reads local network state or contacts a host.
(() => {
  const panel = document.querySelector('.snatch');
  const find = selector => panel.querySelector(selector);
  const traffic = find('.traffic');
  const play = find('.playback');
  const services = { filter: true, dns: true, vpn: true };
  const providers = ['9.9.9.9 · DoH', 'dns.quad9.net · DoT', '1.1.1.1 · DoH'];
  const requests = [
    ['curl', 'telemetry.example:443', 'deny'],
    ['node', 'registry.npmjs.org:443', 'allow'],
    ['python', 'pypi.org:443', 'allow'],
    ['sh', 'beacon.example:443', 'deny'],
    ['git', 'github.com:443', 'allow']
  ];
  const hints = {
    Pine: 'Pine reviews suspicious connections.',
    'Ask Me': 'You decide which requests to allow.',
    'Ask All': 'Pine reviews every unknown connection.',
    Silent: 'Log unknown connections and allow them.',
    Bypass: 'Allow all outgoing connections.'
  };
  const stats = panel.querySelectorAll('.totals b');
  let mode = 'Pine', provider = 0, index = 0, timer, resolved = false;
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = true;

  function schedule() {
    clearTimeout(timer);
    if (paused || !visible || document.hidden || !services.filter) return;
    if (resolved) timer = setTimeout(next, 1900);
    else if (mode !== 'Ask Me') timer = setTimeout(() => decide(requests[index][2]), 2700);
  }

  function decide(verdict) {
    if (resolved || !services.filter) return;
    resolved = true;
    const allowed = verdict === 'allow';
    const counter = stats[allowed ? 0 : 1];
    counter.textContent = Number(counter.textContent) + 1;
    const actor = mode === 'Ask Me' ? 'You' : 'Pine';
    const text = mode === 'Bypass' ? 'Allowed · Bypass' : mode === 'Silent' ? 'Allowed · Logged' : `${actor} ${allowed ? 'allowed' : 'denied'} this request`;
    showState(verdict, text);
    schedule();
  }

  function showState(state, message) {
    traffic.dataset.state = state;
    find('.outcome').textContent = message;
    const manual = state === 'manual';
    const focused = traffic.contains(document.activeElement);
    find('.manual').hidden = !manual;
    play.hidden = manual || state === 'off';
    if (focused) (manual ? find('.manual button') : play).focus({ preventScroll: true });
    play.setAttribute('aria-label', paused ? 'Resume incoming requests' : 'Pause incoming requests');
    play.querySelector('path').setAttribute('d', paused ? 'M3 2v12l11-6Z' : 'M4 2h3v12H4zm5 0h3v12H9z');
  }

  function incoming() {
    clearTimeout(timer);
    resolved = false;
    const [app, host] = requests[index];
    find('.route b').textContent = services.filter ? app : 'Network Filter';
    find('.route code').textContent = services.filter ? host : 'Off';
    find('.mode-hint').textContent = services.filter ? hints[mode] : 'Turn on the network filter to resume.';
    if (!services.filter) return showState('off', 'Filtering paused');
    if (mode === 'Silent' || mode === 'Bypass') return decide('allow');
    if (mode === 'Ask Me') showState('manual', 'Pending');
    else showState('pending', 'Pine is reviewing…');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      find('.route').animate([{opacity: 0, transform:'translateY(-5px)'}, {opacity:1, transform:'none'}], {duration: 240});
    }
    schedule();
  }

  function next() {
    index = (index + 1) % requests.length;
    if (services.dns) stats[2].textContent = Number(stats[2].textContent) + 1;
    incoming();
  }

  function updateServices() {
    const labels = {filter: 'Active', dns: providers[provider], vpn: 'ch-zrh-wg-001'};
    for (const button of panel.querySelectorAll('.service')) {
      const key = button.dataset.service;
      button.setAttribute('aria-checked', services[key]);
      button.querySelector('small').textContent = services[key] ? labels[key] : 'Off';
    }
    find('.dns').hidden = !services.dns;
  }

  panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button === play) {
      paused = !paused;
      showState(traffic.dataset.state, find('.outcome').textContent);
      schedule();
    } else if (button.closest('.manual')) {
      paused = false;
      decide(button.value);
    } else if (button.dataset.service) {
      const key = button.dataset.service;
      services[key] = !services[key];
      updateServices();
      if (key === 'filter') incoming();
    } else if (button.closest('.segments')) {
      const group = button.closest('.segments');
      for (const option of group.children) option.setAttribute('aria-pressed', button === option);
      if (group.matches('.modes')) {
        mode = button.textContent;
        paused = false;
        if (resolved) next(); else incoming();
      } else {
        provider = [...group.children].indexOf(button);
        updateServices();
      }
    }
  });
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(panel);
  panel.hidden = false;
  incoming();
})();
