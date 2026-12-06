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
    location.assign(`shop/?${query}`);
  });
}
const nav = document.querySelector('#nav');
const burger = document.querySelector('#burger');
burger.setAttribute('aria-controls', 'nav');
burger.setAttribute('aria-expanded', 'false');
burger.addEventListener('click', () => burger.setAttribute('aria-expanded', nav.classList.toggle('open')));
nav.addEventListener('click', () => {
  nav.classList.remove('open');
  burger.setAttribute('aria-expanded', 'false');
});
const header = document.querySelector('#header');
window.addEventListener('scroll', () => header.classList.toggle('scrolled', scrollY > 10), { passive: true });
