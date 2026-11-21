(() => {
  'use strict';

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const portraitFrame = document.querySelector('.hero-portrait');
  const portrait = portraitFrame.querySelector('img');
  const pointerMotion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let frame;
  let pointerX;
  let portraitBounds;

  function positionPortrait() {
    frame = undefined;
    const bounds = portraitBounds ??= portraitFrame.getBoundingClientRect();
    const position = (pointerX - bounds.left) / bounds.width - .5;
    const shift = Math.min(6, Math.max(-6, position * 12));
    portrait.style.setProperty('--portrait-shift', `${shift.toFixed(2)}px`);
  }

  function centerPortrait() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    portraitBounds = undefined;
    portrait.style.removeProperty('--portrait-shift');
  }

  portraitFrame.addEventListener('pointermove', event => {
    if (!pointerMotion.matches || event.pointerType !== 'mouse') return;
    pointerX = event.clientX;
    if (frame === undefined) frame = requestAnimationFrame(positionPortrait);
  }, { passive: true });
  portraitFrame.addEventListener('pointerleave', centerPortrait);
  window.addEventListener('resize', centerPortrait, { passive: true });
  pointerMotion.addEventListener?.('change', centerPortrait);

  for (const surface of document.querySelectorAll('[data-work-depth]')) {
    const properties = ['--art-x', '--art-y', '--angle-x', '--angle-y'];
    let pending;
    let point;

    function updateDepth() {
      pending = undefined;
      const box = surface.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (point.x - box.left) / box.width * 2 - 1));
      const y = Math.max(-1, Math.min(1, (point.y - box.top) / box.height * 2 - 1));
      surface.style.setProperty('--art-x', `${x * Math.min(11, box.width * .019)}px`);
      surface.style.setProperty('--art-y', `${y * Math.min(6, box.height * .023)}px`);
      surface.style.setProperty('--angle-x', `${y * -3.8}deg`);
      surface.style.setProperty('--angle-y', `${x * 5.2}deg`);
    }

    function resetDepth() {
      if (pending !== undefined) cancelAnimationFrame(pending);
      pending = undefined;
      for (const property of properties) surface.style.removeProperty(property);
    }

    surface.addEventListener('pointermove', event => {
      if (!pointerMotion.matches || event.pointerType !== 'mouse' || event.target.closest('.arena-feature-preview')) return;
      point = { x: event.clientX, y: event.clientY };
      if (pending === undefined) pending = requestAnimationFrame(updateDepth);
    }, { passive: true });
    surface.addEventListener('pointerleave', resetDepth);
    surface.addEventListener('pointercancel', resetDepth);
    pointerMotion.addEventListener?.('change', resetDepth);
  }

  if (reducedMotion.matches || !('IntersectionObserver' in window)) return;

  const reveals = document.querySelectorAll('[data-reveal], [data-reveal-media]');
  const observer = new IntersectionObserver(entries => {
    const alreadyInView = innerHeight * .72;
    for (const entry of entries) {
      if (entry.isIntersecting) reveal(entry.target, entry.boundingClientRect.top < alreadyInView);
    }
  }, { rootMargin: '0px 0px 72px' });

  function reveal(element, immediate = false) {
    if (immediate) element.classList.remove('reveal-managed');
    element.classList.remove('reveal-pending');
    observer.unobserve(element);
  }

  function fragmentTarget() {
    const id = location.hash.slice(1);
    try { return document.getElementById(decodeURIComponent(id)); }
    catch { return document.getElementById(id); }
  }

  const initialTarget = fragmentTarget();
  const fragmentEdge = initialTarget ? initialTarget.getBoundingClientRect().top + innerHeight * .6 : 0;
  // Measure every reveal before setting classes that change its position.
  const pending = Array.from(reveals).filter(element => {
    const top = element.getBoundingClientRect().top;
    if (top < innerHeight + 72) return false;
    return !initialTarget || !(element.contains(initialTarget) ||
      (initialTarget.contains(element) && top < fragmentEdge));
  });
  for (const element of pending) {
    element.classList.add('reveal-managed', 'reveal-pending');
    observer.observe(element);
  }

  document.addEventListener('focusin', event => {
    let container = event.target.closest('.reveal-pending');
    while (container) {
      reveal(container, true);
      container = container.parentElement?.closest('.reveal-pending');
    }
  });
  reducedMotion.addEventListener?.('change', () => {
    if (!reducedMotion.matches) return;
    for (const element of document.querySelectorAll('.reveal-pending')) reveal(element, true);
  });
})();
