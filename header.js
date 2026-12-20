/* ============================================================
   SAKAW. — رفتار هدر یکپارچهٔ تمام صفحه‌ها
   • منوی موبایل و منوهای کشویی «سفارشی» و «حساب کاربری»
   • باز/بسته شدن سرچ بار دقیقاً زیر آیکون جستجو
   • نتایج زنده از کاتالوگ مشترک محصولات + رفتن به آرشیو با ?q=
   • منوی حساب کاربری (علاقه مندی ها / حساب کاربری / سفارش ها)، سبد خرید و نشان تعداد اقلام سبد
   ============================================================ */
(() => {
  'use strict';

  function init() {
    const header = document.querySelector('.gh-header');
    if (!header) return;

    const base = header.dataset.base || '';
    const number = new Intl.NumberFormat('fa-IR');

    // مسیر صفحه زیر نشان برند؛ دسته‌های انتخاب‌شده از پارامترهای آرشیو خوانده می‌شوند.
    const pageTrail = document.createElement('nav');
    pageTrail.className = 'gh-breadcrumbs';
    pageTrail.setAttribute('aria-label', 'مسیر صفحه');
    const trailItems = [{ label: 'خانه', href: `${base}index.html` }];
    const path = location.pathname;
    const params = new URLSearchParams(location.search);
    const labels = window.SAKAW_LABELS || {};
    const addTrail = (label, href) => trailItems.push({ label, href });
    if (/\/shop\/product\.html$/.test(path)) {
      addTrail('محصولات', `${base}shop/index.html`);
      const product = (window.SAKAW_PRODUCTS || []).find((item) => item.id === params.get('id'));
      if (product) addTrail(product.title);
      else addTrail('جزئیات محصول');
    } else if (/\/shop\//.test(path)) {
      addTrail('محصولات', `${base}shop/index.html`);
      const selected = [params.get('audience'), params.get('type')].filter(Boolean);
      selected.forEach((key) => addTrail(labels[key] || key));
      if (params.has('q')) addTrail(`جستجو: ${params.get('q')}`);
      if (params.has('favorites')) addTrail('علاقه‌مندی‌ها');
      if (selected.length === 0 && !params.has('q') && !params.has('favorites')) trailItems[trailItems.length - 1].current = true;
    } else {
      const pages = [
        [/\/categories\//, 'دسته‌بندی‌ها'], [/\/account\//, 'حساب کاربری'],
        [/\/login\//, 'ورود و ثبت نام'],
        [/\/checkout\//, 'تکمیل سفارش'], [/\/payment\//, 'پرداخت'],
        [/\/confirmation\//, 'تأیید سفارش'],
      ];
      const page = pages.find(([pattern]) => pattern.test(path));
      if (page) { addTrail(page[1]); trailItems[trailItems.length - 1].current = true; }
      else trailItems[0].current = true;
    }
    trailItems.forEach((item, index) => {
      if (index) {
        const separator = document.createElement('span');
        separator.className = 'gh-breadcrumb-separator';
        separator.setAttribute('aria-hidden', 'true');
        separator.textContent = '‹';
        pageTrail.appendChild(separator);
      }
      const node = item.href && !item.current ? document.createElement('a') : document.createElement('span');
      node.textContent = item.label;
      if (item.href && !item.current) node.href = item.href;
      if (item.current || index === trailItems.length - 1) node.setAttribute('aria-current', 'page');
      pageTrail.appendChild(node);
    });
    header.querySelector('.gh-inner')?.after(pageTrail);
    const normalize = (value) => String(value).toLowerCase()
      .replaceAll('ي', 'ی')
      .replaceAll('ك', 'ک')
      .replace(/[\s\u200c-]/g, '');

    // صفحهٔ آرشیو محصولات، فرم فیلتر مخصوص خودش را دارد؛ در آن صفحه
    // جستجو به جای بارگذاری مجدد، همان صفحه را فیلتر میکند.
    const isArchive = Boolean(document.getElementById('filter-form') && document.getElementById('products'));

    /* ---------- مشخص کردن صفحهٔ فعلی در منو ---------- */
    let current = 'home';
    if (/\/shop\//.test(path)) current = 'shop';
    else if (/\/categories\//.test(path)) current = 'categories';
    else if (/\/(account|checkout|payment|confirmation|login)\//.test(path)) current = '';

    header.querySelectorAll('.gh-nav-link[data-nav]').forEach((link) => {
      if (link.dataset.nav !== current) return;
      link.classList.add('is-active');
      link.setAttribute('aria-current', 'page');
    });
    if (/\/(account|login)\//.test(path)) {
      header.querySelector('.account-link')?.classList.add('is-active');
    }
    if (/\/account\//.test(path)) {
      header.querySelector('#gh-drop-account [data-drop="account"]')?.setAttribute('aria-current', 'page');
    }

    /* ---------- منوی موبایل و منوی کشویی ---------- */
    const nav = header.querySelector('#nav');
    const burger = header.querySelector('#burger');
    const dropItems = [...header.querySelectorAll('.gh-nav-item')];

    const setNav = (open) => {
      nav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
    };

    const closeDrops = (except) => {
      dropItems.forEach((item) => {
        if (item === except) return;
        item.classList.remove('open');
        item.querySelector('.gh-drop-btn')?.setAttribute('aria-expanded', 'false');
      });
    };

    burger.addEventListener('click', () => {
      setNav(!nav.classList.contains('open'));
      closeDrops(null);
    });

    dropItems.forEach((item) => {
      const button = item.querySelector('.gh-drop-btn');
      button?.addEventListener('click', () => {
        const open = item.classList.toggle('open');
        button.setAttribute('aria-expanded', String(open));
        closeDrops(open ? item : null);
      });
    });

    nav.addEventListener('click', (event) => {
      if (!event.target.closest('a')) return;
      setNav(false);
      closeDrops(null);
    });

    /* ---------- سرچ بار زیر آیکون جستجو ---------- */
    const wrap = header.querySelector('.gh-search-wrap');
    const toggle = header.querySelector('.gh-search-btn');
    const panel = header.querySelector('.gh-search');
    const form = header.querySelector('.gh-search-form');
    const input = header.querySelector('.gh-search-input');
    const results = header.querySelector('.gh-search-results');
    const closeButton = header.querySelector('.gh-search-close');
    const popular = ['تیشرت', 'هودی', 'مشکی', 'کودکان'];

    const make = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text != null) node.textContent = text;
      return node;
    };

    const productUrl = (id) => `${base}shop/product.html?id=${encodeURIComponent(id)}`;
    const archiveUrl = (value) => `${base}shop/index.html?q=${encodeURIComponent(value)}`;

    function renderResults() {
      results.replaceChildren();
      const raw = input.value.trim();

      if (!raw) {
        results.appendChild(make('p', 'gh-search-hint', 'جستجوی سریع:'));
        const chips = make('div', 'gh-chips');
        popular.forEach((term) => {
          const chip = make('button', 'gh-chip', term);
          chip.type = 'button';
          chip.addEventListener('click', () => {
            input.value = term;
            renderResults();
            input.focus();
          });
          chips.appendChild(chip);
        });
        results.appendChild(chips);
        return;
      }

      const terms = raw.split(/\s+/).map(normalize).filter(Boolean);
      const items = Array.isArray(window.SAKAW_PRODUCTS) ? window.SAKAW_PRODUCTS : [];
      const labels = window.SAKAW_LABELS || {};
      const matches = items.filter((item) => {
        const keywords = normalize([
          item.title, labels[item.type], labels[item.audience], labels[item.color], 'sakaw', 'ساکاو',
        ].filter(Boolean).join(' '));
        return terms.every((term) => keywords.includes(term));
      });

      if (!matches.length) {
        results.appendChild(make('p', 'gh-search-empty', 'محصولی پیدا نشد. عبارت دیگری امتحان کنید.'));
      } else {
        matches.slice(0, 5).forEach((item) => {
          const link = make('a', 'gh-result');
          link.href = productUrl(item.id);
          link.appendChild(make('span', 'gh-result-title', item.title));
          link.appendChild(make('span', 'gh-result-meta', `${number.format(item.price)} تومان`));
          results.appendChild(link);
        });
      }

      const all = make('a', 'gh-search-all', `دیدن همهٔ نتایج برای «${raw}»`);
      all.href = archiveUrl(raw);
      results.appendChild(all);
    }

    const setSearch = (open) => {
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      wrap.classList.toggle('is-open', open);
      if (!open) return;
      closeDrops(null);
      renderResults();
      input.focus();
    };

    const applyLiveSearch = (value) => {
      window.dispatchEvent(new CustomEvent('sakaw:global-search', { detail: { query: value } }));
    };

    toggle.addEventListener('click', (event) => {
      event.stopPropagation();
      setSearch(panel.hidden);
    });

    closeButton.addEventListener('click', () => {
      setSearch(false);
      toggle.focus();
    });

    input.addEventListener('input', renderResults);

    results.addEventListener('click', (event) => {
      if (!event.target.closest('.gh-search-all') || !isArchive) return;
      event.preventDefault();
      applyLiveSearch(input.value.trim());
      setSearch(false);
    });

    form.addEventListener('submit', (event) => {
      const value = input.value.trim();
      if (!value) {
        event.preventDefault();
        input.focus();
        return;
      }
      if (!isArchive) return; // ارسال معمولی: shop/index.html?q=…
      event.preventDefault();
      applyLiveSearch(value);
      setSearch(false);
    });

    /* ---------- علاقه مندی ها (آیتم منوی حساب کاربری) ---------- */
    // لینک به shop/index.html?favorites=1 اشاره دارد؛ در صفحهٔ آرشیو به‌جای
    // بارگذاری مجدد، همان فیلتر علاقه‌مندی‌ها روی همان صفحه فعال می‌شود.
    header.querySelector('#favorites-only')?.addEventListener('click', (event) => {
      if (!isArchive) return;
      event.preventDefault();
      window.dispatchEvent(new CustomEvent('sakaw:nav-action', { detail: { action: 'favorites' } }));
      closeDrops(null);
    });

    /* ---------- منوی حساب کاربری بر اساس وضعیت ورود ---------- */
    // تا زمانی که کاربر وارد نشده، به‌جای فهرست حساب (علاقه مندی ها /
    // حساب کاربری / سفارش ها) فقط یک آیتم «ثبت نام / ورود به حساب کاربری»
    // زیر آیکون حساب نمایش داده می‌شود؛ پس از ورود از صفحهٔ login،
    // همان فهرست کامل برمی‌گردد. وضعیت در حافظهٔ محلی مرورگر نگه داشته می‌شود.
    const authDrop = header.querySelector('#gh-drop-account');
    const authKey = 'sakaw-auth';

    const readAuth = () => {
      try {
        const session = JSON.parse(localStorage.getItem(authKey) || 'null');
        return session && typeof session === 'object' ? session : null;
      } catch { return null; }
    };

    const faDigits = (value) => String(value).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[digit]);

    const renderAccountMenu = () => {
      if (!authDrop) return;
      authDrop.querySelectorAll('[data-auth-item]').forEach((node) => node.remove());
      const links = [...authDrop.querySelectorAll('a')];
      const user = readAuth();

      if (!user) {
        // حالت میهمان: پنهان‌کردن فهرست و نمایش تک‌آیتم ورود/ثبت‌نام
        links.forEach((link) => { link.hidden = true; });
        const loginLink = document.createElement('a');
        loginLink.href = `${base}login/index.html`;
        loginLink.className = 'gh-auth-link';
        loginLink.setAttribute('data-auth-item', 'login');
        loginLink.setAttribute('data-drop', 'auth');
        if (/\/login\//.test(path)) loginLink.setAttribute('aria-current', 'page');
        loginLink.textContent = 'ثبت نام / ورود به حساب کاربری';
        authDrop.appendChild(loginLink);
        return;
      }

      // حالت واردشده: فهرست کامل + سلام کاربر + خروج
      links.forEach((link) => { link.hidden = false; });
      const name = typeof user.name === 'string' ? user.name.trim() : '';
      const phone = typeof user.phone === 'string' ? user.phone : '';
      const greeting = document.createElement('span');
      greeting.className = 'gh-drop-user';
      greeting.setAttribute('data-auth-item', 'greeting');
      greeting.textContent = name ? `سلام، ${name}` : phone ? `سلام، ${faDigits(phone)}` : 'حساب کاربری';
      authDrop.prepend(greeting);

      const logout = document.createElement('button');
      logout.type = 'button';
      logout.className = 'gh-logout-btn';
      logout.setAttribute('data-auth-item', 'logout');
      logout.textContent = 'خروج از حساب';
      logout.addEventListener('click', () => {
        try { localStorage.removeItem(authKey); } catch { /* حافظهٔ محلی اختیاری است */ }
        renderAccountMenu();
        closeDrops(null);
      });
      authDrop.appendChild(logout);
    };

    renderAccountMenu();
    window.addEventListener('storage', (event) => {
      if (event.key === authKey) renderAccountMenu();
    });

    /* ---------- نشان تعداد اقلام سبد خرید ---------- */
    const badges = header.querySelectorAll('[data-cart-count]');
    const syncCart = () => {
      let qty = 0;
      try {
        const saved = JSON.parse(localStorage.getItem('sakaw-cart') || '[]');
        if (Array.isArray(saved)) qty = saved.reduce((sum, line) => sum + (Number(line?.qty) || 0), 0);
      } catch { /* حافظهٔ محلی اختیاری است */ }
      badges.forEach((badge) => {
        badge.textContent = number.format(qty);
        badge.hidden = qty === 0;
      });
    };
    syncCart();
    window.addEventListener('sakaw:cart-change', syncCart);
    window.addEventListener('storage', (event) => {
      if (event.key === 'sakaw-cart') syncCart();
    });

    /* ---------- بستن پنلها با کلیک بیرون / Esc ---------- */
    document.addEventListener('click', (event) => {
      if (!panel.hidden && !event.target.closest('.gh-search-wrap')) setSearch(false);
      if (!event.target.closest('.gh-nav-item')) closeDrops(null);
      if (!event.target.closest('.gh-nav') && !event.target.closest('#burger')) setNav(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      const wasSearchOpen = !panel.hidden;
      setSearch(false);
      closeDrops(null);
      setNav(false);
      if (wasSearchOpen) toggle.focus();
    });

    /* ---------- سایهٔ هدر هنگام اسکرول ---------- */
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
