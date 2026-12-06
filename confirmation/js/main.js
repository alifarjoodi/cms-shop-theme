/*!
 * تأیید سفارش (مرحلهٔ ۴) — انیمیشن‌ها با GSAP
 * انیمیشن‌ها port شده از alifarjoodi/pay-cloth: ورود عناصر (از جمله دکمهٔ «برگشت به سبد خرید»
 * در گوشهٔ بالا-راست)، رسم خط جداکننده و خط مراحل، نبض دایرهٔ مرحلهٔ فعال، شمارش مبالغ،
 * اورب‌های شناور، رسم تیک موفقیت و ذرات.
 * همچنین: کلیک‌پذیر بودن نوار مراحل (بازگشت به صفحه‌های گذشته) و دکمهٔ «مشاهده سفارش».
 * اگر GSAP بارگذاری نشود یا کاربر «کاهش حرکت» را فعال کرده باشد، صفحه بدون انیمیشن کار می‌کند.
 */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var gsap = window.gsap;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var animate = !!gsap && !reducedMotion;

  var $ = function (selector, context) {
    return (context || doc).querySelector(selector);
  };
  var $$ = function (selector, context) {
    return Array.prototype.slice.call((context || doc).querySelectorAll(selector));
  };

  var backCartBtn = $('[data-back-to-cart]');
  var viewOrderBtn = $('[data-view-order]');
  var liveRegion = $('#live-region');

  // تا وقتی مقصد بعدی باز نشده، از چندباره کلیک‌شدن و تداخل انیمیشن‌ها جلوگیری می‌کند.
  var leaving = false;
  var spotlightTimer = 0;

  /* ------------------------------------------------------------------
     کمکی‌ها
     ------------------------------------------------------------------ */
  function toPersianDigits(value) {
    return String(value).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.charAt(d); });
  }

  /* اعداد فارسی با جداکنندهٔ هزارگان */
  function faDigits(value) {
    return Math.round(value).toLocaleString('fa-IR');
  }

  /* اعلام وضعیت برای صفحه‌خوان‌ها */
  function announce(text) {
    if (liveRegion) liveRegion.textContent = text;
  }

  /* شمارهٔ سفارش: از پارامتر ?order= می‌آید یا مثل pay-cloth به‌صورت تصادفی ساخته می‌شود */
  function setOrderNumber() {
    var el = $('#order-number');
    if (!el) return;
    el.textContent = ShopFlow.order?.id || "—";
  }

  /* مقدار نهایی همهٔ مبالغ را بدون وابستگی به انیمیشن تنظیم می‌کند */
  function setCountValues(scope) {
    $$('[data-count]', scope || doc).forEach(function (el) {
      el.textContent = faDigits(Number(el.getAttribute('data-count')) || 0);
    });
  }

  function animateCounts(scope) {
    if (!animate) {
      setCountValues(scope);
      return;
    }
    $$('[data-count]', scope || doc).forEach(function (el, i) {
      var target = Number(el.getAttribute('data-count')) || 0;
      var state = { v: 0 };
      gsap.to(state, {
        v: target,
        duration: 1.4,
        delay: 0.2 + i * 0.12,
        ease: 'power2.out',
        onUpdate: function () { el.textContent = faDigits(state.v); },
        onComplete: function () { el.textContent = faDigits(target); }
      });
    });
  }

  /* نبض دایرهٔ مرحلهٔ فعال */
  function startActivePulse() {
    if (!animate) return;
    var circle = $('.step.is-current .step-circle');
    if (!circle) return;
    gsap.to(circle, {
      boxShadow: '0 0 0 10px rgba(99, 102, 241, 0.08), 0 12px 40px rgba(99, 102, 241, 0.6)',
      duration: 1.5,
      yoyo: true,
      repeat: -1,
      ease: 'sine.inOut'
    });
  }

  /* اورب‌های شناور پس‌زمینه */
  function startOrbs() {
    if (!animate) return;
    gsap.to('.orb-1', {
      x: 70, y: 50, scale: 1.15,
      duration: 16, yoyo: true, repeat: -1, ease: 'sine.inOut'
    });
    gsap.to('.orb-2', {
      x: -60, y: -40, scale: 1.1,
      duration: 20, yoyo: true, repeat: -1, ease: 'sine.inOut'
    });
  }

  /* ------------------------------------------------------------------
     خروج از صفحه (دکمهٔ بازگشت، مراحل نوار راهنما)
     ابتدا محتوای صفحه نرم محو می‌شود و بعد به مقصد می‌رویم؛ اگر مرورگر
     تاریخچه‌ای برای بازگشت نداشته باشد، صفحه به حالت اول برمی‌گردد.
     ------------------------------------------------------------------ */
  function restorePage() {
    leaving = false;
    if (!animate) return;
    gsap.to('.checkout > *:not(.sr-only)', {
      autoAlpha: 1,
      y: 0,
      duration: 0.4,
      ease: 'power2.out',
      clearProps: 'transform'
    });
    gsap.to('.button__icon, .button__label', {
      autoAlpha: 1,
      x: 0,
      duration: 0.4,
      ease: 'power2.out',
      clearProps: 'transform'
    });
  }

  function leavePage(url) {
    if (leaving) return;

    // اگر مقصدی تعیین نشده و تاریخچه‌ای هم برای بازگشت نیست، انیمیشن خروج اجرا نمی‌شود
    // تا صفحه بی‌دلیل محو و دوباره ظاهر نشود.
    if (!url && window.history.length <= 1) {
      announce('برای بازگشت به مرحله‌های قبل، از صفحهٔ قبلی وارد شوید.');
      return;
    }

    leaving = true;

    function go() {
      if (url) {
        window.location.href = url;
      } else if (window.history.length > 1) {
        window.history.back();
      }
      // نگهبان: اگر بازگشت انجام نشد و هنوز در همین صفحه هستیم، ظاهر اولیه برمی‌گردد.
      window.setTimeout(restorePage, 900);
    }

    if (!animate) {
      go();
      return;
    }

    gsap.to('.checkout > *:not(.sr-only)', {
      y: -12,
      autoAlpha: 0,
      duration: 0.26,
      ease: 'power2.in',
      stagger: 0.03,
      onComplete: go
    });
  }

  /* ------------------------------------------------------------------
     ذرات موفقیت و رسم تیک (port از اورلی و مرحلهٔ تأیید pay-cloth)
     ------------------------------------------------------------------ */
  function spawnParticles() {
    if (!animate) return;
    var holder = $('.particles');
    if (!holder) return;
    holder.innerHTML = '';
    var colors = ['#818cf8', '#a5b4fc', '#6366f1', '#c7d2fe', '#4f46e5'];

    for (var i = 0; i < 16; i++) {
      var particle = doc.createElement('span');
      particle.style.background = colors[i % colors.length];
      holder.appendChild(particle);

      var angle = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
      var distance = 60 + Math.random() * 70;

      gsap.fromTo(particle,
        { x: 0, y: 0, scale: 1, autoAlpha: 1 },
        {
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance - 18,
          scale: 0.2,
          autoAlpha: 0,
          duration: 1 + Math.random() * 0.6,
          delay: 0.05 + Math.random() * 0.1,
          ease: 'power2.out'
        }
      );
    }
  }

  function drawSuccessIcon() {
    if (!animate) return;
    var circle = $('.success__circle');
    var check = $('.success__check');
    if (!circle || !check || !circle.getTotalLength) return;

    var circleLength = circle.getTotalLength();
    var checkLength = check.getTotalLength();
    gsap.set(circle, { strokeDasharray: circleLength, strokeDashoffset: circleLength });
    gsap.set(check, { strokeDasharray: checkLength, strokeDashoffset: checkLength });
    var tl = gsap.timeline()
      .to(circle, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.inOut' })
      .to(check, { strokeDashoffset: 0, duration: 0.45, ease: 'power2.out' }, '-=0.2')
      .add(spawnParticles, '-=0.15');

    var badge = $('.badge');
    if (badge) {
      tl.fromTo(badge, { scale: 0.7 }, { scale: 1, duration: 0.4, ease: 'back.out(3)', overwrite: 'auto' }, '-=0.1');
    }
  }

  /* ------------------------------------------------------------------
     دکمه‌ها: درخشش (sheen) و حرکت آیکن
     نکتهٔ مهم: روی خودِ دکمه هیچ transform ای (scale/translate) اجرا نمی‌شود؛
     قبلاً بزرگ‌نمایی با scale باعث می‌شد هنگام هاور متن دوباره رستر شود و
     نوشته‌ها جابه‌جا به‌نظر برسند. بازخورد هاور اکنون فقط با سایه/رنگ و
     حرکت آیکن و درخشش انجام می‌شود، پس متن‌ها همیشه سر جای خود می‌مانند.
     ------------------------------------------------------------------ */
  function sheen(button) {
    if (!animate || !button) return;
    var el = $('.button__sheen', button);
    if (!el) return;
    gsap.fromTo(el,
      { xPercent: 130, skewX: -18, autoAlpha: 1 },
      { xPercent: -260, skewX: -18, duration: 0.9, ease: 'power2.inOut', overwrite: true });
  }

  /* دکمهٔ «برگشت به سبد خرید» (گوشهٔ بالا-راست): فلش در جهت بازگشت (راست، در RTL) حرکت می‌کند */
  function bindBackToCart(button) {
    if (!button) return;

    var icon = $('.button__icon', button);

    function arrowTo(x, duration, ease) {
      if (!animate || !icon) return;
      gsap.to(icon, { x: x, duration: duration, ease: ease, overwrite: 'auto' });
    }

    button.addEventListener('mouseenter', function () {
      if (!animate || leaving) return;
      arrowTo(4, 0.3, 'power2.out');
      sheen(button);
    });

    button.addEventListener('mouseleave', function () {
      if (!animate || leaving) return;
      arrowTo(0, 0.35, 'power3.out');
    });

    button.addEventListener('focus', function () {
      if (!animate || leaving) return;
      arrowTo(4, 0.3, 'power2.out');
    });

    button.addEventListener('blur', function () {
      if (!animate || leaving) return;
      arrowTo(0, 0.35, 'power3.out');
    });

    button.addEventListener('pointerdown', function () {
      if (!animate || leaving) return;
      arrowTo(8, 0.12, 'power2.out');
    });

    button.addEventListener('click', function (event) {
      event.preventDefault();
      if (leaving) return;

      // اگر آدرس صفحهٔ سبد خرید تنظیم شده باشد به همان مسیر می‌رویم؛
      // در غیر این صورت مثل pay-cloth با تاریخچهٔ مرورگر برمی‌گردیم.
      var cartUrl = button.getAttribute('data-cart-url') || '';

      if (animate) {
        gsap.to(icon, { x: 16, autoAlpha: 0, duration: 0.2, ease: 'power2.in', overwrite: 'auto' });
      }
      leavePage(cartUrl);
    });
  }

  /* برجسته‌کردن خلاصهٔ سفارش در همین صفحه (وقتی مقصدی برای «مشاهده سفارش» تنظیم نشده) */
  function spotlightSummary() {
    var summary = $('.summary');
    if (!summary) return;

    if (summary.scrollIntoView) {
      summary.scrollIntoView({ behavior: animate ? 'smooth' : 'auto', block: 'center' });
    }

    summary.classList.remove('is-spotlight');
    void summary.offsetWidth; // شروع دوبارهٔ انیمیشن CSS
    summary.classList.add('is-spotlight');
    window.clearTimeout(spotlightTimer);
    spotlightTimer = window.setTimeout(function () {
      summary.classList.remove('is-spotlight');
    }, 1700);

    var orderNo = $('#order-number');
    announce(orderNo && orderNo.textContent !== '—'
      ? 'جزئیات سفارش شمارهٔ ' + orderNo.textContent + ' نمایش داده شد.'
      : 'جزئیات سفارش نمایش داده شد.');
  }

  /* دکمهٔ «مشاهده سفارش» */
  function bindViewOrder(button) {
    if (!button) return;

    var icon = $('.button__icon', button);

    function iconTo(x, duration, ease) {
      if (!animate || !icon) return;
      gsap.to(icon, { x: x, duration: duration, ease: ease, overwrite: 'auto' });
    }

    // آیکن در RTL به سمت چپ (جهت ادامهٔ مسیر) سُر می‌خورد.
    button.addEventListener('mouseenter', function () {
      if (!animate || leaving) return;
      iconTo(-4, 0.3, 'power2.out');
      sheen(button);
    });

    button.addEventListener('mouseleave', function () {
      if (!animate || leaving) return;
      iconTo(0, 0.35, 'power3.out');
    });

    button.addEventListener('focus', function () {
      if (!animate || leaving) return;
      iconTo(-4, 0.3, 'power2.out');
    });

    button.addEventListener('blur', function () {
      if (!animate || leaving) return;
      iconTo(0, 0.35, 'power3.out');
    });

    button.addEventListener('click', function (event) {
      event.preventDefault();
      if (leaving) return;

      var orderUrl = button.getAttribute('data-order-url') || '';

      if (orderUrl) {
        if (animate) {
          gsap.to(icon, { x: -16, autoAlpha: 0, duration: 0.2, ease: 'power2.in', overwrite: 'auto' });
        }
        announce('در حال رفتن به صفحهٔ سفارش…');
        leavePage(orderUrl);
        return;
      }

      spotlightSummary();
    });
  }

  /* ------------------------------------------------------------------
     نوار مراحل: مرحله‌های انجام‌شده به صفحهٔ گذشته برمی‌گردند
     ------------------------------------------------------------------ */
  function bindStepper() {
    $$('[data-step-target]').forEach(function (button) {
      button.addEventListener('click', function (event) {
        event.preventDefault();
        if (leaving) return;

        var label = $('.step-label', button);
        var name = label ? label.textContent.trim() : '';
        var url = button.getAttribute('data-step-url') || '';

        if (name) announce('بازگشت به مرحلهٔ ' + name);
        leavePage(url);
      });
    });
  }

  /* ------------------------------------------------------------------
     انیمیشن ورود صفحه
     ------------------------------------------------------------------ */
  function runIntro() {
    startOrbs();

    if (!animate) {
      root.classList.remove('js-anim');
      return;
    }

    try {
      // پر شدن خط‌های مراحل با GSAP انجام می‌شود؛ transition روی transform را خاموش می‌کنیم تا با GSAP تداخل نکند.
      $$('.step-link-fill').forEach(function (el) { el.style.transition = 'none'; });

      // مقادیر پایانی صریح‌اند (fromTo)، چون تا پیش از شروع انیمیشن عناصر با CSS پنهان شده‌اند.
      var tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: function () {
          root.classList.remove('js-anim');
          // transform باقی‌ماندهٔ انیمیشن ورود پاک می‌شود تا متن دکمه‌ها روی لایهٔ جداگانه رستر نشود.
          $$('.button').forEach(function (button) {
            button.style.transform = '';
          });
        }
      });

      // دکمهٔ «برگشت به سبد خرید» (بالا-راست): از بالا می‌آید و فلشش از سمت راست سُر می‌خورد.
      tl.fromTo('.back-cart', { y: -14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.42, ease: 'back.out(1.7)', clearProps: 'transform' }, 0)
        .fromTo('.back-cart .button__icon', { x: 12, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.45, clearProps: 'transform' }, '-=0.3')
        .fromTo('.checkout__title', { y: -20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5 }, '-=0.32')
        // رسم خط جداکنندهٔ زیر عنوان سربرگ (از راست، در RTL)
        .fromTo('.checkout__header .separator-fill', { scaleX: 0 }, { scaleX: 1, duration: 0.65, ease: 'power3.inOut', transformOrigin: 'right center' }, '-=0.3')
        .fromTo('.checkout__header .separator-dot', { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.45, ease: 'back.out(2.2)' }, '-=0.25')
        .fromTo('.step-node, .step-label', { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.08, ease: 'back.out(1.6)' }, '-=0.5')
        // پر شدن خط اتصال مراحلِ انجام‌شده/فعلی (از راست، در RTL)
        .fromTo('.step.is-done .step-link-fill, .step.is-current .step-link-fill', { scaleX: 0 }, { scaleX: 1, duration: 0.55, stagger: 0.14, ease: 'power2.inOut', transformOrigin: 'right center' }, '-=0.4')
        .fromTo('.card', { y: 34, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55 }, '-=0.35')
        .fromTo('.success > *, .summary__row', { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.05, clearProps: 'transform,opacity,visibility' }, '-=0.32')
        .add(function () { drawSuccessIcon(); }, '-=0.25')
        .add(function () { animateCounts(doc); }, '-=0.5')
        .fromTo(viewOrderBtn, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, clearProps: 'transform' }, '-=0.3')
        .add(function () { sheen(viewOrderBtn); }, '-=0.1');
    } catch (error) {
      root.classList.remove('js-anim');
      setCountValues(doc);
    }

    startActivePulse();
  }

  /* ------------------------------------------------------------------
     شروع
     ------------------------------------------------------------------ */
  setOrderNumber();
  if (!animate) setCountValues(doc);
  bindBackToCart(backCartBtn);
  bindViewOrder(viewOrderBtn);
  bindStepper();
  runIntro();

  // بازگشت از حافظهٔ مرورگر (bfcache): صفحه را به ظاهر اولیه برمی‌گردانیم.
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) restorePage();
  });
})();
