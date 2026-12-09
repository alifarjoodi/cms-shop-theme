// Same-origin demo checkout. No personal or banking information is persisted.
(() => {
  const cartKey = 'sakaw-cart';
  const validationKey = 'sakaw-checkout-validated';
  const orderKey = 'sakaw-demo-order';
  const products = new Map(SAKAW_PRODUCTS.map((product) => [product.id, product]));
  const methods = { online: 'آنلاین', cod: 'در محل', installment: 'اقساطی', eom: 'پایان ماه' };
  const read = (storage, key) => {
    try { return JSON.parse(storage.getItem(key)); } catch { return null; }
  };
  const quantityOf = (line) => Math.min(99, Math.max(1, Number.parseInt(line.qty, 10) || 1));

  function cart() {
    const lines = read(localStorage, cartKey);
    return Array.isArray(lines) ? lines.filter((line) => line && products.has(line.id)) : [];
  }

  const signature = (lines) => JSON.stringify(lines);
  function totals(lines) {
    const subtotal = lines.reduce((sum, line) => sum + products.get(line.id).price * quantityOf(line), 0);
    const shipping = subtotal ? 85000 : 0;
    return { subtotal, shipping, total: subtotal + shipping };
  }

  const page = document.body.dataset.shopPage;
  const lines = cart();
  const order = read(sessionStorage, orderKey);
  const validated = (current) => {
    try { return sessionStorage.getItem(validationKey) === signature(current); }
    catch { return true; } // storage blocked — never trap the user off payment
  };
  const redirect = (path) => location.replace(path);

  if (page === 'confirmation' && !order) redirect('../shop/index.html');
  if (page !== 'confirmation' && !lines.length) redirect('../shop/index.html?cart=1');
  else if (page === 'payment' && !validated(lines)) redirect('../checkout/index.html');

  window.ShopFlow = {
    lines,
    order,
    totals: () => totals(lines),
    markValidated() {
      try { sessionStorage.setItem(validationKey, signature(lines)); } catch { /* storage blocked */ }
    },
  };

  const money = (amount) => Number(amount).toLocaleString('fa-IR');
  const amounts = page === 'confirmation' ? order : totals(lines);
  if (amounts) {
    document.querySelectorAll('[data-amount]').forEach((node) => {
      const key = node.dataset.amount;
      const amount = key === 'installment' ? Math.ceil(amounts.total / 3) : amounts[key];
      node.dataset.count = amount;
      node.textContent = money(amount);
    });
  }

  // خلاصهٔ اقلام سبد فقط در صفحهٔ تسویه حساب نمایش داده می‌شود.
  if (page === 'checkout') {
    const list = document.querySelector('#checkout-items');
    if (list) {
      list.textContent = '';
      for (const line of lines) {
        const product = products.get(line.id);
        if (!product) continue;
        const qty = quantityOf(line);
        const color = product.colors.includes(line.color) ? line.color : product.color;
        const size = product.sizes.includes(line.size) ? line.size : product.sizes[0];

        const item = document.createElement('li');
        item.className = 'checkout-item';

        const image = document.createElement('img');
        image.src = `../shop/assets/${product.id}.webp`;
        image.alt = '';
        image.width = 56;
        image.height = 72;
        image.loading = 'lazy';

        const info = document.createElement('div');
        info.className = 'checkout-item__info';

        const title = document.createElement('span');
        title.className = 'checkout-item__title';
        title.textContent = product.title;

        const meta = document.createElement('span');
        meta.className = 'checkout-item__meta';
        meta.textContent = `سایز ${size} · ${SAKAW_LABELS[color] || color} · تعداد ${money(qty)}`;

        const price = document.createElement('span');
        price.className = 'checkout-item__price';
        price.textContent = `${money(product.price * qty)} تومان`;

        info.append(title, meta);
        item.append(image, info, price);
        list.append(item);
      }
    }
  }

  if (page === 'payment') {
    const button = document.querySelector('#payBtn');
    button.addEventListener('click', () => {
      const current = cart();
      if (!current.length) return redirect('../shop/index.html?cart=1');
      if (!validated(current) || signature(current) !== signature(lines)) return redirect('../checkout/index.html');
      const method = document.querySelector('input[name="pay-method"]:checked')?.value;
      if (!Object.hasOwn(methods, method)) return;
      button.disabled = true;
      const token = window.crypto && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      const id = `SK-${token.slice(0, 8).toUpperCase()}`;
      try {
        sessionStorage.setItem(orderKey, JSON.stringify({ id, method, ...totals(current), lines: current }));
        sessionStorage.removeItem(validationKey);
        localStorage.removeItem(cartKey);
      } catch { /* storage blocked — still continue to confirmation */ }
      redirect('../confirmation/index.html');
    });
  }

  if (page === 'confirmation' && order) {
    document.querySelector('#confirmed-method').textContent = methods[order.method] || '—';
    const list = document.querySelector('#confirmed-items');
    for (const line of order.lines || []) {
      const product = products.get(line.id);
      if (!product) continue;
      const color = product.colors.includes(line.color) ? line.color : product.color;
      const size = product.sizes.includes(line.size) ? line.size : product.sizes[0];
      const item = document.createElement('li');
      item.textContent = `${product.title} — ${size} / ${SAKAW_LABELS[color] || color} × ${money(quantityOf(line))}`;
      list.append(item);
    }
  }

  window.addEventListener('pageshow', (event) => {
    if (event.persisted && page !== 'confirmation' && signature(cart()) !== signature(lines)) location.reload();
  });

  // اگر سبد در تب دیگری تغییر کرد، صفحهٔ تسویه/پرداخت با مقادیر تازه بازخوانی می‌شود.
  window.addEventListener('storage', (event) => {
    if (event.key === cartKey && page !== 'confirmation' && signature(cart()) !== signature(lines)) location.reload();
  });
})();
