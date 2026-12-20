const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const source = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const product = { id: 'smile', title: 'test', price: 100, color: 'yellow', colors: ['yellow'], sizes: ['M'] };
const line = { id: 'smile', size: 'M', color: 'yellow', qty: 1 };

function storage(initial = {}) {
  const data = { ...initial };
  return { getItem: (key) => data[key] ?? null, setItem: (key, value) => { data[key] = value; }, removeItem: (key) => { delete data[key]; } };
}

function element() {
  const children = new Map();
  return {
    listeners: {}, style: { removeProperty() {}, setProperty() {} }, classList: { toggle() {} },
    addEventListener(type, fn) { this.listeners[type] = fn; },
    querySelector(selector) { if (!children.has(selector)) children.set(selector, element()); return children.get(selector); },
    querySelectorAll() { return []; }, setAttribute() {}, insertAdjacentHTML() {},
  };
}

function cartCheckout(lines, page) {
  const cart = element();
  const fab = element();
  const document = {
    body: element(), documentElement: element(),
    querySelector: (selector) => selector === '.cart-fab' ? fab : null,
    getElementById: () => cart, querySelectorAll: () => [], addEventListener() {},
  };
  const location = { href: page, search: '' };
  const window = { SAKAW_PRODUCTS: [product], matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {} };
  vm.runInNewContext(source('shop/ui/cart.js'), { document, window, location, localStorage: storage({ 'sakaw-cart': JSON.stringify(lines) }), URLSearchParams, Intl, setTimeout, clearTimeout });
  cart.querySelector('[data-cart-checkout]').listeners.click();
  return new URL(location.href, page).href;
}

function flow(page, local, session) {
  let redirected;
  const pay = element();
  const document = { body: { dataset: { shopPage: page } }, querySelectorAll: () => [], querySelector: (selector) => selector === '#payBtn' ? pay : selector === 'input[name="pay-method"]:checked' ? { value: 'online' } : null };
  const window = { addEventListener() {}, crypto: { randomUUID: () => '12345678-test' } };
  vm.runInNewContext(source('flow.js'), { document, window, SAKAW_PRODUCTS: [product], localStorage: local, sessionStorage: session, location: { replace: (url) => { redirected = url; } }, crypto: window.crypto });
  return { pay, window, redirected: () => redirected };
}

test('cart checkout targets the file from archive and product pages, including a subdirectory deployment', () => {
  for (const page of ['https://example.test/store/shop/index.html', 'https://example.test/store/shop/product.html?id=smile']) {
    assert.equal(cartCheckout([line], page), 'https://example.test/store/checkout/index.html');
    assert.equal(cartCheckout([], page), page);
  }
});

test('checkout, payment and confirmation navigation use explicit files', () => {
  const local = storage({ 'sakaw-cart': JSON.stringify([line]) });
  const session = storage();
  const checkout = flow('checkout', local, session);
  assert.equal(checkout.redirected(), undefined);
  const paymentBeforeValidation = flow('payment', local, session);
  assert.equal(paymentBeforeValidation.redirected(), '../checkout/index.html');
  checkout.window.ShopFlow.markValidated();
  const payment = flow('payment', local, session);
  assert.equal(payment.redirected(), undefined);
  payment.pay.listeners.click();
  assert.equal(payment.redirected(), '../confirmation/index.html');
  assert.ok(session.getItem('sakaw-demo-order'));
  assert.equal(local.getItem('sakaw-cart'), null);
  assert.equal(flow('checkout', local, session).redirected(), '../shop/index.html?cart=1');
  assert.equal(flow('confirmation', storage(), storage()).redirected(), '../shop/index.html');
  assert.match(source('checkout/js/main.js'), /location\.assign\('\.\.\/payment\/index\.html'\)/);
});

test('homepage account icon opens the account settings page', () => {
  const html = source('index.html');
  assert.match(html, /class="icon-btn account-link gh-drop-btn" type="button" aria-label="حساب کاربری"/);
  assert.match(html, /<a href="account\/index\.html" data-drop="account">حساب کاربری<\/a>/);
  assert.ok(fs.existsSync(path.join(root, 'account/index.html')));
});

test('orders link in the account menu reaches the orders section of the account page', () => {
  const html = source('index.html');
  assert.match(html, /<a href="account\/index\.html#orders" data-drop="orders">سفارش ها<\/a>/);
  const account = source('account/index.html');
  assert.match(account, /<section class="panel card orders-panel" id="orders"/);
  assert.match(account, /class="nav-link" href="#orders" data-nav-link/);
});

test('page links and step URLs do not rely on directory indexes', () => {
  const files = ['index.html', 'account/index.html', 'categories/index.html', 'login/index.html', 'shop/index.html', 'shop/product.html', 'checkout/index.html', 'payment/index.html', 'confirmation/index.html'];
  for (const file of files) {
    const html = source(file).replace(/<!--[\s\S]*?-->/g, '');
    const links = html.matchAll(/(?:href|data-(?:cart|step)-url)="([^"]+)"/g);
    for (const [, href] of links) {
      if (/^(?:#|data:|https?:)/.test(href)) continue;
      const url = new URL(href, `https://example.test/store/${file}`);
      assert.ok(!url.pathname.endsWith('/'), `${file}: ${href} points to a directory`);
      assert.ok(fs.existsSync(path.join(root, url.pathname.replace(/^\/store\//, ''))), `${file}: ${href} does not exist`);
    }
  }
});

test('header category links open the categories list page', () => {
  for (const file of ['index.html', 'shop/index.html', 'shop/product.html']) {
    const html = source(file);
    const href = file === 'index.html' ? 'categories/index.html' : '../categories/index.html';
    assert.ok(html.includes(`href="${href}"`), `${file}: missing link to ${href}`);
  }
  const list = source('categories/index.html');
  assert.ok(fs.existsSync(path.join(root, 'categories/index.html')));
  const rows = [...list.matchAll(/class="category-row" href="([^"]+)"/g)].map(([, href]) => href);
  assert.equal(rows.length, 6);
  for (const href of rows) {
    const url = new URL(href, 'https://example.test/store/categories/index.html');
    const file = url.pathname.replace(/^\/store\//, '');
    assert.ok(fs.existsSync(path.join(root, file)), `${href} does not exist`);
    assert.equal(url.pathname, '/store/shop/index.html', `${href} should open the filtered archive`);
  }
  assert.equal(new Set(rows).size, rows.length, 'category rows must not repeat');
});

test('homepage footer replaces payment methods with local demo trust badges', () => {
  const footer = source('index.html').match(/<footer\b[\s\S]*?<\/footer>/)[0];
  assert.doesNotMatch(footer, /footer-payment|payment-badge|روش‌های پرداخت/);
  assert.match(footer, /class="footer-trust"/);
  assert.match(footer, /aria-describedby="trust-note"/);
  assert.match(footer, /تأییدیهٔ واقعی متصل نشده است/);
  for (const asset of ['assets/enamad.svg', 'assets/shaparak.svg']) {
    assert.ok(footer.includes(`src="${asset}"`));
    assert.ok(fs.existsSync(path.join(root, asset)));
  }
  assert.match(source('style.css'), /\.footer-trust\s*\{[^}]*justify-self:\s*end/);
});
