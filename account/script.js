(() => {
  'use strict';

  const profileStorageKey = 'sakaw-account-profile';
  const preferenceStorageKey = 'sakaw-account-preferences';
  const defaults = {
    fullName: 'امیرحسین رضایی',
    phone: '۰۹۱۲۳۴۵۶۷۸۹',
    nationalId: '۱۲۳۴۵۶۷۸۹۰',
    email: 'a.rezaei@email.com',
  };

  const form = document.querySelector('#account-form');
  const avatarImage = document.querySelector('#profile-avatar');
  const avatarFile = document.querySelector('#avatar-file');
  const toastElement = document.querySelector('#toast');
  const dialog = document.querySelector('#plan-dialog');
  let toastTimer;
  let avatarObjectUrl = '';

  function readStorage(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function showToast(message) {
    toastElement.textContent = message;
    toastElement.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toastElement.hidden = true; }, 3400);
  }

  function setProfile(profile) {
    for (const key of Object.keys(defaults)) {
      const input = form.elements.namedItem(key);
      input.value = typeof profile?.[key] === 'string' ? profile[key] : defaults[key];
    }
    document.querySelector('#profile-name-display').textContent = form.elements.fullName.value;
    document.querySelector('#profile-email-display').textContent = form.elements.email.value;
    avatarImage.alt = `تصویر پروفایل ${form.elements.fullName.value}`;
  }

  setProfile(readStorage(profileStorageKey, defaults));

  const preferences = readStorage(preferenceStorageKey, {}) || {};
  const twoFactor = document.querySelector('#two-factor');
  const notifications = document.querySelector('#notifications');
  if (typeof preferences.twoFactor === 'boolean') twoFactor.checked = preferences.twoFactor;
  if (typeof preferences.notifications === 'boolean') notifications.checked = preferences.notifications;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) {
      form.querySelector(':invalid')?.focus();
      return;
    }

    const profile = Object.fromEntries(new FormData(form));
    setProfile(profile);
    const saved = writeStorage(profileStorageKey, profile);
    showToast(saved
      ? 'تغییرات در همین مرورگر ذخیره شد.'
      : 'ذخیره‌سازی مرورگر در دسترس نیست؛ تغییرات فعلاً فقط روی صفحه اعمال شد.');
  });

  for (const toggle of [twoFactor, notifications]) {
    toggle.addEventListener('change', () => {
      const saved = writeStorage(preferenceStorageKey, {
        twoFactor: twoFactor.checked,
        notifications: notifications.checked,
      });
      if (!saved) showToast('ذخیره تنظیمات در مرورگر در دسترس نیست.');
    });
  }

  document.querySelector('#edit-avatar').addEventListener('click', () => avatarFile.click());
  avatarFile.addEventListener('change', () => {
    const file = avatarFile.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('لطفاً یک فایل تصویری انتخاب کنید.');
      avatarFile.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('حجم تصویر باید کمتر از ۵ مگابایت باشد.');
      avatarFile.value = '';
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    const previousUrl = avatarObjectUrl;
    avatarImage.addEventListener('load', () => {
      if (previousUrl) URL.revokeObjectURL(previousUrl);
      avatarObjectUrl = nextUrl;
      showToast('تصویر پروفایل برای این نشست به‌روزرسانی شد.');
    }, { once: true });
    avatarImage.addEventListener('error', () => {
      URL.revokeObjectURL(nextUrl);
      showToast('بارگذاری تصویر انجام نشد. لطفاً فایل دیگری را امتحان کنید.');
    }, { once: true });
    avatarImage.src = nextUrl;
    avatarFile.value = '';
  });

  document.querySelector('#upgrade-plan').addEventListener('click', () => {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  });
  document.querySelectorAll('[data-close-dialog]').forEach((button) => {
    button.addEventListener('click', () => {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    });
  });
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  });

  const navLinks = [...document.querySelectorAll('[data-nav-link]')];
  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.forEach((item) => {
        item.classList.remove('is-active');
        item.removeAttribute('aria-current');
      });
      link.classList.add('is-active');
      link.setAttribute('aria-current', 'page');
    });
  });
})();
