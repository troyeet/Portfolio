(() => {
  'use strict';

  const header = document.querySelector('.site-header');
  const links = [...document.querySelectorAll('.site-nav a')];
  const sections = links.map(link => document.querySelector(link.hash));
  let frame;

  function updateNavigation() {
    frame = undefined;
    const marker = header.getBoundingClientRect().bottom + 48;
    let active = sections.findLastIndex(section => section.getBoundingClientRect().top <= marker);
    const root = document.documentElement;
    if (window.scrollY + window.innerHeight >= root.scrollHeight - 2) {
      const requested = links.findIndex(link => link.hash === location.hash);
      const top = sections[requested]?.getBoundingClientRect().top;
      active = top > marker && top < innerHeight ? requested : sections.length - 1;
    }

    links.forEach((link, index) => {
      if (index === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function queueNavigationUpdate() {
    if (frame === undefined) frame = requestAnimationFrame(updateNavigation);
  }

  window.addEventListener('scroll', queueNavigationUpdate, { passive: true });
  window.addEventListener('resize', queueNavigationUpdate);
  window.addEventListener('pageshow', queueNavigationUpdate);
  window.addEventListener('hashchange', queueNavigationUpdate);
  queueNavigationUpdate();

  const copy = document.getElementById('copy-email');
  const email = document.getElementById('contact-email');
  const status = document.getElementById('copy-status');
  let resetCopy;

  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      clearTimeout(resetCopy);
      try {
        await navigator.clipboard.writeText(email.textContent.trim());
        copy.textContent = 'Copied';
        status.textContent = 'Email address copied to the clipboard.';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(email);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent = 'Email selected';
        status.textContent = 'Email address selected. Use your copy shortcut to copy it.';
      }
      resetCopy = setTimeout(() => {
        copy.textContent = 'Copy email';
        status.textContent = '';
      }, 3500);
    });
  }
})();
