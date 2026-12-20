const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('منوی حساب تا ورود، تک‌آیتم «ثبت نام / ورود به حساب کاربری» نشان می‌دهد', () => {
  const js = source('header.js');
  assert.match(js, /const authKey = 'sakaw-auth'/);
  assert.match(js, /loginLink\.textContent = 'ثبت نام \/ ورود به حساب کاربری'/);
  assert.match(js, /loginLink\.href = `\$\{base\}login\/index\.html`/);
  // در حالت میهمان، فهرست علاقه مندی ها / حساب کاربری / سفارش ها مخفی می‌شود
  assert.match(js, /links\.forEach\(\(link\) => \{ link\.hidden = true; \}\)/);
  // پس از ورود همان فهرست کامل برمی‌گردد + خروج از حساب
  assert.match(js, /links\.forEach\(\(link\) => \{ link\.hidden = false; \}\)/);
  assert.match(js, /logout\.textContent = 'خروج از حساب'/);
  assert.match(js, /localStorage\.removeItem\(authKey\)/);
  // نشست بین تب‌ها همگام می‌شود
  assert.match(js, /if \(event\.key === authKey\) renderAccountMenu\(\)/);
});

test('استایل آیتم‌های وضعیت ورود در header.css هست', () => {
  const css = source('header.css');
  assert.match(css, /\.gh-drop \.gh-auth-link\s*\{/);
  assert.match(css, /\.gh-drop \.gh-drop-user\s*\{/);
  assert.match(css, /\.gh-drop \.gh-logout-btn\s*\{/);
});

test('صفحهٔ ورود فقط بخش ثبت نام با شماره تماس دارد (کارت ورود حذف شده)', () => {
  const html = source('login/index.html');
  assert.ok(fs.existsSync(path.join(root, 'login/index.html')), 'login/index.html وجود ندارد');
  // کارت ورود (فرم شماره موبایل + رمز عبور) حذف شده است
  assert.doesNotMatch(html, /id="login"/);
  assert.doesNotMatch(html, /<form id="login-form"/);
  assert.doesNotMatch(html, /id="login-phone"/);
  assert.doesNotMatch(html, /id="login-password"/);
  assert.doesNotMatch(html, /برای کسانی که قبلاً ثبت نام کرده‌اند/);
  // بخش ثبت نام با شماره تماس
  assert.match(html, /id="register"/);
  assert.match(html, /<form id="register-form"/);
  assert.match(html, /ثبت نام با شماره تماس/);
  assert.match(html, /id="reg-phone"[^>]*type="tel"/);
  assert.match(html, /id="reg-password2"/);
});

test('اسکریپت صفحهٔ ورود نشست sakaw-auth را می‌سازد و فهرست کاربران را نگه می‌دارد', () => {
  const js = source('login/script.js');
  assert.match(js, /const authKey = 'sakaw-auth'/);
  assert.match(js, /const usersKey = 'sakaw-users'/);
  // اعتبارسنجی شمارهٔ ایران با ارقام فارسی/عربی و لاتین
  assert.match(js, /\/\^09\\d\{9\}\$\//);
  assert.match(js, /\[۰-۹\]/);
  // کاربر تکراری ثبت نام نمی‌شود و پس از ورود به صفحهٔ حساب می‌رود
  assert.match(js, /این شماره قبلاً ثبت نام شده است/);
  assert.match(js, /location\.href = '\.\.\/account\/index\.html'/);
  // اگر قبلاً وارد شده باشد، دوباره به صفحهٔ حساب هدایت می‌شود
  assert.match(js, /location\.replace\('\.\.\/account\/index\.html'\)/);
});

test('دکمهٔ خروج صفحهٔ حساب نشست را پاک می‌کند', () => {
  const html = source('account/index.html');
  assert.match(html, /data-logout/);
  const js = source('account/script.js');
  assert.match(js, /querySelector\('\[data-logout\]'\)/);
  assert.match(js, /localStorage\.removeItem\(authStorageKey\)/);
});
