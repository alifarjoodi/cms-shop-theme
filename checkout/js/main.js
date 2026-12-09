/*!
 * تسویه حساب — اعتبارسنجی فرم، خلاصهٔ سبد و انیمیشن‌های ورود
 * پرداخت و تأیید در صفحه‌های مستقل ../payment/ و ../confirmation/ انجام می‌شوند.
 */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var gsap = window.gsap;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var animate = !!gsap && !reducedMotion;

  var CURRENT_STEP = 2;
  var TOTAL_STEPS = 4;
  var form = $('#checkout-form');
  var panel = $('.step-panel[data-step="2"]');
  var continueBtn = $('#continue-btn');
  var backCartBtn = $('[data-back-to-cart]');
  var liveRegion = $('#step-live');
  var locationSuggest = window.LocationSuggest;
  var busy = false;
  var activePulse = null;
  var leaving = false;

  function $(selector, context) {
    return (context || doc).querySelector(selector);
  }

  function $$(selector, context) {
    return Array.prototype.slice.call((context || doc).querySelectorAll(selector));
  }

  function toEnglishDigits(value) {
    return String(value == null ? '' : value)
      .replace(/[۰-۹]/g, function (digit) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit); })
      .replace(/[٠-٩]/g, function (digit) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(digit); });
  }

  function toPersianDigits(value) {
    return String(value).replace(/\d/g, function (digit) { return '۰۱۲۳۴۵۶۷۸۹'.charAt(digit); });
  }

  function faDigits(value) {
    return Math.round(value).toLocaleString('fa-IR');
  }

  function setCountValues(scope) {
    $$('[data-count]', scope || doc).forEach(function (element) {
      element.textContent = faDigits(Number(element.getAttribute('data-count')) || 0);
    });
  }

  function animateCounts(scope) {
    if (!animate) {
      setCountValues(scope);
      return;
    }

    $$('[data-count]', scope || doc).forEach(function (element, index) {
      var target = Number(element.getAttribute('data-count')) || 0;
      var state = { value: 0 };
      gsap.to(state, {
        value: target,
        duration: 1.2,
        delay: 0.15 + index * 0.1,
        ease: 'power2.out',
        onUpdate: function () { element.textContent = faDigits(state.value); },
        onComplete: function () { element.textContent = faDigits(target); }
      });
    });
  }

  function drawSeparators(scope, timeline, position, dotPosition) {
    var fills = $$('.separator-fill', scope);
    var dots = $$('.separator-dot', scope);

    if (fills.length) {
      timeline.fromTo(fills,
        { scaleX: 0 },
        { scaleX: 1, duration: 0.6, stagger: 0.12, ease: 'power3.inOut', transformOrigin: 'right center' },
        position);
    }
    if (dots.length) {
      timeline.fromTo(dots,
        { scale: 0, autoAlpha: 0 },
        { scale: 1, autoAlpha: 1, duration: 0.4, stagger: 0.12, ease: 'back.out(2.2)' },
        dotPosition);
    }
  }

  function startActivePulse() {
    if (activePulse) {
      activePulse.kill();
      activePulse = null;
    }
    if (!animate) return;

    var circle = $('.step.is-current .step-circle');
    if (!circle) return;
    activePulse = gsap.to(circle, {
      boxShadow: '0 0 0 10px rgba(99, 102, 241, 0.08), 0 12px 40px rgba(99, 102, 241, 0.6)',
      duration: 1.5,
      yoyo: true,
      repeat: -1,
      ease: 'sine.inOut'
    });
  }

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

  function say(text) {
    if (liveRegion) liveRegion.textContent = text;
  }

  /* ------------------------------------------------------------------
     بازگشت به صفحهٔ قبلی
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
  }

  function leavePage(url) {
    if (leaving) return;
    if (!url && window.history.length <= 1) {
      say('برای بازگشت به مرحله‌های قبل، از صفحهٔ قبلی وارد شوید.');
      return;
    }

    leaving = true;
    function go() {
      if (url) window.location.href = url;
      else if (window.history.length > 1) window.history.back();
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

  function bindStepper() {
    var stepper = $('.stepper');
    if (!stepper) return;

    stepper.addEventListener('click', function (event) {
      var button = event.target.closest ? event.target.closest('[data-step-target]') : null;
      if (!button || !stepper.contains(button)) return;
      event.preventDefault();

      if (leaving || busy) return;
      var target = Number(button.getAttribute('data-step-target'));
      if (target !== 1 || target >= CURRENT_STEP) return;

      var label = $('.step-label', button);
      if (label) say('بازگشت به مرحلهٔ ' + label.textContent.trim());
      leavePage(button.getAttribute('data-step-url') || '');
    });
  }

  /* ------------------------------------------------------------------
     انیمیشن ورود
     ------------------------------------------------------------------ */
  function runIntro() {
    startOrbs();

    if (!animate) {
      root.classList.remove('js-anim');
      setCountValues(doc);
      return;
    }

    try {
      var timeline = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: function () { root.classList.remove('js-anim'); }
      });

      timeline
        .fromTo('.back-cart', { y: -14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.42, ease: 'back.out(1.7)' })
        .fromTo('.back-cart .button__icon', { x: 12, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out' }, '-=0.3')
        .fromTo('.checkout__title', { y: -20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5 }, '-=0.32')
        .fromTo('.checkout__subtitle', { y: -12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.08 }, '-=0.38')
        .fromTo('.checkout__header .separator-fill', { scaleX: 0 }, { scaleX: 1, duration: 0.65, ease: 'power3.inOut', transformOrigin: 'right center' }, '-=0.3')
        .fromTo('.checkout__header .separator-dot', { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.45, ease: 'back.out(2.2)' }, '-=0.25')
        .fromTo('.step-node, .step-label', { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.08, ease: 'back.out(1.6)' }, '-=0.5')
        .fromTo('.step.is-done .step-link-fill, .step.is-current .step-link-fill', { scaleX: 0 }, { scaleX: 1, duration: 0.55, stagger: 0.14, ease: 'power2.inOut', transformOrigin: 'right center' }, '-=0.4')
        .fromTo('.step-panel[data-step="2"] .card', { y: 34, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55, stagger: 0.12 }, '-=0.35')
        .fromTo('.step-panel[data-step="2"] .field', { x: 22, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.4, stagger: 0.035 }, '-=0.37');

      drawSeparators(panel, timeline, '-=0.4', '-=0.35');
      timeline
        .fromTo('.checkout-item', { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35, stagger: 0.05 }, '-=0.3')
        .fromTo('#continue-btn', { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45 }, '-=0.25')
        .add(function () {
          animateCounts($('#checkout-summary-title').closest('.card'));
          sheen(continueBtn);
        }, '-=0.15');
    } catch (error) {
      root.classList.remove('js-anim');
      setCountValues(doc);
    }

    startActivePulse();
  }

  /* ------------------------------------------------------------------
     دکمه‌ها
     ------------------------------------------------------------------ */
  function sheen(button) {
    if (!animate || !button) return;
    var element = $('.button__sheen', button);
    if (!element) return;
    gsap.fromTo(element, { xPercent: 130 }, { xPercent: -260, duration: 0.9, ease: 'power2.inOut', overwrite: true });
  }

  function bindButton(button) {
    if (!animate || !button) return;

    button.addEventListener('mouseenter', function () {
      gsap.to(button, { scale: 1.015, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
      sheen(button);
    });
    button.addEventListener('mouseleave', function () {
      gsap.to(button, { scale: 1, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
    });
    button.addEventListener('pointerdown', function () {
      gsap.to(button, { scale: 0.985, duration: 0.08, ease: 'power2.out', overwrite: 'auto' });
    });
    button.addEventListener('pointerup', function () {
      gsap.to(button, { scale: 1.015, duration: 0.25, ease: 'back.out(2)', overwrite: 'auto' });
    });
  }

  function bindBackToCart(button) {
    if (!button) return;

    var icon = $('.button__icon', button);
    var label = $('.button__label', button);
    var navigating = false;

    function arrowTo(x, duration, ease) {
      if (!animate || !icon) return;
      gsap.to(icon, { x: x, duration: duration, ease: ease, overwrite: 'auto' });
    }

    button.addEventListener('mouseenter', function () {
      if (!animate || navigating) return;
      gsap.to(button, { scale: 1.03, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
      arrowTo(4, 0.3, 'power2.out');
      sheen(button);
    });
    button.addEventListener('mouseleave', function () {
      if (!animate || navigating) return;
      gsap.to(button, { scale: 1, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
      arrowTo(0, 0.35, 'power3.out');
    });
    button.addEventListener('focus', function () {
      if (!animate || navigating) return;
      arrowTo(4, 0.3, 'power2.out');
    });
    button.addEventListener('blur', function () {
      if (!animate || navigating) return;
      arrowTo(0, 0.35, 'power3.out');
    });
    button.addEventListener('pointerdown', function () {
      if (!animate || navigating) return;
      gsap.to(button, { scale: 0.96, duration: 0.1, ease: 'power2.out', overwrite: 'auto' });
      arrowTo(8, 0.12, 'power2.out');
    });

    function goBack() {
      var cartUrl = button.getAttribute('data-cart-url');
      if (cartUrl) {
        window.location.href = cartUrl;
        return;
      }
      if (window.history.length > 1) {
        window.history.back();
        return;
      }
      navigating = false;
      leaving = false;
    }

    button.addEventListener('click', function (event) {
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

      gsap.timeline({ onComplete: goBack })
        .to(icon, { x: 18, autoAlpha: 0, duration: 0.24, ease: 'power2.in' }, 0)
        .to(label, { x: 6, autoAlpha: 0, duration: 0.22, ease: 'power2.in' }, 0.02)
        .to(button, { scale: 0.94, y: -6, duration: 0.24, ease: 'power2.in' }, 0.04)
        .to(button, { autoAlpha: 0, duration: 0.2, ease: 'power1.in' }, 0.24);
    });
  }

  /* ------------------------------------------------------------------
     اعتبارسنجی فرم
     ------------------------------------------------------------------ */
  var validators = {
    firstName: function (value) { return value.length >= 2 ? '' : 'لطفاً نام را وارد کنید'; },
    lastName: function (value) { return value.length >= 2 ? '' : 'لطفاً نام خانوادگی را وارد کنید'; },
    phone: function (value) {
      if (!value) return 'لطفاً شماره تلفن را وارد کنید';
      return /^09\d{9}$/.test(value) ? '' : 'شماره تلفن باید ۱۱ رقم باشد و با ۰۹ شروع شود';
    },
    province: function (value) {
      if (!value) return 'لطفاً استان را وارد کنید';
      return !locationSuggest || locationSuggest.isProvince(value) ? '' : 'لطفاً استان را از فهرست پیشنهادها انتخاب کنید';
    },
    city: function (value) {
      if (!value) return 'لطفاً شهر را وارد کنید';
      var province = $('#province').value.trim();
      return !locationSuggest || locationSuggest.isCity(value, province) ? '' : 'لطفاً شهر را از فهرست پیشنهادها انتخاب کنید';
    },
    address: function (value) { return value.length >= 4 ? '' : 'لطفاً آدرس را وارد کنید'; },
    postalCode: function (value) {
      if (!value) return 'لطفاً کد پستی را وارد کنید';
      return /^\d{10}$/.test(value) ? '' : 'کد پستی باید ۱۰ رقم باشد';
    }
  };

  function validateField(input) {
    var validate = validators[input.name];
    if (!validate) return true;

    var value = input.value.trim();
    if (input.hasAttribute('data-numeric')) {
      value = toEnglishDigits(value).replace(/\D/g, '');
      input.value = value;
    }

    var message = validate(value);
    var error = doc.getElementById(input.id + '-error');
    if (!error) return !message;

    if (message) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', error.id);
      if (error.textContent !== message) {
        error.textContent = message;
        if (animate) {
          gsap.fromTo(error, { opacity: 0, x: 8 }, { opacity: 1, x: 0, duration: 0.3, ease: 'power2.out', overwrite: true });
        }
      }
      return false;
    }

    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
    error.textContent = '';
    return true;
  }

  function clearFieldError(input) {
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
    var error = doc.getElementById(input.id + '-error');
    if (error) error.textContent = '';
  }

  function shake(element) {
    if (!animate) return;
    gsap.fromTo(element, { x: -8 }, { x: 0, duration: 0.55, ease: 'elastic.out(1.2, 0.3)', overwrite: true });
  }

  function normalizeNumericInput(input) {
    if (!input || !input.hasAttribute('data-numeric')) return;
    var max = input.maxLength > 0 ? input.maxLength : 20;
    var clean = toEnglishDigits(input.value).replace(/\D/g, '').slice(0, max);
    if (clean !== input.value) input.value = clean;
  }

  /* ------------------------------------------------------------------
     رویدادها
     ------------------------------------------------------------------ */
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (busy) return;

    if (!window.ShopFlow || !window.ShopFlow.lines || !window.ShopFlow.lines.length) {
      window.location.assign('../shop/index.html?cart=1');
      return;
    }

    var invalid = $$('.input', panel).filter(function (input) {
      return !input.disabled && !validateField(input);
    });

    if (invalid.length) {
      invalid.forEach(shake);
      invalid[0].focus({ preventScroll: true });
      invalid[0].scrollIntoView({ behavior: animate ? 'smooth' : 'auto', block: 'center' });
      return;
    }

    busy = true;
    continueBtn.disabled = true;
    continueBtn.classList.add('is-loading');
    var label = $('.button__label', continueBtn);
    if (label) label.textContent = continueBtn.getAttribute('data-loading-text') || 'در حال بررسی…';

    try { window.ShopFlow.markValidated(); } catch (error) { /* حافظه در دسترس نبود؛ ادامه مسدود نمی‌شود. */ }
    window.location.assign('../payment/index.html');
  });

  form.addEventListener('input', function (event) {
    var input = event.target;
    if (!input.classList || !input.classList.contains('input')) return;
    normalizeNumericInput(input);
    if (input.getAttribute('aria-invalid') === 'true') validateField(input);
  });

  form.addEventListener('change', function (event) {
    var input = event.target;
    if (!input.classList || !input.classList.contains('input')) return;
    normalizeNumericInput(input);
    if (input.getAttribute('aria-invalid') === 'true') validateField(input);
  });

  form.addEventListener('focusin', function (event) {
    var input = event.target.closest ? event.target.closest('.input') : null;
    if (!input || !animate) return;
    var label = $('.label', input.closest('.field'));
    if (label) gsap.to(label, { color: '#a5b4fc', duration: 0.25, overwrite: 'auto' });
  });

  form.addEventListener('focusout', function (event) {
    var input = event.target.closest ? event.target.closest('.input') : null;
    if (!input || !animate) return;
    var label = $('.label', input.closest('.field'));
    if (label) gsap.to(label, { color: '#ffffff', duration: 0.3, overwrite: 'auto' });
  });

  window.addEventListener('pageshow', function (event) {
    if (event.persisted) restorePage();
  });

  /* ------------------------------------------------------------------
     شروع
     ------------------------------------------------------------------ */
  bindButton(continueBtn);
  bindBackToCart(backCartBtn);
  bindStepper();

  if (locationSuggest) {
    locationSuggest.init({
      onChange: function (input) {
        if (input.getAttribute('aria-invalid') === 'true') validateField(input);
      },
      clearError: clearFieldError
    });
  }

  setCountValues(doc);
  if (window.ShopFlow && window.ShopFlow.lines && window.ShopFlow.lines.length) {
    continueBtn.disabled = false;
  }

  say('مرحلهٔ ' + toPersianDigits(CURRENT_STEP) + ' از ' + toPersianDigits(TOTAL_STEPS) + ': اطلاعات');

  var fontsReady = doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve();
  Promise.race([
    fontsReady,
    new Promise(function (resolve) { window.setTimeout(resolve, 600); })
  ]).then(runIntro, runIntro);
})();
