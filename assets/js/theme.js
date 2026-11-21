(() => {
  'use strict';

  const root = document.documentElement;
  const key = 'jethroy-theme';
  const colors = { light: '#f7f6f4', dark: '#171719' };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 1240;
  const circle = Math.PI * 2;
  const clamp = value => Math.min(1, Math.max(0, value));
  const smooth = value => value * value * (3 - 2 * value);
  let mode = root.dataset.theme;
  let toggle;
  let wanted;
  let active;

  try {
    const preference = localStorage.getItem(key);
    if (preference === 'light' || preference === 'dark') mode = preference;
  } catch {
    // Theme switching still works when storage is unavailable.
  }
  wanted = mode;

  function paint(next) {
    mode = next;
    root.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]').content = colors[next];
    if (toggle) {
      toggle.setAttribute('aria-checked', String(next === 'dark'));
      toggle.title = next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    }
  }

  function createPortal(next) {
    const width = innerWidth;
    const height = innerHeight;
    const x = Math.round(width * (width > 760 ? .56 : .5));
    const y = Math.round(height * .48);
    const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 20;
    const opening = Math.min(106, reach * .23);
    const density = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(3_300_000 / (width * height)));
    const unit = width > 620 ? 1 : .76;
    const direction = next === 'dark' ? -1 : 1;
    const amber = next === 'dark' ? '255,143,67' : '255,169,85';
    const ember = next === 'dark' ? '233,65,19' : '222,86,24';
    const white = '255,240,201';
    const canvas = document.createElement('canvas');
    canvas.className = 'theme-portal';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.ceil(width * density);
    canvas.height = Math.ceil(height * density);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.lineCap = 'round';

    // A fixed seed gives the sparks a coherent orbit without a frame-by-frame jump.
    let seed = next === 'dark' ? 46937 : 77041;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const sparks = Array.from({ length: width > 620 ? 220 : 118 }, () => ({
      angle: random() * circle,
      phase: random(),
      life: 145 + random() * 240,
      speed: 18 + random() * 92,
      length: 4 + random() * 15,
      heat: random(),
      direction: random() > .22 ? 1 : -1,
    }));
    let frame;
    let resolveAnimation;

    function radiusAt(t) {
      if (t < .25) return 7 + (opening - 7) * (1 - (1 - t / .25) ** 3);
      return opening + (reach - opening) * smooth(clamp((t - .25) / .62));
    }

    function color(rgb, opacity) {
      return `rgba(${rgb},${opacity})`;
    }

    function ring(radius, weight, tint) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, circle);
      ctx.lineWidth = weight * unit;
      ctx.strokeStyle = tint;
      ctx.stroke();
    }

    function drawStrand(radius, angle, length, intensity, index) {
      const startX = x + Math.cos(angle) * radius;
      const startY = y + Math.sin(angle) * radius;
      const endX = x + Math.cos(angle + length) * radius;
      const endY = y + Math.sin(angle + length) * radius;
      const gradient = ctx.createLinearGradient(startX, startY, endX, endY);
      gradient.addColorStop(0, color(ember, 0));
      gradient.addColorStop(.43, color(amber, intensity * .7));
      gradient.addColorStop(.78, color(white, intensity));
      gradient.addColorStop(1, color(amber, 0));
      ctx.beginPath();
      const steps = Math.max(15, Math.min(52, Math.ceil(radius / 11)));
      for (let i = 0; i <= steps; i++) {
        const theta = angle + length * i / steps;
        const offset = (Math.sin(theta * 29 + index * 2.2) * 1.5 +
          Math.sin(theta * 67 - index) * .85) * unit;
        const px = x + Math.cos(theta) * (radius + offset);
        const py = y + Math.sin(theta) * (radius + offset);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = gradient;
      ctx.lineWidth = (index % 2 ? 1.3 : 2.1) * unit;
      ctx.stroke();
    }

    function drawHotspot(radius, angle, intensity) {
      const px = x + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius;
      const spread = 20 * unit;
      const glow = ctx.createRadialGradient(px, py, 0, px, py, spread);
      glow.addColorStop(0, color(white, intensity * .58));
      glow.addColorStop(.24, color(amber, intensity * .35));
      glow.addColorStop(1, color(ember, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(px - spread, py - spread, spread * 2, spread * 2);
    }

    function draw(t, radius) {
      ctx.clearRect(0, 0, width, height);
      const intensity = smooth(clamp(t / .12)) * (1 - smooth(clamp((t - .77) / .23)));
      if (!intensity) return;
      const spread = 26 * unit;
      const halo = ctx.createRadialGradient(x, y, Math.max(0, radius - spread), x, y, radius + spread);
      halo.addColorStop(0, color(ember, 0));
      halo.addColorStop(.31, color(ember, intensity * .12));
      halo.addColorStop(.5, color(amber, intensity * .34));
      halo.addColorStop(.68, color(amber, intensity * .13));
      halo.addColorStop(1, color(ember, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      ring(radius, 5.2, color('115,48,25', intensity * .61));
      ring(radius, 2.7, color(amber, intensity * .9));
      ring(radius, .92, color(white, intensity * .91));
      const spin = direction * (t * 4.1 + Math.sin(t * 3) * .22);
      for (let i = 0; i < 7; i++) {
        const offset = (i % 4 - 1.1) * 3.3 * unit;
        const length = (i % 2 ? 1.12 : .68) * direction;
        drawStrand(radius + offset, spin + i * .91, length, intensity, i);
      }
      drawHotspot(radius, spin + .98 * direction, intensity);
      drawHotspot(radius, spin + 3.34 * direction, intensity * .78);
      drawHotspot(radius, spin + 5.12 * direction, intensity * .62);

      for (const spark of sparks) {
        const age = (t * duration / spark.life + spark.phase) % 1;
        if (age * spark.life > t * duration) continue;
        const earlier = radiusAt(Math.max(0, t - age * spark.life / duration));
        const distance = Math.max(2, radius + (earlier - radius) * .21 +
          spark.speed * age * spark.direction * unit);
        const angle = spark.angle + spin + direction * age * .27;
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        if (px < -35 || py < -35 || px > width + 35 || py > height + 35) continue;
        const tail = angle - direction * spark.length * unit / Math.max(distance, 22);
        const tailRadius = distance - spark.direction * (2 + spark.speed * .06) * unit;
        const alpha = intensity * (1 - age) ** 1.4 * (.38 + spark.heat * .62);
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(tail) * tailRadius, y + Math.sin(tail) * tailRadius);
        ctx.lineTo(px, py);
        ctx.lineWidth = (spark.heat > .84 ? 1.8 : .83) * unit;
        ctx.strokeStyle = color(spark.heat > .72 ? white : spark.heat > .31 ? amber : ember, alpha);
        ctx.stroke();
      }
    }

    function stop() {
      cancelAnimationFrame(frame);
      resolveAnimation?.();
    }

    function play(onRadius) {
      return new Promise(resolve => {
        resolveAnimation = resolve;
        const start = performance.now();
        function tick(now) {
          const t = clamp((now - start) / duration);
          const radius = radiusAt(t);
          onRadius?.(radius);
          draw(t, radius);
          if (t < 1) frame = requestAnimationFrame(tick);
          else resolve();
        }
        frame = requestAnimationFrame(tick);
      });
    }

    return { canvas, x, y, play, stop };
  }

  function interrupt() {
    if (!active) return;
    active.interrupted = true;
    active.portal?.stop();
    active.view?.skipTransition();
    document.dispatchEvent(new Event('portfolio:theme-cancel'));
  }

  function announceTransition(next, length = 0) {
    document.dispatchEvent(new CustomEvent('portfolio:theme-transition', {
      detail: { mode: next, duration: length },
    }));
  }

  async function switchTheme() {
    if (active || wanted === mode) return;
    const next = wanted;
    if (reducedMotion.matches || document.hidden) {
      paint(next);
      announceTransition(next);
      return;
    }

    const run = { portal: null, view: null, interrupted: false };
    active = run;
    try {
      const portal = createPortal(next);
      run.portal = portal;
      if (!portal) {
        paint(next);
        announceTransition(next);
        return;
      }
      const playPortal = onRadius => {
        announceTransition(next, duration);
        return portal.play(onRadius);
      };
      document.body.append(portal.canvas);
      if (typeof document.startViewTransition === 'function') {
        root.style.setProperty('--portal-x', `${portal.x}px`);
        root.style.setProperty('--portal-y', `${portal.y}px`);
        root.style.setProperty('--portal-radius', '0px');
        root.style.setProperty('--portal-duration', `${duration + 100}ms`);
        root.classList.add('theme-portal-native');
        run.view = document.startViewTransition(() => paint(next));
        const finished = run.view.finished.catch(() => {});
        run.view.updateCallbackDone.catch(() => {});
        await run.view.ready;
        if (!run.interrupted) {
          await Promise.race([
            playPortal(radius => root.style.setProperty('--portal-radius', `${radius.toFixed(2)}px`)),
            finished,
          ]);
        }
        run.view.skipTransition();
        await finished;
      } else {
        root.classList.add('theme-portal-fallback');
        paint(next);
        await playPortal();
      }
    } catch {
      run.view?.skipTransition();
      paint(next);
    } finally {
      run.portal?.stop();
      run.portal?.canvas.remove();
      root.classList.remove('theme-portal-native', 'theme-portal-fallback');
      for (const name of ['x', 'y', 'radius', 'duration']) root.style.removeProperty(`--portal-${name}`);
      active = null;
      switchTheme();
    }
  }

  paint(mode);
  document.addEventListener('DOMContentLoaded', () => {
    toggle = document.getElementById('theme');
    paint(mode);
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      wanted = wanted === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(key, wanted); } catch { /* Session only. */ }
      switchTheme();
    });
  });
  window.addEventListener('resize', interrupt, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) interrupt(); });
  reducedMotion.addEventListener?.('change', ({ matches }) => { if (matches) interrupt(); });
})();
