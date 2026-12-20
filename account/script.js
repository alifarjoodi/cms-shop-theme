(() => {
  'use strict';

  const profileStorageKey = 'sakaw-account-profile';
  const preferenceStorageKey = 'sakaw-account-preferences';
  const authStorageKey = 'sakaw-auth';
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
    if (!toastElement) return;
    toastElement.textContent = message;
    toastElement.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toastElement.hidden = true; }, 3200);
  }

  function setProfile(profile) {
    if (!form) return;
    for (const key of Object.keys(defaults)) {
      const input = form.elements.namedItem(key);
      if (!input) continue;
      input.value = typeof profile?.[key] === 'string' ? profile[key] : defaults[key];
    }
    const nameDisplay = document.querySelector('#profile-name-display');
    const emailDisplay = document.querySelector('#profile-email-display');
    if (nameDisplay) nameDisplay.textContent = form.elements.fullName.value;
    if (emailDisplay) emailDisplay.textContent = form.elements.email.value;
    if (avatarImage) avatarImage.alt = `تصویر پروفایل ${form.elements.fullName.value}`;
  }

  if (form) {
    // اگر کاربر از صفحهٔ ورود/ثبت‌نام وارد شده، نام و شمارهٔ نشست
    // به‌عنوان پیش‌فرض نمایش داده می‌شود (مگر پروفایل قبلاً ذخیره شده باشد)
    const session = readStorage(authStorageKey, null);
    if (session && typeof session === 'object') {
      const faDigits = (value) => String(value).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[digit]);
      if (typeof session.name === 'string' && session.name.trim()) defaults.fullName = session.name.trim();
      if (typeof session.phone === 'string' && session.phone) defaults.phone = faDigits(session.phone);
    }
    setProfile(readStorage(profileStorageKey, defaults));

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
  }

  const twoFactor = document.querySelector('#two-factor');
  const notifications = document.querySelector('#notifications');
  const preferences = readStorage(preferenceStorageKey, {}) || {};
  if (twoFactor && typeof preferences.twoFactor === 'boolean') twoFactor.checked = preferences.twoFactor;
  if (notifications && typeof preferences.notifications === 'boolean') notifications.checked = preferences.notifications;

  for (const toggle of [twoFactor, notifications]) {
    if (!toggle) continue;
    toggle.addEventListener('change', () => {
      const saved = writeStorage(preferenceStorageKey, {
        twoFactor: twoFactor ? twoFactor.checked : true,
        notifications: notifications ? notifications.checked : false,
      });
      if (!saved) showToast('ذخیره تنظیمات در مرورگر در دسترس نیست.');
    });
  }

  const editAvatarBtn = document.querySelector('#edit-avatar');
  if (editAvatarBtn && avatarFile && avatarImage) {
    editAvatarBtn.addEventListener('click', () => avatarFile.click());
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
  }

  // خروج از حساب: پاک‌کردن نشست و بازگشت به فروشگاه؛ آیکون حساب
  // در هدر دوباره تک‌آیتم «ثبت نام / ورود به حساب کاربری» را نشان می‌دهد
  document.querySelector('[data-logout]')?.addEventListener('click', (event) => {
    event.preventDefault();
    try { localStorage.removeItem(authStorageKey); } catch { /* حافظهٔ محلی اختیاری است */ }
    location.href = '../index.html';
  });

  const navLinks = [...document.querySelectorAll('[data-nav-link]')];
  const accountNav = document.querySelector('.account-nav');
  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  // در موبایل نوار ناوبری افقی اسکرول می‌شود؛ آیتم فعال باید وسط نوار دیده شود.
  function centerNavLink(link, smooth = true) {
    if (!accountNav || !link) return;
    if (accountNav.scrollWidth <= accountNav.clientWidth + 1) return;
    const linkRect = link.getBoundingClientRect();
    const navRect = accountNav.getBoundingClientRect();
    const delta = (linkRect.left + linkRect.width / 2) - (navRect.left + navRect.width / 2);
    if (Math.abs(delta) < 2) return;
    accountNav.scrollBy({
      left: delta,
      behavior: smooth && !reduceMotionQuery.matches ? 'smooth' : 'auto',
    });
  }

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.forEach((item) => {
        item.classList.remove('is-active');
        item.removeAttribute('aria-current');
      });
      link.classList.add('is-active');
      link.setAttribute('aria-current', 'page');
      centerNavLink(link);
    });
  });

  function initActiveNavLink() {
    const activeLink = navLinks.find((link) => link.classList.contains('is-active'));
    if (activeLink) centerNavLink(activeLink, false);
  }

  window.addEventListener('resize', () => {
    const activeLink = navLinks.find((link) => link.classList.contains('is-active'));
    if (activeLink) centerNavLink(activeLink, false);
  }, { passive: true });

  function init() {
    window.requestAnimationFrame(initActiveNavLink);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
