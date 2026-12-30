(() => {
  const get = selector => document.querySelector(selector);
  const button = get('.sound');
  const watcher = get('.watcher');
  const gate = get('.gate');
  const input = get('#puzzle input');
  const welcome = get('.welcome');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const eyes = [...document.querySelectorAll('.eye')];
  const shade = get('.shade');
  const randomTime = (min, max) => min + Math.random() * (max - min);
  const sample = list => list[Math.floor(Math.random() * list.length)];
  const lines = [
    'The eye is open.', 'How far will you follow the mark?', 'You missed a word in the archive.',
    'The void looks back.', 'There are two fragments.', 'A little light gives the words away.'
  ];
  const quietLines = ['I can hear you thinking.', 'Even the eye holds its breath.', 'Quiet enough to hear it now?'];
  let enabled = true;
  try { enabled = localStorage.getItem('silt-sound') !== 'off'; } catch {}
  const sounds = {
    pulse: new Audio('heart-beat.mp3'),
    laugh: new Audio('dragon-studio-creepy-laugh-2-401714.mp3'),
    unlock: new Audio('audioatlant-evil-jingle-christmas-horror-trailer-short-2-635739.mp3')
  };
  sounds.pulse.loop = true;
  sounds.pulse.volume = .6;
  sounds.laugh.volume = .4;
  sounds.unlock.volume = .65;
  const visible = () => watcher.classList.contains('active');
  function play(clip) {
    if (!enabled || document.hidden) return;
    clip.currentTime = 0;
    clip.play().catch(() => {}); // Audio can require an explicit user gesture.
  }
  const silence = () => Object.values(sounds).forEach(clip => clip.pause());
  function reflectSound() {
    button.setAttribute('aria-pressed', String(enabled));
    button.title = enabled ? 'Mute ambient sound' : 'Enable ambient sound';
  }
  reflectSound();
  button.addEventListener('click', () => {
    enabled = !enabled;
    reflectSound();
    if (!enabled) silence();
    else if (visible()) play(sounds.pulse);
    else if (welcome.hidden) appear(false);
    try { localStorage.setItem('silt-sound', enabled ? 'on' : 'off'); } catch {}
  });
  function resume(event) {
    if (visible() && sounds.pulse.paused && !button.contains(event.target)) play(sounds.pulse);
  }
  window.addEventListener('pointerdown', resume);
  window.addEventListener('keydown', resume);

  let next, dismiss, light, idleTimer;
  function blink(eye) {
    if (motion.matches || document.hidden) return;
    eye.classList.add('blink');
    setTimeout(() => eye.classList.remove('blink'), 320);
  }
  function gateBlink() {
    blink(get('.gate .eye'));
    setTimeout(gateBlink, randomTime(3200, 7000));
  }
  setTimeout(gateBlink, 1600);

  function schedule(delay) {
    clearTimeout(next);
    if (welcome.hidden && !document.hidden) next = setTimeout(() => appear(false), delay);
  }
  function disappear(delay = randomTime(9000, 24000)) {
    clearTimeout(dismiss);
    clearTimeout(light);
    watcher.classList.remove('active');
    shade.classList.remove('active');
    sounds.pulse.pause();
    schedule(delay);
  }
  function appear(idle) {
    if (document.hidden || !welcome.hidden) return;
    if (input === document.activeElement) {
      schedule(6000);
      return;
    }
    clearTimeout(next);
    clearTimeout(dismiss);
    clearTimeout(light);
    get('.message').textContent = sample(idle ? quietLines : lines);
    // Keep the message clear of the sticky navigation and the answer field.
    const maxX = Math.max(20, innerWidth - watcher.offsetWidth - 20);
    const maxY = Math.max(86, innerHeight - watcher.offsetHeight - 60);
    const field = get('#puzzle').getBoundingClientRect();
    let y = randomTime(86, maxY);
    if (y < field.bottom && y + watcher.offsetHeight > field.top) {
      y = field.top > 110 + watcher.offsetHeight ? field.top - watcher.offsetHeight - 16 : maxY;
    }
    watcher.style.left = randomTime(20, maxX) + 'px';
    watcher.style.top = y + 'px';
    watcher.classList.add('active');
    shade.classList.add('active');
    play(sounds.pulse);
    if (idle || Math.random() < .5) play(sounds.laugh);
    light = setTimeout(() => shade.classList.remove('active'), 1500);
    setTimeout(() => blink(get('.watcher .eye')), 900);
    dismiss = setTimeout(() => disappear(), 4200);
  }
  function noteActivity() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (!visible() && welcome.hidden) appear(true);
    }, 6800);
  }
  ['pointerdown','pointermove','scroll','keydown'].forEach(type =>
    window.addEventListener(type, noteActivity, {passive: true}));
  let pointer, frame;
  window.addEventListener('pointermove', event => {
    if (motion.matches) return;
    pointer = event;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      for (const eye of eyes) {
        const floating = watcher.contains(eye);
        if (floating && !visible()) continue;
        const box = eye.getBoundingClientRect();
        const dx = pointer.clientX - box.left - box.width / 2;
        const dy = pointer.clientY - box.top - box.height / 2;
        const distance = Math.hypot(dx, dy);
        if (floating && distance < 95) disappear(randomTime(2600, 6000));
        const factor = (floating ? 4.5 : 7) / Math.max(distance, 380);
        eye.querySelector('img').style.translate = dx * factor + 'px ' + dy * factor + 'px';
      }
    });
  }, {passive: true});
  input.addEventListener('focus', () => { if (visible()) disappear(); });
  window.addEventListener('resize', () => { if (visible()) disappear(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { silence(); disappear(); }
    else schedule(4200);
  });
  window.addEventListener('pagehide', silence);
  schedule(4200);

  // This is a local word puzzle. It never sends or stores the answer.
  const submit = get('#puzzle button');
  const feedback = get('#feedback');
  get('#puzzle').addEventListener('submit', event => {
    event.preventDefault();
    const answer = input.value.toLowerCase().replace(/[^a-z]/g, '');
    input.value = '';
    if (answer !== 'crimsoneclipse') {
      input.setAttribute('aria-invalid','true');
      feedback.textContent = 'Incorrect. The clues remain unseen.';
      gate.classList.remove('reject');
      void gate.offsetWidth;
      gate.classList.add('reject');
      input.focus({preventScroll:true});
      return;
    }
    input.removeAttribute('aria-invalid');
    gate.classList.remove('reject');
    gate.classList.add('unlocked');
    input.disabled = submit.disabled = true;
    submit.textContent = 'Unlocked';
    feedback.textContent = 'The gate opens. You may enter.';
    welcome.hidden = false;
    disappear();
    silence();
    play(sounds.unlock);
    welcome.querySelector('a').focus({preventScroll:true});
    welcome.scrollIntoView({block:'nearest'});
  });
  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    feedback.textContent = '';
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    input.value = '';
    input.disabled = submit.disabled = false;
    input.removeAttribute('aria-invalid');
    gate.classList.remove('unlocked','reject');
    submit.textContent = 'Unlock';
    feedback.textContent = '';
    welcome.hidden = true;
    disappear(4200);
  });
})();
