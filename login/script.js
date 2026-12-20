/* ============================================================
   SAKAW. — ورود و ثبت نام (نمایشی، فقط حافظهٔ محلی مرورگر)
   • ورود: شماره موبایل + رمز عبور برای کسانی که قبلاً ثبت نام کرده‌اند
   • ثبت نام: شماره تماس به‌عنوان شناسهٔ اصلی حساب
   • وضعیت نشست در کلید sakaw-auth ذخیره می‌شود تا هدر سایت
     (منوی آیکون حساب) فهرست کامل را پس از ورود نشان دهد
   ============================================================ */
(() => {
  'use strict';

  const authKey = 'sakaw-auth';
  const usersKey = 'sakaw-users';

  const loginForm = document.querySelector('#login-form');
  const registerForm = document.querySelector('#register-form');
  const loginError = document.querySelector('#login-error');
  const registerError = document.querySelector('#register-error');

  function readJson(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || 'null');
      return value == null ? fallback : value;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  // اگر قبلاً وارد شده، نیازی به این صفحه نیست
  if (readJson(authKey, null)) {
    location.replace('../account/index.html');
    return;
  }

  // ارقام فارسی/عربی → لاتین و حذف جداکننده‌ها
  function normalizePhone(value) {
    return String(value ?? '')
      .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
      .replace(/[\s\-().]+/g, '');
  }

  function faDigits(value) {
    return String(value).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[digit]);
  }

  function showError(element, message) {
    if (!element) return;
    element.textContent = message || '';
    element.hidden = !message;
  }

  function signIn(user) {
    const session = {
      phone: user.phone,
      name: typeof user.name === 'string' ? user.name : '',
      createdAt: new Date().toISOString(),
    };
    if (!writeJson(authKey, session)) {
      showError(registerError, 'ذخیرهٔ حساب در حافظهٔ مرورگر در دسترس نیست؛ مرورگر را بررسی کنید.');
      return;
    }
    // پس از ورود، هدر سایت فهرست کامل حساب را نشان می‌دهد
    location.href = '../account/index.html';
  }

  /* ---------- ورود برای کسانی که قبلاً ثبت نام کرده‌اند ---------- */
  loginForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    showError(loginError, '');

    const phone = normalizePhone(loginForm.elements.phone.value);
    const password = loginForm.elements.password.value;

    if (!/^09\d{9}$/.test(phone)) {
      showError(loginError, 'شماره موبایل معتبر وارد کنید؛ مثال: ۰۹۱۲۳۴۵۶۷۸۹');
      loginForm.elements.phone.focus();
      return;
    }
    if (!password) {
      showError(loginError, 'رمز عبور خود را وارد کنید.');
      loginForm.elements.password.focus();
      return;
    }

    const users = readJson(usersKey, []);
    const user = Array.isArray(users) ? users.find((item) => item && item.phone === phone) : null;

    if (!user) {
      showError(loginError, 'با این شماره ثبت نام نشده‌اید؛ از بخش «ثبت نام با شماره تماس» استفاده کنید.');
      registerForm?.elements.phone.focus();
      return;
    }
    if (user.password !== password) {
      showError(loginError, 'رمز عبور درست نیست؛ دوباره تلاش کنید.');
      loginForm.elements.password.focus();
      loginForm.elements.password.select();
      return;
    }

    signIn(user);
  });

  /* ---------- ثبت نام با شماره تماس ---------- */
  registerForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    showError(registerError, '');

    const name = registerForm.elements.name.value.trim();
    const phone = normalizePhone(registerForm.elements.phone.value);
    const password = registerForm.elements.password.value;
    const password2 = registerForm.elements.password2.value;

    if (!/^09\d{9}$/.test(phone)) {
      showError(registerError, 'شماره تماس معتبر وارد کنید؛ شماره باید با ۰۹ شروع شود و ۱۱ رقم باشد.');
      registerForm.elements.phone.focus();
      return;
    }
    if (password.length < 4) {
      showError(registerError, 'رمز عبور حداقل ۴ کاراکتر باشد.');
      registerForm.elements.password.focus();
      return;
    }
    if (password !== password2) {
      showError(registerError, 'رمز عبور و تکرار آن یکسان نیستند.');
      registerForm.elements.password2.focus();
      registerForm.elements.password2.select();
      return;
    }

    const users = readJson(usersKey, []);
    const list = Array.isArray(users) ? users : [];
    if (list.some((item) => item && item.phone === phone)) {
      showError(registerError, 'این شماره قبلاً ثبت نام شده است؛ وارد حساب شوید.');
      loginForm?.elements.phone.focus();
      return;
    }

    const user = { phone, name, password, createdAt: new Date().toISOString() };
    list.push(user);
    if (!writeJson(usersKey, list)) {
      showError(registerError, 'ذخیرهٔ حساب در حافظهٔ مرورگر در دسترس نیست؛ مرورگر را بررسی کنید.');
      return;
    }

    signIn(user);
  });

  // پیش‌پرکردن شماره در فرم ورود وقتی کاربر از پیام تکرار ثبت‌نام هدایت می‌شود
  registerForm?.elements.phone.addEventListener('blur', () => {
    const phone = normalizePhone(registerForm.elements.phone.value);
    if (!loginForm || loginForm.elements.phone.value) return;
    if (/^09\d{9}$/.test(phone)) loginForm.elements.phone.value = faDigits(phone);
  });
})();
