// Shared click-toggled dropdown for the "دسته‌بندی‌ها" header item.
// Loaded by both index.html and product.html (app.js is not on product pages).
(() => {
  'use strict';

  const closeAll = (except) => {
    document.querySelectorAll('.site-nav-drop.open').forEach((drop) => {
      if (drop === except) return;
      drop.classList.remove('open');
      const btn = drop.querySelector('.site-nav-drop-btn');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  };

  document.querySelectorAll('.site-nav-drop').forEach((drop) => {
    const btn = drop.querySelector('.site-nav-drop-btn');
    if (!btn) return;
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      const open = drop.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      closeAll(open ? drop : null);
    });
  });

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.site-nav-drop')) closeAll(null);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const openBtn = document.querySelector('.site-nav-drop.open .site-nav-drop-btn');
    closeAll(null);
    if (openBtn) openBtn.focus();
  });
})();
