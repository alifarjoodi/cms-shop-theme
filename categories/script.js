// صفحهٔ دسته‌بندی‌ها — شمارش محصولات هر دسته از کاتالوگ مشترک + نشان سبد خرید
(() => {
  'use strict';

  const items = Array.isArray(window.SAKAW_PRODUCTS) ? window.SAKAW_PRODUCTS : [];
  const number = new Intl.NumberFormat('fa-IR');
  const setCount = (el, count) => {
    el.textContent = `${number.format(count)} محصول`;
  };

  // شمارش هر ردیف لیست از روی داده‌های مشترک محصولات
  if (items.length) {
    document.querySelectorAll('[data-count]').forEach((el) => {
      let count = items.length;
      if (el.dataset.audience) count = items.filter((item) => item.audience === el.dataset.audience).length;
      else if (el.dataset.type) count = items.filter((item) => item.type === el.dataset.type).length;
      setCount(el, count);
    });
  }

  // نشان تعداد اقلام سبد خرید (همان کلید حافظهٔ مشترک فروشگاه)
  const byId = new Set(items.map((item) => item.id));
  const badges = document.querySelectorAll('[data-cart-count]');
  if (!badges.length) return;

  let qty = 0;
  try {
    const saved = JSON.parse(localStorage.getItem('sakaw-cart') || '[]');
    if (Array.isArray(saved)) {
      qty = saved
        .filter((line) => line && byId.has(line.id))
        .reduce((sum, line) => sum + (Number(line.qty) || 0), 0);
    }
  } catch { /* حافظه اختیاری است */ }

  badges.forEach((badge) => {
    badge.textContent = number.format(qty);
    badge.hidden = qty === 0;
  });
})();
