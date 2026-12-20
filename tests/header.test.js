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
  'login/index.html',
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

test('account dropdown sits next to the other action icons on every page', () => {
  for (const page of pages) {
    const header = headerOf(page);
    const actions = header.indexOf('class="gh-actions"');
    const search = header.indexOf('class="icon-btn gh-search-btn"');
    const cart = header.indexOf('class="icon-btn header-cart"');
    const account = header.indexOf('class="icon-btn account-link gh-drop-btn"');
    const burger = header.indexOf('id="burger"');
    assert.ok(actions > -1 && search > actions && cart > search && account > cart && burger > account,
      `${page}: action icon order is broken`);
    assert.match(header, /<button class="icon-btn account-link gh-drop-btn" type="button" aria-label="حساب کاربری" title="حساب کاربری" aria-expanded="false" aria-controls="gh-drop-account">/);
    assert.doesNotMatch(header, /gh-favorites-btn/, `${page}: favorites icon must leave the action bar`);
  }
});

test('account menu opens downward with favorites, account and orders links', () => {
  for (const page of pages) {
    const header = headerOf(page);
    const dropStart = header.indexOf('<div class="gh-drop" id="gh-drop-account">');
    assert.ok(dropStart > header.indexOf('aria-controls="gh-drop-account"'), `${page}: account menu must follow its button`);
    const drop = header.slice(dropStart, header.indexOf('</div>', dropStart));
    assert.match(drop, /<a id="favorites-only" href="shop\/index\.html\?favorites=1">علاقه مندی ها<\/a>/);
    assert.match(drop, /<a href="account\/index\.html" data-drop="account">حساب کاربری<\/a>/);
    assert.match(drop, /<a href="account\/index\.html#orders" data-drop="orders">سفارش ها<\/a>/);
  }
  const css = source('header.css');
  assert.match(css, /\.gh-nav-item\.open > \.gh-drop \{ display: flex; \}/);
  assert.match(css, /\.gh-drop \{[^}]*top: calc\(100% \+ 12px\)/, 'dropdown panel must open below the button');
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
