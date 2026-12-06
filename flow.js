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
  function cart() {
    const lines = read(localStorage, cartKey);
    return Array.isArray(lines) ? lines.filter((line) => line && products.has(line.id)) : [];
  }
  const signature = (lines) => JSON.stringify(lines);
  function totals(lines) {
    const subtotal = lines.reduce((sum, line) => sum + products.get(line.id).price *
      Math.min(99, Math.max(1, Number.parseInt(line.qty, 10) || 1)), 0);
    const shipping = subtotal ? 85000 : 0;
    return { subtotal, shipping, total: subtotal + shipping };
  }
  const page = document.body.dataset.shopPage;
  const lines = cart();
  const order = read(sessionStorage, orderKey);
  const validated = (current) => sessionStorage.getItem(validationKey) === signature(current);
  const redirect = (path) => location.replace(path);
  if (page === 'confirmation' && !order) redirect('../shop/');
  if (page !== 'confirmation' && !lines.length) redirect('../shop/?cart=1');
  else if (page === 'payment' && !validated(lines)) redirect('../checkout/');

  window.ShopFlow = {
    order,
    markValidated() { sessionStorage.setItem(validationKey, signature(lines)); },
  };

  const money = (amount) => Number(amount).toLocaleString('fa-IR');
  const amounts = page === 'confirmation' ? order : totals(lines);
  if (amounts && page !== 'checkout') {
    document.querySelectorAll('[data-amount]').forEach((node) => {
      const key = node.dataset.amount;
      const amount = key === 'installment' ? Math.ceil(amounts.total / 3) : amounts[key];
      node.dataset.count = amount;
      node.textContent = money(amount);
    });
  }

  if (page === 'payment') {
    const button = document.querySelector('#payBtn');
    button.addEventListener('click', () => {
      const current = cart();
      if (!current.length) return redirect('../shop/?cart=1');
      if (!validated(current) || signature(current) !== signature(lines)) return redirect('../checkout/');
      const method = document.querySelector('input[name="pay-method"]:checked')?.value;
      if (!Object.hasOwn(methods, method)) return;
      button.disabled = true;
      const id = `SK-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      sessionStorage.setItem(orderKey, JSON.stringify({ id, method, ...totals(current), lines: current }));
      sessionStorage.removeItem(validationKey);
      localStorage.removeItem(cartKey);
      redirect('../confirmation/');
    });
  }
  if (page === 'confirmation' && order) {
    document.querySelector('#confirmed-method').textContent = methods[order.method] || '—';
    const list = document.querySelector('#confirmed-items');
    for (const line of order.lines) {
      const product = products.get(line.id);
      if (!product) continue;
      const item = document.createElement('li');
      item.textContent = `${product.title} — ${line.size} / ${SAKAW_LABELS[line.color] || line.color} × ${money(line.qty)}`;
      list.append(item);
    }
  }
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && page !== 'confirmation' && signature(cart()) !== signature(lines)) location.reload();
  });
})();
