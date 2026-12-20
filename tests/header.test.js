const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = (name) => fs.readFileSync(path.join(root, name), 'utf8');

const pages = [
  'index.html',
  'account/index.html',
  'categories/index.html',
  'shop/index.html',
  'shop/product.html',
  'checkout/index.html',
  'payment/index.html',
  'confirmation/index.html',
];

// استخراج هدر هر صفحه؛ پیشوند مسیرها حذف میشود تا مقایسهٔ ساختار ممکن شود
function headerOf(file) {
  const html = source(file);
  const start = html.indexOf('  <header class="gh-header"');
  const end = html.indexOf('\n  </header>', start);
  assert.ok(start > -1 && end > start, `${file}: هدر یکپارچه پیدا نشد`);
  return html.slice(start, end + '\n  </header>'.length).replaceAll('../', '');
}

test('همهٔ صفحهها دقیقاً یک هدر یکسان دارند', () => {
  const expected = headerOf('index.html');
  for (const page of pages) {
    assert.equal(headerOf(page), expected, `${page}: هدر با صفحهٔ اصلی فرق دارد`);
  }
});

test('تمام صفحهها استایل و اسکریپت مشترک هدر را بار میکنند', () => {
  for (const page of pages) {
    const html = source(page);
    const base = page === 'index.html' ? '' : '../';
    assert.ok(html.includes(`href="${base}header.css"`), `${page}: header.css لینک نشده`);
    assert.ok(html.includes(`src="${base}header.js"`), `${page}: header.js لینک نشده`);
    assert.match(html, /<body data-global-header/, `${page}: نشانگر هدر روی body نیست`);
  }
});

test('هدرهای قدیمی و متفاوت حذف شدهاند', () => {
  for (const page of pages) {
    const html = source(page);
    assert.doesNotMatch(html, /class="header"|class="header-inner"|class="header-tools"|class="site-nav"|class="wordmark"/);
  }
});

test('آیکون حساب کاربری در همهٔ صفحهها کنار باقی آیکونها قرار دارد', () => {
  for (const page of pages) {
    const header = headerOf(page);
    const actions = header.indexOf('class="gh-actions"');
    const search = header.indexOf('class="icon-btn gh-search-btn"');
    const favorites = header.indexOf('id="favorites-only"');
    const cart = header.indexOf('class="icon-btn header-cart"');
    const account = header.indexOf('class="icon-btn account-link"');
    assert.ok(actions > -1 && search > actions && favorites > search && cart > favorites && account > cart,
      `${page}: ترتیب آیکونها درست نیست`);
    assert.match(header, /class="icon-btn account-link" href="account\/index\.html" aria-label="حساب کاربری"/);
  }
});

test('زیر آیکون جستجو، یک سرچ بار قابل جستجو باز میشود', () => {
  for (const page of pages) {
    const header = headerOf(page);
    assert.match(header, /<div class="gh-search-wrap">/, `${page}: محفظهٔ سرچ بار نیست`);
    assert.match(header, /class="icon-btn gh-search-btn"[^>]*aria-controls="global-search"/);
    assert.match(header, /<div class="gh-search" id="global-search" hidden>/);
    assert.match(header, /<form class="gh-search-form" role="search" action="shop\/index\.html" method="get">/);
    assert.match(header, /<input[^>]*type="search"[^>]*name="q"/);
    assert.match(header, /class="gh-search-submit" type="submit"/);
  }
});

test('بخش هیروی بالای صفحهٔ اصلی حذف شده است', () => {
  const html = source('index.html');
  assert.doesNotMatch(html, /<section class="hero">|hero-grid|hero-blob|hero-slogan|hero-brand/);
  assert.doesNotMatch(source('style.css'), /\.hero-grid|\.hero-slogan|\.hero-blob/);
});

test('اسکریپت هدر، جستجوی زنده و منوها را مدیریت میکند', () => {
  const js = source('header.js');
  assert.match(js, /panel\.hidden = !open/);
  assert.match(js, /window\.SAKAW_PRODUCTS/);
  assert.match(js, /sakaw:global-search/);
  assert.match(js, /'Escape'/);
  assert.match(source('shop/app.js'), /params\.get\('q'\)/);
  assert.match(source('shop/app.js'), /addEventListener\('sakaw:global-search'/);
});
