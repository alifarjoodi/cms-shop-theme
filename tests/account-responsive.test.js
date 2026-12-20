const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = (name) => fs.readFileSync(path.join(root, name), 'utf8');

const withoutComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

// بدنهٔ نخستین بلوکی که سرآغازش با الگوی داده‌شده جور است (با شمارش آکولاد)
function block(css, headerPattern) {
  const match = new RegExp(headerPattern).exec(css);
  assert.ok(match, `بلوک «${headerPattern}» پیدا نشد`);
  const open = css.indexOf('{', match.index);
  assert.ok(open > -1, `آکولاد باز «${headerPattern}» پیدا نشد`);
  let depth = 0;
  for (let i = open; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(open + 1, i);
    }
  }
  throw new Error(`بلوک «${headerPattern}» بسته نشده است`);
}

// عمق آکولاد در محل یک رشته؛ برای تشخیص «داخل مدیاکوئری» از «سطح بالا»
function depthAt(css, index) {
  let depth = 0;
  for (let i = 0; i < index; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') depth -= 1;
  }
  return depth;
}

// آخرین مقدار یک ویژگی در یک قطعهٔ CSS
function lastValue(css, property) {
  const all = [...css.matchAll(new RegExp(`(?:^|[;{\\s])${property}\\s*:\\s*([^;}]+)`, 'g'))];
  return all.length ? all[all.length - 1][1].trim() : '';
}

const mobileQuery = '@media\\s*\\(max-width:\\s*720px\\)\\s*\\{';

test('ارتفاع تمام‌قد سایدبار در header.css داخل مدیاکوئری دسکتاپ است', () => {
  const css = withoutComments(source('header.css'));
  const rule = css.indexOf('body[data-global-header] .account-sidebar');
  assert.ok(rule > -1, 'قاعدهٔ هماهنگی سایدبار حساب کاربری در header.css نیست');
  assert.ok(depthAt(css, rule) > 0, 'قاعده باید داخل @media باشد، نه در سطح بالا');

  const mediaStart = css.lastIndexOf('@media', rule);
  assert.ok(mediaStart > -1 && depthAt(css, mediaStart) === 0, 'قاعده باید داخل یک مدیاکوئری سطح بالا باشد');
  assert.match(
    css.slice(mediaStart, rule),
    /@media\s*\(min-width:\s*721px\)/,
    'ارتفاع ۱۰۰vh فقط باید در دسکتاپ (min-width: 721px) اعمال شود'
  );
});

test('در موبایل سایدبار به نوار افقی چسبان تبدیل می‌شود و ارتفاع تمام‌قد نمی‌گیرد', () => {
  const css = withoutComments(source('account/styles.css'));
  const mobile = block(css, mobileQuery);

  const sidebar = block(mobile, '(?:^|\\n)\\s*\\.account-sidebar\\s*,\\s*\\n?\\s*body\\[data-global-header\\] \\.account-sidebar');
  assert.equal(lastValue(sidebar, 'position'), 'sticky', 'نوار موبایل باید sticky باشد');
  assert.equal(lastValue(sidebar, 'height'), 'auto', 'نوار موبایل نباید ارتفاع تمام‌قد بگیرد');
  assert.equal(lastValue(sidebar, 'flex-direction'), 'row', 'چیدمان نوار موبایل باید افقی باشد');
  assert.match(lastValue(sidebar, 'top'), /--gh-height/, 'نوار باید دقیقاً زیر هدر چسبان بچسبد');
  assert.equal(lastValue(sidebar, 'min-height'), '0');

  assert.equal(lastValue(mobile, 'margin-right'), '0', 'محتوای اصلی در موبایل نباید حاشیهٔ سایدبار داشته باشد');
});

test('آفست لنگرها با هدر و نوار موبایل هم‌تراز است', () => {
  const css = withoutComments(source('account/styles.css'));
  const html = block(css, '(?:^|\\n)html\\s*\\{');
  const padding = lastValue(html, 'scroll-padding-top');
  assert.match(padding, /--account-bar-height/, 'scroll-padding-top باید ارتفاع نوار موبایل را حساب کند');
  assert.match(padding, /--gh-height/, 'scroll-padding-top باید ارتفاع هدر چسبان را حساب کند');

  // قدیمی: آفست دستی روی هر بخش که با اسکرول هدر جمع می‌شد و لنگر را زیر نوار می‌برد
  assert.doesNotMatch(css, /scroll-margin-top:\s*96px/, 'آفست تکراری scroll-margin روی بخش‌ها نباید برگردد');
});

test('ارتفاع اعلام‌شدهٔ نوار موبایل با ابعاد واقعی آن می‌خواند', () => {
  const css = withoutComments(source('account/styles.css'));
  const mobile = block(css, mobileQuery);
  const rootBlock = block(mobile, '(?:^|\\n)\\s*:root\\s*\\{');
  const declared = parseInt(lastValue(rootBlock, '--account-bar-height'), 10);
  assert.equal(declared, 51, '--account-bar-height باید ۵۱px باشد');

  const sidebar = block(mobile, '\\.account-sidebar\\s*,\\s*\\n?\\s*body\\[data-global-header\\] \\.account-sidebar');
  const padding = lastValue(sidebar, 'padding');
  const padY = parseInt(padding, 10);
  const height = parseInt(lastValue(block(mobile, '(?:^|\\n)\\s*\\.nav-link\\s*\\{'), 'min-height'), 10);
  assert.equal(padY * 2 + height + 1, declared, 'ارتفاع نوار = پدینگ بالا و پایین + ارتفاع آیتم + خط پایین');
});

test('فیلدهای فرم در موبایل ۱۶px هستند تا سافاری iOS زوم نکند', () => {
  const css = withoutComments(source('account/styles.css'));
  const mobile = block(css, mobileQuery);
  const input = block(mobile, '\\.field-control input\\s*\\{');
  assert.equal(lastValue(input, 'font-size'), '16px');
});

test('دکمه‌ها و آیتم‌های ناوبری موبایل حداقل ۳۸px ارتفاع دارند', () => {
  const css = withoutComments(source('account/styles.css'));
  const mobile = block(css, mobileQuery);
  for (const selector of ['\\.nav-link\\s*\\{', '\\.logout-link\\s*\\{']) {
    const min = parseInt(lastValue(block(mobile, selector), 'min-height'), 10);
    assert.ok(min >= 38, `${selector}: ارتفاع لمسی ${min}px کوچک است`);
  }
});

test('اسکریپت حساب کاربری آیتم فعال نوار موبایل را وسط نوار می‌آورد', () => {
  const js = source('account/script.js');
  assert.match(js, /function centerNavLink/);
  assert.match(js, /accountNav\.scrollBy\(/);
  assert.match(js, /centerNavLink\(link\)/, 'کلیک روی لینک باید نوار را هم‌تراز کند');
  assert.match(js, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);
});

test('محتوای حساب برای نمایش به اجرای انیمیشن وابسته نیست', () => {
  const js = source('account/script.js');
  const html = source('account/index.html');
  assert.doesNotMatch(js, /gsap\.set\(targets/);
  assert.doesNotMatch(html, /vendor\/gsap\.min\.js/);
});

test('ناوبری موبایل فضای محدودی می‌گیرد و خروج در همان ردیف می‌ماند', () => {
  const mobile = block(withoutComments(source('account/styles.css')), mobileQuery);
  const nav = block(mobile, '(?:^|\\n)\\s*\\.account-nav\\s*\\{');
  const bottom = block(mobile, '(?:^|\\n)\\s*\\.sidebar-bottom\\s*\\{');
  assert.equal(lastValue(nav, 'min-width'), '0');
  assert.equal(lastValue(nav, 'overflow-x'), 'auto');
  assert.equal(lastValue(bottom, 'flex'), '0 0 auto');
  assert.equal(lastValue(block(mobile, '(?:^|\\n)\\s*\\.nav-link\\s*\\{'), 'font-size'), '11px');
});
