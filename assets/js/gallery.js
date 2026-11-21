(() => {
  'use strict';

  const dialog = document.getElementById('work-gallery');
  if (typeof dialog?.showModal !== 'function') return;

  const closeButton = dialog.querySelector('[data-gallery-close]');
  const previousButton = dialog.querySelector('[data-gallery-prev]');
  const nextButton = dialog.querySelector('[data-gallery-next]');
  const zoomButton = dialog.querySelector('[data-gallery-zoom]');
  const preview = dialog.querySelector('[data-gallery-preview]');
  const loading = dialog.querySelector('.gallery-loading');
  const projectTitle = dialog.querySelector('[data-gallery-project]');
  const title = dialog.querySelector('[data-gallery-title]');
  const position = dialog.querySelector('[data-gallery-position]');
  const original = dialog.querySelector('[data-gallery-original]');
  const plane = dialog.querySelector('.gallery-plane');
  const frame = dialog.querySelector('.gallery-frame');
  const indexPanel = dialog.querySelector('.gallery-index');
  const strip = dialog.querySelector('.gallery-strip');
  const announcement = dialog.querySelector('[data-gallery-announcement]');
  const panHelp = dialog.querySelector('.gallery-pan-help');
  const originalLabel = original.textContent;

  const outgoing = document.createElement('img');
  outgoing.alt = '';
  outgoing.className = 'gallery-outgoing';
  outgoing.hidden = true;
  outgoing.setAttribute('aria-hidden', 'true');
  preview.before(outgoing);

  let images = [];
  let index = 0;
  let trigger;
  let pending;
  let entrance;
  let departure;
  let exit;
  let loadingTimer;
  let swipe;
  let drag;
  let zoomed = false;
  let panX = 0;
  let panY = 0;
  let limitX = 0;
  let limitY = 0;
  let pressedBackdrop = false;
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

  function imageCaption(link) {
    const alt = link.dataset.alt || link.querySelector('img')?.alt;
    return { alt, caption: link.dataset.caption || alt || link.textContent.trim() };
  }

  function buildStrip() {
    indexPanel.hidden = images.length < 2;
    strip.replaceChildren();
    if (indexPanel.hidden) return;

    images.forEach((link, imageIndex) => {
      const { caption } = imageCaption(link);
      const button = document.createElement('button');
      const thumbnail = document.createElement('span');
      const name = document.createElement('span');
      button.type = 'button';
      button.className = 'gallery-thumb';
      button.title = caption;
      button.setAttribute('aria-label', `Show ${caption}, image ${imageIndex + 1} of ${images.length}`);
      thumbnail.className = 'gallery-thumb-art';
      thumbnail.style.backgroundImage = `url(${JSON.stringify(link.href)})`;
      name.className = 'gallery-thumb-name';
      name.textContent = caption;
      button.append(thumbnail, name);
      button.addEventListener('click', () => {
        if (imageIndex !== index) showImage(imageIndex, Math.sign(imageIndex - index));
      });
      strip.append(button);
    });
  }

  function selectThumbnail() {
    if (indexPanel.hidden) return;
    const focused = strip.contains(document.activeElement);
    [...strip.children].forEach((button, imageIndex) => {
      const selected = imageIndex === index;
      button.tabIndex = selected ? 0 : -1;
      if (selected) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });

    const thumbnail = strip.children[index];
    const item = thumbnail.getBoundingClientRect();
    const rail = strip.getBoundingClientRect();
    strip.scrollBy({
      left: item.left - rail.left - (strip.clientWidth - item.width) / 2,
      top: item.top - rail.top - (strip.clientHeight - item.height) / 2,
      behavior: 'instant',
    });
    if (focused) thumbnail.focus({ preventScroll: true });
  }

  function clearMotion() {
    entrance?.cancel();
    departure?.cancel();
    outgoing.hidden = true;
    outgoing.removeAttribute('src');
  }

  function applyPan(x, y) {
    panX = Math.max(-limitX, Math.min(limitX, x));
    panY = Math.max(-limitY, Math.min(limitY, y));
    plane.style.setProperty('--gallery-pan-x', `${panX}px`);
    plane.style.setProperty('--gallery-pan-y', `${panY}px`);
  }

  function constrainPan() {
    if (!zoomed || !dialog.open) return;
    const fit = Math.min(plane.clientWidth / preview.naturalWidth, plane.clientHeight / preview.naturalHeight);
    limitX = Math.max(0, fit * preview.naturalWidth - frame.clientWidth / 2);
    limitY = Math.max(0, fit * preview.naturalHeight - frame.clientHeight / 2);
    applyPan(panX, panY);
  }

  function endPan() {
    const pointer = drag?.id;
    drag = undefined;
    if (pointer !== undefined && frame.hasPointerCapture(pointer)) frame.releasePointerCapture(pointer);
    frame.classList.remove('is-panning');
  }

  function setZoom(enabled) {
    endPan();
    zoomed = enabled;
    panX = panY = 0;
    frame.classList.toggle('is-zoomed', enabled);
    frame.tabIndex = enabled ? 0 : -1;
    panHelp.hidden = !enabled;
    zoomButton.setAttribute('aria-pressed', String(enabled));
    plane.style.removeProperty('--gallery-pan-x');
    plane.style.removeProperty('--gallery-pan-y');
    plane.style.setProperty('--gallery-scale', enabled ? '2' : '1');
    if (enabled) constrainPan();
    if (!enabled && document.activeElement === frame) {
      (zoomButton.disabled ? closeButton : zoomButton).focus({ preventScroll: true });
    }
  }

  function showRender(image, alt, direction) {
    const previousSource = preview.hidden ? '' : preview.currentSrc || preview.src;
    clearMotion();

    preview.src = image.src;
    preview.alt = alt;
    preview.hidden = false;
    if (previousSource === image.src || motionPreference.matches || typeof preview.animate !== 'function') return;

    if (!previousSource || !direction) {
      entrance = preview.animate([
        { opacity: .58, transform: 'translateY(8px) scale(.985)' },
        { opacity: 1, transform: 'none' },
      ], { duration: 360, easing: 'cubic-bezier(.22, .7, .24, 1)' });
      return;
    }

    outgoing.src = previousSource;
    outgoing.hidden = false;
    const timing = { duration: 490, easing: 'cubic-bezier(.22, .72, .24, 1)' };
    departure = outgoing.animate([
      { opacity: 1, transform: 'perspective(1000px)' },
      { opacity: .52, offset: .38 },
      { opacity: 0, transform: `perspective(1000px) translateX(${direction * -54}px) translateZ(-70px) rotateY(${direction * -13}deg)` },
    ], timing);
    departure.onfinish = () => {
      outgoing.hidden = true;
      outgoing.removeAttribute('src');
    };
    entrance = preview.animate([
      { opacity: 0, transform: `perspective(1000px) translateX(${direction * 52}px) translateZ(-62px) rotateY(${direction * 13}deg)` },
      { opacity: 1, transform: 'none' },
    ], timing);
  }

  function clearLoading() {
    clearTimeout(loadingTimer);
    if (loading) loading.hidden = true;
  }

  function showImage(nextIndex, direction = 0) {
    index = (nextIndex + images.length) % images.length;
    const link = images[index];
    const { alt, caption } = imageCaption(link);
    const count = `${index + 1} of ${images.length}`;
    const singleImage = images.length === 1;
    zoomButton.disabled = true;
    position.hidden = singleImage;
    previousButton.parentElement.hidden = singleImage;
    dialog.dataset.galleryState = 'loading';
    clearLoading();
    if (loading) loadingTimer = setTimeout(() => { loading.hidden = false; }, 160);
    function updateCaption(announce = true) {
      title.textContent = caption;
      position.textContent = count;
      if (announce) announcement.textContent = singleImage ? caption : `${caption}. Image ${count}.`;
      original.href = link.href;
      // Browsers restrict top-level data URLs in the standalone offline build.
      const offline = link.protocol === 'data:';
      if (offline) original.setAttribute('download', link.download);
      else original.removeAttribute('download');
      original.textContent = offline ? 'Download image' : originalLabel;
      selectThumbnail();
    }

    if (preview.hidden) updateCaption(false);

    const image = new Image();
    pending = image;
    image.onload = async () => {
      await image.decode?.().catch(() => {});
      if (pending !== image || !dialog.open) return;
      clearLoading();
      updateCaption();
      zoomButton.disabled = false;
      if (zoomed) setZoom(false);
      showRender(image, alt || caption, direction);
      dialog.dataset.galleryState = 'ready';
      if (direction) document.dispatchEvent(new Event('portfolio:render-change'));
    };
    image.onerror = () => {
      if (pending !== image || !dialog.open) return;
      clearLoading();
      clearMotion();
      updateCaption();
      if (zoomed) setZoom(false);
      preview.hidden = true;
      dialog.dataset.galleryState = 'error';
      position.textContent = singleImage ? 'Preview unavailable' : `${count} · Preview unavailable`;
      position.hidden = false;
      announcement.textContent += ' The image preview could not be loaded.';
    };
    image.src = link.href;
  }

  function openGallery(event, renderLinks, startIndex, groupName) {
    if (dialog.open || event.defaultPrevented || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    event.preventDefault();
    trigger = event.currentTarget;
    images = renderLinks;
    preview.hidden = true;
    title.textContent = imageCaption(renderLinks[startIndex]).caption;
    position.textContent = `${startIndex + 1} of ${images.length}`;
    frame.classList.toggle('gallery-frame--swipe', images.length > 1);
    projectTitle.textContent = groupName || title.textContent;
    buildStrip();
    dialog.showModal();
    showImage(startIndex);
    closeButton.focus();
  }

  const galleries = new Map();
  document.querySelectorAll('[data-gallery]').forEach(group => {
    const links = [...group.querySelectorAll('a[data-gallery-image]')];
    if (!links.length) return;
    const groupName = group.querySelector('.work-project-name')?.textContent.trim();
    galleries.set(group.id, { links, groupName });

    links.forEach((link, startIndex) => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.setAttribute('aria-controls', dialog.id);
      link.addEventListener('click', event => openGallery(event, links, startIndex, groupName));
    });
    group.classList.add('gallery-enhanced');
  });

  const launcher = document.querySelector('[data-gallery-launcher]');
  if (launcher){
    launcher.setAttribute('aria-haspopup', 'dialog');
    launcher.setAttribute('aria-controls', dialog.id);
    launcher.addEventListener('click', event => {
      const gallery = galleries.get(launcher.dataset.galleryLauncher);
      if (gallery) openGallery(event, gallery.links, 0, gallery.groupName);
    });
  }

  function dismiss() {
    if (exit) return;
    if (motionPreference.matches || !dialog.animate) {
      dialog.close();
      return;
    }
    exit = dialog.animate([
      { opacity: getComputedStyle(dialog).opacity, transform: getComputedStyle(dialog).transform },
      { opacity: 0, transform: 'perspective(1100px) translateY(12px) rotateX(4deg) scale(.99)' },
    ], { duration: 185, easing: 'ease-in', fill: 'forwards' });
    exit.finished.then(() => dialog.close(), () => {});
  }

  closeButton.addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss();
  });
  previousButton.addEventListener('click', () => showImage(index - 1, -1));
  nextButton.addEventListener('click', () => showImage(index + 1, 1));
  zoomButton.addEventListener('click', event => {
    setZoom(!zoomed);
    if (zoomed && event.detail === 0) frame.focus({ preventScroll: true });
  });

  if ('ResizeObserver' in window) new ResizeObserver(constrainPan).observe(frame);
  else window.addEventListener('resize', constrainPan);

  dialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const vector = { ArrowLeft: [-38, 0], ArrowRight: [38, 0], ArrowUp: [0, -38], ArrowDown: [0, 38] }[event.key];
    if (zoomed && event.target === frame && vector) {
      event.preventDefault();
      applyPan(panX + vector[0], panY + vector[1]);
      return;
    }
    if (images.length < 2) return;
    const destination = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: images.length - 1 }[event.key];
    if (!Number.isInteger(destination)) return;
    event.preventDefault();
    if (destination !== index) showImage(destination, Math.sign(destination - index));
  });

  frame.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    if (zoomed) {
      drag = { id: event.pointerId, x: event.clientX - panX, y: event.clientY - panY };
      frame.classList.add('is-panning');
      frame.setPointerCapture(event.pointerId);
      return;
    }
    if (images.length < 2 || event.pointerType !== 'touch') return;
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });

  frame.addEventListener('pointermove', event => {
    if (drag?.id === event.pointerId) applyPan(event.clientX - drag.x, event.clientY - drag.y);
  });

  frame.addEventListener('pointerup', event => {
    if (drag?.id === event.pointerId) endPan();
    if (swipe?.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = undefined;
    if (Math.abs(dx) < 38 || Math.abs(dx) < 1.35 * Math.abs(dy)) return;
    const direction = dx < 0 ? 1 : -1;
    showImage(index + direction, direction);
  });

  frame.addEventListener('pointercancel', event => {
    if (drag?.id === event.pointerId) endPan();
    if (swipe?.id === event.pointerId) swipe = undefined;
  });
  frame.addEventListener('lostpointercapture', event => {
    if (drag?.id === event.pointerId) endPan();
  });

  function isBackdrop(event) {
    if (event.target !== dialog) return false;
    const box = dialog.getBoundingClientRect();
    return event.clientX < box.left || event.clientX > box.right ||
           event.clientY < box.top || event.clientY > box.bottom;
  }

  dialog.addEventListener('pointerdown', event => {
    pressedBackdrop = isBackdrop(event);
  });
  dialog.addEventListener('click', event => {
    if (pressedBackdrop && isBackdrop(event)) dismiss();
    pressedBackdrop = false;
  });

  motionPreference.addEventListener?.('change', ({ matches }) => {
    if (!matches) return;
    clearMotion();
    if (exit && dialog.open) dialog.close();
  });

  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    exit?.cancel();
    exit = undefined;
    pending = undefined;
    swipe = undefined;
    setZoom(false);
    clearLoading();
    clearMotion();
    preview.removeAttribute('src');
    preview.hidden = true;
    strip.replaceChildren();
    announcement.textContent = '';
    trigger?.focus({ preventScroll: true });
    trigger = undefined;
  });
})();
