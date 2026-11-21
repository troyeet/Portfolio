(() => {
  'use strict';

  const Audio = window.AudioContext || window.webkitAudioContext;
  const toggle = document.getElementById('sound');
  if (!Audio || !toggle) return;

  const key = 'jethroy-sound';
  const controls = 'a[href], button, summary';
  const voices = new Map();
  let enabled = false;
  let context;
  let output;
  let noise;
  let readiness;
  let revision = 0;
  let lastHover = -Infinity;
  let lastScroll = -Infinity;
  let lastPress = -Infinity;
  let themeRevision = 0;

  try { enabled = localStorage.getItem(key) === 'on'; } catch { /* Session only. */ }

  function paint() {
    toggle.setAttribute('aria-checked', String(enabled));
    toggle.title = enabled ? 'Turn sound off' : 'Turn sound on';
  }

  function unlock() {
    try {
      if (!context) {
        context = new Audio();
        output = context.createGain();
        output.gain.value = .68;
        output.connect(context.destination);
      }
      if (context.state !== 'running') readiness = context.resume().catch(() => {});
    } catch { /* The rest of the site still works if the audio device is unavailable. */ }
  }

  function whenReady(play) {
    const requested = revision;
    const run = () => {
      if (enabled && requested === revision && context?.state === 'running' && !document.hidden) play();
    };
    if (context?.state === 'running') run();
    else readiness?.then(run);
  }

  function stopVoices(group) {
    for (const [source, name] of voices) {
      if (group && group !== name) continue;
      source.stop();
      voices.delete(source);
    }
  }

  function playVoice(source, { at, length, peak, attack, group, filter }) {
    const envelope = context.createGain();
    const end = at + length;
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.linearRampToValueAtTime(peak, at + attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, end);
    if (filter) {
      source.connect(filter);
      filter.connect(envelope);
    } else {
      source.connect(envelope);
    }
    envelope.connect(output);
    voices.set(source, group);
    source.onended = () => {
      voices.delete(source);
      source.disconnect();
      filter?.disconnect();
      envelope.disconnect();
    };
    source.start(at);
    source.stop(end);
  }

  function tone(from, to, { length, peak, offset = 0, attack = .008, shape = 'sine', group }) {
    const source = context.createOscillator();
    const at = context.currentTime + offset;
    source.type = shape;
    source.frequency.setValueAtTime(from, at);
    source.frequency.exponentialRampToValueAtTime(to, at + length);
    playVoice(source, { at, length, peak, attack, group });
  }

  const cues = {
    hover: () => tone(720, 590, { length: .042, peak: .03 }),
    press: () => tone(420, 285, { length: .092, peak: .063, shape: 'triangle' }),
    selection: () => {
      tone(392, 360, { length: .084, peak: .052 });
      tone(590, 530, { length: .095, peak: .038, offset: .035 });
    },
  };

  function playTheme(mode, milliseconds) {
    const light = mode === 'light';
    const group = 'theme';
    if (!milliseconds) {
      tone(light ? 340 : 470, light ? 570 : 250, { length: .175, peak: .052, group });
      return;
    }

    const length = milliseconds / 1000;
    if (!noise) {
      noise = context.createBuffer(1, Math.ceil(context.sampleRate * length), context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const at = context.currentTime;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = noise;
    filter.type = 'bandpass';
    filter.Q.value = .75;
    filter.frequency.setValueAtTime(light ? 330 : 740, at);
    filter.frequency.exponentialRampToValueAtTime(light ? 1560 : 1080, at + length * .41);
    filter.frequency.exponentialRampToValueAtTime(240, at + length);
    playVoice(source, { at, length, peak: .13, attack: length * .28, group, filter });
    tone(light ? 175 : 240, light ? 315 : 125, { length, peak: .04, attack: length * .19, shape: 'triangle', group });
  }

  function activeControl(event) {
    const control = event.target.closest?.(controls);
    return control && !control.closest('[hidden], [aria-disabled="true"]') && !control.matches(':disabled') ? control : null;
  }

  toggle.addEventListener('click', () => {
    enabled = !enabled;
    revision++;
    paint();
    try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch { /* Session only. */ }
    if (enabled) {
      unlock();
      whenReady(cues.selection);
    } else {
      stopVoices();
    }
  });
  paint();
  toggle.hidden = false;

  window.addEventListener('scroll', () => { if (enabled) lastScroll = performance.now(); }, { passive: true });
  document.addEventListener('pointerover', event => {
    if (!enabled || context?.state !== 'running' || event.pointerType !== 'mouse' || document.hidden) return;
    const control = activeControl(event);
    if (!control || control === toggle || (event.relatedTarget instanceof Node && control.contains(event.relatedTarget))) return;
    const now = performance.now();
    if (now - lastHover < 115 || now - lastScroll < 120) return;
    lastHover = now;
    cues.hover();
  }, { passive: true });

  document.addEventListener('click', event => {
    if (!enabled || !event.isTrusted) return;
    const control = activeControl(event);
    if (control === toggle) return;
    unlock();
    if (!control || control.id === 'theme' || control.closest('.gallery-pagination, .gallery-strip')) return;
    const now = performance.now();
    if (now - lastPress < 55) return;
    lastPress = now;
    const select = control.closest('[data-sound="selection"]') || control.hash;
    whenReady(select ? cues.selection : cues.press);
  }, { capture: true });

  document.addEventListener('portfolio:render-change', () => whenReady(cues.selection));
  document.addEventListener('portfolio:theme-transition', ({ detail }) => {
    const requested = ++themeRevision;
    stopVoices('theme');
    whenReady(() => {
      if (requested === themeRevision) playTheme(detail.mode, detail.duration);
    });
  });
  document.addEventListener('portfolio:theme-cancel', () => {
    themeRevision++;
    stopVoices('theme');
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    revision++;
    stopVoices();
  });
})();
