(() => {
  'use strict';

  const bench = document.querySelector('[data-workbench]');
  if (!bench?.querySelector('.gallery-enhanced')) return;

  const feature = bench.querySelector('.arena-feature');
  const library = bench.querySelector('.work-library');
  const artwork = feature.querySelector('.work-artwork');
  const poster = artwork.querySelector('img');
  const outgoing = artwork.cloneNode(true);
  const outgoingImage = outgoing.querySelector('img');
  outgoing.classList.add('work-artwork--outgoing');
  outgoing.setAttribute('aria-hidden', 'true');
  outgoing.hidden = true;
  outgoingImage.classList.remove('arena-feature-poster');
  outgoingImage.alt = '';
  outgoingImage.removeAttribute('src');
  artwork.before(outgoing);
  const title = feature.querySelector('#arena-feature-title');
  const category = feature.querySelector('.work-current-category');
  const type = feature.querySelector('.work-project-type');
  const view = feature.querySelector('.work-render-caption');
  const orbitActions = feature.querySelector('.arena-feature-actions');
  const orbit = orbitActions.querySelector('[data-work-toggle]');
  const status = feature.querySelector('.work-preview-status');
  const launcher = feature.querySelector('[data-gallery-launcher]');
  const arena = library.querySelector('[data-work-arena]');
  const entries = new Map([[arena, {
    title: title.textContent,
    category: category.textContent,
    type: type.textContent,
    caption: view.textContent,
    src: poster.src,
    alt: poster.alt,
  }]]);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = arena;
  let selection = 0;
  let arrival;
  let departure;

  for (const link of library.querySelectorAll('.work-project[data-gallery-image]')) {
    const image = link.querySelector('img');
    const project = link.closest('[data-gallery]');
    entries.set(link, {
      title: link.querySelector('.work-project-name').textContent,
      category: link.closest('.work-category').querySelector('.work-category-label').textContent,
      type: project.dataset.projectType,
      count: project.querySelectorAll('[data-gallery-image]').length,
      caption: link.dataset.caption,
      src: image.src,
      alt: image.alt,
      art: image.parentElement.dataset.art,
      gallery: project.id,
    });
  }

  function clearMotion() {
    arrival?.cancel();
    departure?.cancel();
    outgoing.hidden = true;
    outgoingImage.removeAttribute('src');
  }

  function setArtStyle(layer, style) {
    if (style) layer.dataset.art = style;
    else delete layer.dataset.art;
  }

  function animateChange(entry, direction) {
    clearMotion();
    const animate = !reducedMotion.matches && artwork.animate && poster.naturalWidth;
    if (animate) {
      setArtStyle(outgoing, artwork.dataset.art);
      outgoingImage.src = poster.currentSrc || poster.src;
      outgoing.hidden = false;
      departure = outgoing.animate([
        { opacity: 1, transform: 'perspective(680px)' },
        { opacity: 0, transform: `perspective(680px) translate3d(${direction * -49}px, 9px, -74px) rotateY(${direction * -16}deg)` },
      ], { duration: 500, easing: 'cubic-bezier(.24,.65,.31,1)' });
      departure.onfinish = () => {
        outgoing.hidden = true;
        outgoingImage.removeAttribute('src');
      };
    }
    setArtStyle(artwork, entry.art);
    poster.alt = entry.alt;
    poster.src = entry.src;
    if (animate) {
      arrival = artwork.animate([
        { opacity: 0, transform: `perspective(680px) translate3d(${direction * 42}px, 12px, -65px) rotateX(7deg) rotateY(${direction * 17}deg)` },
        { opacity: 1, transform: 'none' },
      ], { duration: 550, easing: 'cubic-bezier(.19,.71,.28,1)' });
    }
  }

  async function activate(link) {
    if (selected === link) return;
    const entry = entries.get(link);
    const showArena = link === arena;
    const follows = selected.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING;
    const direction = follows ? 1 : -1;
    selected.setAttribute('aria-pressed', 'false');
    selected = link;
    selected.setAttribute('aria-pressed', 'true');

    const current = ++selection;
    const next = new Image();
    next.src = entry.src;
    await next.decode?.().catch(() => {});
    if (current !== selection) return;

    if (!showArena && orbit.getAttribute('aria-pressed') === 'true') orbit.click();
    title.textContent = entry.title;
    category.textContent = entry.category;
    type.textContent = entry.type;
    type.hidden = showArena;
    view.textContent = entry.caption;
    orbitActions.hidden = !showArena;
    status.hidden = !showArena;
    launcher.hidden = showArena;
    if (!showArena) {
      launcher.href = link.href;
      launcher.dataset.galleryLauncher = entry.gallery;
      launcher.textContent = entry.count === 1 ? 'View render' : `View ${entry.count} renders`;
      if (link.hasAttribute('download')) launcher.download = link.download;
      else launcher.removeAttribute('download');
    }

    animateChange(entry, direction);
  }

  reducedMotion.addEventListener?.('change', ({ matches }) => { if (matches) clearMotion(); });
  for (const jump of bench.parentElement.querySelectorAll('.work-jumps a')) {
    jump.addEventListener('click', event => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      const group = document.getElementById(jump.hash.slice(1));
      group.scrollIntoView({ block: 'nearest', inline: 'start', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      if (event.detail === 0) group.querySelector('.work-project').focus({ preventScroll: true });
    });
  }

  for (const [link, entry] of entries) {
    link.setAttribute('role', 'button');
    link.setAttribute('aria-controls', feature.id);
    link.setAttribute('aria-pressed', String(link === selected));
    link.removeAttribute('aria-haspopup');
    link.setAttribute('aria-label', `Preview ${entry.title}`);
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      activate(link);
    }, { capture: true });
    link.addEventListener('keydown', event => {
      if (event.key !== ' ') return;
      event.preventDefault();
      activate(link);
    });
  }
})();
