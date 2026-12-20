// صفحهٔ اصلی — نمایش محصولات و تبها
// رفتار هدر (جستجو، منو، آیکونها) در header.js مشترک است.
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
