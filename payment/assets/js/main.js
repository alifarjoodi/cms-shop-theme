/* ==========================================================================
   صفحه پرداخت — انیمیشن‌ها و تعاملات با GSAP
   ========================================================================== */
(() => {
  'use strict';

  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  /* اعداد فارسی با جداکننده‌ی هزارگان */
  const faDigits = (n) => Math.round(n).toLocaleString('fa-IR');

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined';

  /* اعلام وضعیت برای صفحه‌خوان‌ها (بازگشت از نوار مراحل) */
  const liveRegion = $('#live-region');
  const announce = (text) => { if (liveRegion) liveRegion.textContent = text; };

  /* تا وقتی مقصد بعدی باز نشده، از چندباره کلیک‌شدن و تداخل انیمیشن‌ها جلوگیری می‌کند. */
  let leaving = false;

  /* ---------- مقداردهی مبالغ (حتی بدون JS هم مقادیر درست در HTML هستند) ---------- */
  $$('[data-count]').forEach((el) => {
    el.textContent = faDigits(Number(el.dataset.count));
  });

  /* وضعیت انتخاب مستقل از بارگذاری کتابخانه‌ی انیمیشن است. */
  const radios = $$('input[name="pay-method"]');
  const syncSelection = () => {
    radios.forEach((input) => {
      input.closest('.pay-option').classList.toggle('selected', input.checked);
    });
  };
  radios.forEach((input) => input.addEventListener('change', () => {
    syncSelection();
    if (!hasGsap || prefersReduced) return;
    const option = input.closest('.pay-option');
    gsap.fromTo(option,
      { scale: 0.975 },
      { scale: 1, duration: 0.7, ease: 'elastic.out(1.1, 0.5)', overwrite: true }
    );
  }));
  syncSelection();

  /* ---------- دکمهٔ «برگشت به سبد خرید» — shadcn Button + انیمیشن GSAP ---------- */
  const animate = hasGsap && !prefersReduced;

  /* ---------- خروج از صفحه (مراحل نوار راهنما) ----------
     ابتدا محتوای صفحه نرم محو می‌شود و بعد به مقصد می‌رویم؛ اگر مرورگر
     تاریخچه‌ای برای بازگشت نداشته باشد، صفحه به حالت اول برمی‌گردد. */
  function restorePage() {
    leaving = false;
    if (!animate) return;
    gsap.to('.page > *:not(.sr-only)', {
      autoAlpha: 1,
      y: 0,
      duration: 0.4,
      ease: 'power2.out',
      clearProps: 'transform',
    });
    gsap.to('.button__icon, .button__label', {
      autoAlpha: 1,
      x: 0,
      duration: 0.4,
      ease: 'power2.out',
      clearProps: 'transform',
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

    gsap.to('.page > *:not(.sr-only)', {
      y: -12,
      autoAlpha: 0,
      duration: 0.26,
      ease: 'power2.in',
      stagger: 0.03,
      onComplete: go,
    });
  }

  function sheen(button) {
    if (!animate || !button) return;
    const el = $('.button__sheen', button);
    if (!el) return;
    gsap.fromTo(el, { x: 0, xPercent: 130, skewX: -18 }, { x: 0, xPercent: -260, skewX: -18, duration: 0.9, ease: 'power2.inOut', overwrite: true });
  }

  function bindBackToCart(button) {
    if (!button) return;

    const icon = $('.button__icon', button);
    const label = $('.button__label', button);
    let navigating = false;

    function arrowTo(x, duration, ease) {
      if (!animate || !icon) return;
      gsap.to(icon, { x, duration, ease, overwrite: 'auto' });
    }

    // هاور: دکمه کمی بزرگ می‌شود و فلش در جهت بازگشت (راست، در RTL) جلو می‌رود.
    button.addEventListener('mouseenter', () => {
      if (!animate || navigating) return;
      gsap.to(button, { scale: 1.03, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
      arrowTo(4, 0.3, 'power2.out');
      sheen(button);
    });

    button.addEventListener('mouseleave', () => {
      if (!animate || navigating) return;
      gsap.to(button, { scale: 1, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
      arrowTo(0, 0.35, 'power3.out');
    });

    // فوکوس با کیبورد هم همان حرکت فلش را نشان می‌دهد.
    button.addEventListener('focus', () => {
      if (!animate || navigating) return;
      arrowTo(4, 0.3, 'power2.out');
    });

    button.addEventListener('blur', () => {
      if (!animate || navigating) return;
      arrowTo(0, 0.35, 'power3.out');
    });

    button.addEventListener('pointerdown', () => {
      if (!animate || navigating) return;
      gsap.to(button, { scale: 0.96, duration: 0.1, ease: 'power2.out', overwrite: 'auto' });
      arrowTo(8, 0.12, 'power2.out');
    });

    function goBack() {
      const cartUrl = button.getAttribute('data-cart-url');
      if (cartUrl) {
        window.location.href = cartUrl;
        return;
      }
      if (window.history.length > 1) {
        window.history.back();
        return;
      }
      // در نمایش مستقل و بدون تاریخچه، دکمه به حالت اول برمی‌گردد.
      navigating = false;
      leaving = false;
      if (animate) {
        gsap.to(button, { scale: 1, autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out', overwrite: 'auto' });
        gsap.to(label, { x: 0, autoAlpha: 1, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
        gsap.fromTo(icon, { x: 14, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.45, ease: 'back.out(2)', overwrite: 'auto' });
      }
    }

    button.addEventListener('click', (event) => {
      if (navigating || leaving) {
        event.preventDefault();
        return;
      }
      navigating = true;
      leaving = true;

      if (!animate) {
        goBack();
        return;
      }

      // خروج: فلش در جهت بازگشت می‌رود، سپس کل دکمه بالا محو می‌شود.
      gsap.timeline({ onComplete: goBack })
        .to(icon, { x: 18, autoAlpha: 0, duration: 0.24, ease: 'power2.in' }, 0)
        .to(label, { x: 6, autoAlpha: 0, duration: 0.22, ease: 'power2.in' }, 0.02)
        .to(button, { scale: 0.94, y: -6, duration: 0.24, ease: 'power2.in' }, 0.04)
        .to(button, { autoAlpha: 0, duration: 0.2, ease: 'power1.in' }, 0.24);
    });
  }

  bindBackToCart($('[data-back-to-cart]'));

  /* ---------- نوار مراحل: مرحله‌های انجام‌شده به صفحهٔ گذشته برمی‌گردند ---------- */
  function bindStepper() {
    $$('[data-step-target]').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        if (leaving) return;

        const label = $('.step-label', button);
        const name = label ? label.textContent.trim() : '';
        const url = button.getAttribute('data-step-url') || '';

        if (name) announce('بازگشت به مرحلهٔ ' + name);
        leavePage(url);
      });
    });
  }

  bindStepper();

  /* بازگشت از حافظهٔ مرورگر (bfcache): صفحه را به ظاهر اولیه برمی‌گردانیم. */
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) restorePage();
  });

  /* اگر GSAP در دسترس نیست یا کاربر کاهش انیمیشن را ترجیح می‌دهد: حالت نهایی ثابت */
  if (!hasGsap || prefersReduced) return;

  gsap.defaults({ ease: 'power3.out' });

  /* ---------- اورب‌های پس‌زمینه: شنور آرام و بی‌پایان ---------- */
  gsap.to('.orb-1', {
    x: 70, y: 50, scale: 1.15,
    duration: 16, yoyo: true, repeat: -1, ease: 'sine.inOut',
  });
  gsap.to('.orb-2', {
    x: -60, y: -40, scale: 1.1,
    duration: 20, yoyo: true, repeat: -1, ease: 'sine.inOut',
  });

  /* ---------- تایم‌لاین ورود صفحه ---------- */
  // پر شدن خط‌های مراحل با GSAP انجام می‌شود؛ transition روی transform را خاموش می‌کنیم تا با GSAP تداخل نکند.
  $$('.step-link-fill').forEach((el) => { el.style.transition = 'none'; });

  const tl = gsap.timeline({ delay: 0.1 });

  // دکمهٔ «برگشت به سبد خرید»: از بالا می‌آید و فلشش از سمت راست (جهت بازگشت در RTL) سُر می‌خورد.
  tl.fromTo('.back-cart',
    { y: -14, autoAlpha: 0 },
    { y: 0, autoAlpha: 1, duration: 0.42, ease: 'back.out(1.7)' }
  )
    .fromTo('.back-cart .button__icon',
      { x: 12, autoAlpha: 0 },
      { x: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out' },
      '-=0.3'
    )
    .from('.site-header .title, .site-header .subtitle', {
      y: 26, autoAlpha: 0, duration: 0.7, stagger: 0.12,
    }, 0)
    /* رسم خط زیر عنوان سربرگ (از راست، در RTL) + ظاهر شدن نقطه‌ی انتهای خط */
    .fromTo('.site-header .separator-fill', {
      scaleX: 0,
    }, {
      scaleX: 1, duration: 0.65, ease: 'power3.inOut',
      transformOrigin: 'right center',
    }, 0.35)
    .fromTo('.site-header .separator-dot', {
      scale: 0, autoAlpha: 0,
    }, {
      scale: 1, autoAlpha: 1, duration: 0.45, ease: 'back.out(2.2)',
    }, 0.85)
    .fromTo('.step-node, .step-label', {
      y: 18, autoAlpha: 0,
    }, {
      y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.08, ease: 'back.out(1.6)',
    }, 0.2)
    /* پر شدن تدریجی خط مراحلِ انجام‌شده (از راست، در RTL) */
    .fromTo('.step.is-done .step-link-fill, .step.is-current .step-link-fill', {
      scaleX: 0,
    }, {
      scaleX: 1, duration: 0.55, stagger: 0.14, ease: 'power2.inOut',
      transformOrigin: 'right center',
    }, 0.45)
    .from('.card', {
      y: 36, autoAlpha: 0, duration: 0.75, stagger: 0.16,
    }, 0.55)
    /* رسم خط زیر عنوان هر کارت (از راست، در RTL) + نقطه‌ی انتهای خط */
    .fromTo('.card .separator-fill', {
      scaleX: 0,
    }, {
      scaleX: 1, duration: 0.6, stagger: 0.18, ease: 'power3.inOut',
      transformOrigin: 'right center',
    }, 0.95)
    .fromTo('.card .separator-dot', {
      scale: 0, autoAlpha: 0,
    }, {
      scale: 1, autoAlpha: 1, duration: 0.4, stagger: 0.18, ease: 'back.out(2.2)',
    }, 1.35)
    .from('.pay-option', {
      y: 22, autoAlpha: 0, duration: 0.55, stagger: 0.09,
    }, 1.05)
    .from('.pay-btn-wrap', {
      y: 26, autoAlpha: 0, duration: 0.6,
    }, 1.5);

  /* ---------- شمارش مبالغ ---------- */
  $$('[data-count]').forEach((el, i) => {
    const target = Number(el.dataset.count);
    const state = { v: 0 };
    gsap.to(state, {
      v: target,
      duration: 1.5,
      delay: 0.7 + i * 0.1,
      ease: 'power2.out',
      onUpdate: () => { el.textContent = faDigits(state.v); },
    });
  });

  /* ---------- نبض مرحله‌ی فعال ---------- */
  const activeCircle = $('.step.is-current .step-circle');
  if (activeCircle) {
    gsap.to(activeCircle, {
      boxShadow: '0 0 0 10px rgba(99,102,241,.08), 0 12px 40px rgba(99,102,241,.6)',
      duration: 1.5,
      delay: 1.8,
      yoyo: true,
      repeat: -1,
      ease: 'sine.inOut',
    });
  }

  /* ---------- درخشش آرام دکمه پرداخت ---------- */
  const payBtn = $('#payBtn');
  gsap.to(payBtn, {
    boxShadow: '0 18px 46px -8px rgba(99,102,241,.75), inset 0 1px 0 rgba(255,255,255,.22)',
    duration: 1.8,
    delay: 2,
    yoyo: true,
    repeat: -1,
    ease: 'sine.inOut',
  });

})();
