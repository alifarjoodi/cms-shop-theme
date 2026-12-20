/* ============================================================
   SAKAW. — ثبت نام با شماره تماس (نمایشی، فقط حافظهٔ محلی مرورگر)
   • ثبت نام: شماره تماس به‌عنوان شناسهٔ اصلی حساب
   • وضعیت نشست در کلید sakaw-auth ذخیره می‌شود تا هدر سایت
     (منوی آیکون حساب) فهرست کامل را پس از ورود نشان دهد
   ============================================================ */
(() => {
  'use strict';

  const authKey = 'sakaw-auth';
  const usersKey = 'sakaw-users';

  const registerForm = document.querySelector('#register-form');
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
    const existing = list.find((item) => item && item.phone === phone);
    if (existing) {
      // فرم ورود حذف شده؛ اگر شماره قبلاً ثبت شده و رمز درست باشد، همان‌جا وارد می‌شویم
      if (existing.password === password) {
        signIn(existing);
        return;
      }
      showError(registerError, 'این شماره قبلاً ثبت نام شده است؛ رمز عبور درست را وارد کنید.');
      registerForm.elements.password.focus();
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
})();
