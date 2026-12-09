const grid = document.querySelector('#productGrid');
const format = (price) => `${price.toLocaleString('fa-IR')} تومان`;
function renderProducts(tab) {
  const items = [...SAKAW_PRODUCTS];
  if (tab === 'featured') items.sort((a, b) => b.discount - a.discount);
  grid.innerHTML = items.slice(0, 4).map((item) => `
    <a class="product-card" href="shop/product.html?id=${item.id}">
      <div class="product-img-wrap"><img src="shop/assets/${item.id}.webp" alt="${item.title}" loading="lazy"></div>
      <p class="product-cat">${SAKAW_LABELS[item.audience]}</p>
      <h4 class="product-name">${item.title}</h4>
      <div class="product-price"><span class="price-now">${format(item.price)}</span>
      <span class="price-old">${format(item.original)}</span></div>
    </a>`).join('');
}
renderProducts('newest');
const tabs = document.querySelectorAll('.tab');
tabs.forEach((tab) => tab.addEventListener('click', () => {
  tabs.forEach((item) => item.classList.toggle('active', item === tab));
  renderProducts(tab.dataset.tab);
}));
for (const [label, query] of [['جست‌وجو', 'search=1'], ['علاقه‌مندی‌ها', 'favorites=1'], ['سبد خرید', 'cart=1']]) {
  document.querySelector(`[aria-label="${label}"]`).addEventListener('click', () => {
    location.assign(`shop/index.html?${query}`);
  });
}
  const nav = document.querySelector('#nav');
  const burger = document.querySelector('#burger');
  burger.setAttribute('aria-controls', 'nav');
  burger.setAttribute('aria-expanded', 'false');
  burger.addEventListener('click', () => burger.setAttribute('aria-expanded', nav.classList.toggle('open')));

  // Close the mobile menu only when a real link is clicked — dropdown
  // toggle buttons must keep it (and their own panel) alive.
  nav.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link) return;
    nav.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    const item = link.closest('.nav-item');
    if (item) {
      item.classList.remove('open');
      const btn = item.querySelector('.nav-drop-btn');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
  });

  // Click-toggled dropdowns (no hover-only menus).
  const dropButtons = [...document.querySelectorAll('.nav-drop-btn')];
  const closeDrops = (except) => {
    for (const item of document.querySelectorAll('.nav-item.open')) {
      if (item === except) continue;
      item.classList.remove('open');
      const btn = item.querySelector('.nav-drop-btn');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
  };
  for (const btn of dropButtons) {
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      const item = btn.closest('.nav-item');
      const open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      closeDrops(open ? item : null);
    });
  }
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.nav-item')) closeDrops(null);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const openBtn = document.querySelector('.nav-item.open .nav-drop-btn');
    closeDrops(null);
    if (openBtn) openBtn.focus();
  });
const header = document.querySelector('#header');
window.addEventListener('scroll', () => header.classList.toggle('scrolled', scrollY > 10), { passive: true });
