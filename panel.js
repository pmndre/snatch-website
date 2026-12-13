// Menu bar simulation. Profiles, decisions and stats exist only in this page.
(() => {
  const panel = document.querySelector('.snatch');
  const find = selector => panel.querySelector(selector);
  const all = selector => [...panel.querySelectorAll(selector)];
  const reopen = document.querySelector('.reopen');
  const modes = {
    Pine: 'Signed apps run freely; Pine decides on suspicious traffic.',
    'Ask Me': 'Signed apps run freely; you decide on suspicious traffic via desktop alerts.',
    'Ask All': 'Pine decides on every unknown outbound connection.',
    Silent: 'Allows unknown connections silently and logs them.',
    Bypass: 'Firewall bypassed — all outbound traffic is allowed.'
  };
  const providers = ['9.9.9.9 · DoH', '9.9.9.9 · DoT', '1.1.1.1 · DoH'];
  const samples = ['ch-zrh-wg-001', 'de-fra-wg-002', 'nl-ams-wg-003', 'se-sto-wg-004', 'gb-lon-wg-005'];
  const profiles = samples.slice(0, 4);
  let endpoint = profiles[0], provider = 0, mode = 'Pine';
  const services = { filter: true, dns: true, vpn: true };
  const stats = all('.totals b');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false, pending = false, tick = 0, timer;

  function update() {
    panel.dataset.mode = mode;
    find('.mode-hint').textContent = modes[mode];
    find('.pine-agent').hidden = mode !== 'Pine';
    find('.pending').hidden = !pending;
    find('.panel-head small').textContent = pending ? 'v0.5.7 · 1 pending decision' : 'v0.5.7';
    const labels = { filter: 'Active', dns: providers[provider], vpn: `${endpoint} · ↓42.8M ↑6.4M` };
    for (const button of all('button.service')) {
      const key = button.dataset.service;
      button.setAttribute('aria-checked', services[key]);
      const off = key === 'vpn' ? (endpoint ? `Off · ${endpoint}` : 'Import .conf or .zip') : 'Off';
      button.querySelector('small').textContent = services[key] ? labels[key] : off;
    }
    find('.dns').setAttribute('aria-disabled', !services.dns);
    for (const button of all('.dns button')) button.disabled = !services.dns;
  }

  function renderEndpoints() {
    const count = profiles.length;
    find('.endpoints span').textContent = count === 1 ? '1 endpoint configured' : `${count} endpoints available`;
    find('#profiles').replaceChildren(...profiles.map(name => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'endpoint';
      input.value = name;
      input.checked = name === endpoint;
      label.append(input, name);
      return label;
    }));
    find('#profiles + hr').hidden = !count;
    find('#remove-profile').hidden = !count;
    find('#remove-profile').textContent = `Remove "${endpoint}"`;
    find('#remove-all').hidden = count < 2;
    find('#remove-all').textContent = `Remove All (${count})`;
    update();
  }

  function blockCount() {
    const count = all('.blocklists input:checked').reduce((sum, item) => sum + Number(item.value), 0);
    find('#blocked').textContent = count ? `${(count / 1000).toFixed(1)}k domains blocked` : 'No blocklists active';
  }

  function closeMenu(details, focus = true) {
    if (!details) return;
    details.open = false;
    if (focus) details.querySelector('summary').focus({ preventScroll: true });
  }

  const note = find('.preview-note');
  let returnFocus;
  function message(text, link) {
    returnFocus = document.activeElement;
    const p = note.querySelector('p');
    p.textContent = text;
    if (link) {
      const a = document.createElement('a');
      a.href = link;
      a.textContent = 'Pine setup guide';
      p.append(' ', a);
    }
    note.hidden = false;
    note.querySelector('button').focus({ preventScroll: true });
  }
  function dismiss() {
    note.hidden = true;
    returnFocus?.focus({ preventScroll: true });
  }

  const guide = 'https://github.com/pmndre/snatch/blob/main/PINE_AGENT_SETUP.md';
  let copyTimer;
  async function copyGuide(button) {
    try {
      await navigator.clipboard.writeText(guide);
      clearTimeout(copyTimer);
      button.classList.add('copied');
      button.querySelector('span').textContent = 'Copied';
      copyTimer = setTimeout(() => {
        button.classList.remove('copied');
        button.querySelector('span').textContent = 'Copy Pine Info';
      }, 1500);
    } catch {
      message('Copy the link to the Pine setup guide.', guide);
    }
  }

  // Keep the idle panel faithful to the app. Only Ask Me shows a pending row.
  function increment(index) { stats[index].textContent = Number(stats[index].textContent) + 1; }
  function schedule() {
    clearInterval(timer);
    if (reduced.matches || document.hidden || !visible || panel.hidden) return;
    timer = setInterval(() => {
      if (services.dns) increment(2);
      if (!services.filter || pending || mode === 'Bypass') return;
      tick++;
      increment(tick % 7 === 0 && (mode === 'Pine' || mode === 'Ask All') ? 1 : 0);
    }, 3200);
  }

  const tips = {
    Pine: ['Pine (Smart Guard)', 'Pine', 'Signed apps run without interruption. Pine decides on anything suspicious (unsigned binaries, scripts, /tmp, Downloads, or raw IPs).'],
    'Ask Me': ['Ask Me', 'Default', 'Signed apps run freely, and a desktop alert lets you decide on anything suspicious. No Pine agent required.'],
    'Ask All': ['Ask Pine (All)', 'Strict', 'Pine decides on every unknown outbound connection, even from signed apps.'],
    Silent: ['Silent Allow', 'UI only', "Doesn't block unknown apps; just logs them. Saved deny rules still block traffic."],
    Bypass: ['Bypass (Allow All)', 'Emergency', "Turns filtering off completely and lets all outbound traffic through. Can't be enabled via MCP."]
  };
  const tip = find('#mode-tip');
  function hideTip() {
    tip.hidden = true;
    find('.modes [aria-describedby]')?.removeAttribute('aria-describedby');
  }
  for (const button of all('.modes button')) {
    const name = button.textContent;
    function showTip() {
      hideTip();
      const [title, badge, detail] = tips[name];
      tip.dataset.mode = name;
      tip.querySelector('b').textContent = title;
      tip.querySelector('span').textContent = badge;
      tip.querySelector('p').textContent = detail;
      tip.querySelector('small').hidden = mode !== name;
      tip.hidden = false;
      button.setAttribute('aria-describedby', 'mode-tip');
    }
    button.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showTip(); });
    button.addEventListener('pointerleave', hideTip);
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) showTip(); });
    button.addEventListener('blur', hideTip);
  }
  panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    hideTip();
    const group = button.closest('.segments');
    const menu = button.closest('details');
    closeMenu(menu);
    if (group) {
      for (const option of group.children) option.setAttribute('aria-pressed', button === option);
      if (group.matches('.modes')) {
        mode = button.textContent;
        pending = mode === 'Ask Me' && services.filter;
      } else provider = [...group.children].indexOf(button);
    } else if (button.dataset.service) {
      const key = button.dataset.service;
      if (key === 'vpn' && !endpoint) {
        find('.endpoints details').open = true;
        find('#import-profile').focus();
        return;
      }
      services[key] = !services[key];
      if (key === 'filter') pending = services.filter && mode === 'Ask Me';
    } else if (button.closest('.request')) {
      increment(button.value === 'deny' ? 1 : 0);
      if (button.value !== 'once') increment(3);
      pending = false;
      find('.modes [aria-pressed=true]').focus({ preventScroll: true });
    } else if (button.id === 'refresh-lists') {
      find('#blocked').textContent = 'Updating blocklists…';
      setTimeout(blockCount, 900);
    } else if (button.id === 'copy-pine') {
      copyGuide(button);
    } else if (button.id === 'import-profile') {
      const sample = samples.find(name => !profiles.includes(name));
      if (sample) {
        profiles.push(sample);
        if (!endpoint) endpoint = sample;
        renderEndpoints();
      }
      message('This preview uses sample profiles. Open Snatch on your Mac to import a WireGuard configuration.');
    } else if (button.id === 'remove-profile' || button.id === 'remove-all') {
      if (button.id === 'remove-all') profiles.length = 0;
      else profiles.splice(profiles.indexOf(endpoint), 1);
      endpoint = profiles[0] || '';
      if (!endpoint) services.vpn = false;
      renderEndpoints();
    } else if (button.id === 'quit') {
      panel.hidden = true;
      reopen.hidden = false;
      reopen.focus({ preventScroll: true });
      schedule();
    } else if (button.closest('.preview-note')) {
      dismiss();
    } else if (button.id === 'config' || menu) {
      message('This demo runs in your browser. Open Snatch on your Mac to manage files, credentials and extensions.');
    }
    update();
  });
  panel.addEventListener('change', event => {
    const input = event.target;
    if (input.name === 'endpoint') {
      endpoint = input.value;
      closeMenu(input.closest('details'));
      renderEndpoints();
    } else if (input.closest('.subrow')) blockCount();
  });
  document.addEventListener('click', event => {
    for (const menu of all('details[open]')) {
      if (!menu.contains(event.target) && (endpoint || !event.target.closest('[data-service=vpn]'))) closeMenu(menu, false);
    }
  });
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    hideTip();
    if (!note.hidden) dismiss();
    else closeMenu(find('details[open]'));
  });
  panel.addEventListener('focusout', event => {
    const menu = event.target.closest('details');
    if (menu && event.relatedTarget && !menu.contains(event.relatedTarget)) closeMenu(menu, false);
  });
  reopen.addEventListener('click', () => {
    reopen.hidden = true;
    panel.hidden = false;
    find('.modes [aria-pressed=true]').focus({ preventScroll: true });
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', schedule);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(panel);
  renderEndpoints();
  panel.hidden = false;
})();
