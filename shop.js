'use strict';

const products = [
  { id: 'serum', category: 'سرم', name: 'سرم آبرسان شبنم', short: 'سبک و زودجذب، مناسب لایهٔ اول روتین', description: 'سرم سبک با بافت آبکی که به‌راحتی روی پوست پخش می‌شود. در روتین نمونه، پس از پاک‌کردن و پیش از کرم قرار می‌گیرد.', volume: 30, texture: 'آبکی', price: 425000 },
  { id: 'moisturizer', category: 'آبرسان', name: 'کرم آبرسان ابریشم', short: 'کرم نرم با بافت غنی و حس لطیف', description: 'کرم با بافت نرم برای کسانی که حس یک لایهٔ مرطوب‌کننده را می‌پسندند. ظرف دهانه‌گشاد برای برداشتن مقدار دلخواه طراحی شده است.', volume: 50, texture: 'کرمی', price: 540000 },
  { id: 'spf', category: 'ضدآفتاب', name: 'ضدآفتاب روشن‌روز', short: 'بافت سبک با جلوهٔ طبیعی روی پوست', description: 'ضدآفتاب نمونه با بافت فلوئیدی و بسته‌بندی تیوپی. در آخرین مرحلهٔ روتین صبح قرار می‌گیرد.', volume: 40, texture: 'فلوئیدی', price: 615000 },
  { id: 'cleanser', category: 'پاک‌کننده', name: 'شویندهٔ ملایم سپیده', short: 'ژل شست‌وشو با پمپ برای استفادهٔ روزانه', description: 'ژل شست‌وشوی نمونه برای شروع روتین. پمپ بطری به برداشتن مقدار کم و قابل‌کنترل کمک می‌کند.', volume: 150, texture: 'ژلی', price: 365000 }
];

const byId = Object.fromEntries(products.map(product => [product.id, product]));
const $ = id => document.getElementById(id);
const numbers = new Intl.NumberFormat('fa-IR');
const toman = value => numbers.format(value) + ' تومان';
const key = 'roshanara-demo-cart-v1';
const cart = readCart();
const selected = new Set();
const millilitres = value => numbers.format(value) + ' میلی‌لیتر';
let filter = 'all';
let detailId = null;
let toastTimer;

function readCart() {
  const clean = new Map();
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    for (const product of products) {
      const quantity = saved?.[product.id];
      if (Number.isInteger(quantity) && quantity > 0) clean.set(product.id, Math.min(20, quantity));
    }
  } catch {
    // The sample works without local storage, including in private sessions.
  }
  return clean;
}

function persistCart() {
  try {
    localStorage.setItem(key, JSON.stringify(Object.fromEntries(cart)));
  } catch {
    // Changes remain available for the current page.
  }
}

function normalise(text) {
  return text.toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\s\u200c\u064b-\u065f]/g, '');
}

function showProducts() {
  const search = normalise($('search').value);
  const items = products.filter(product =>
    (filter === 'all' || filter === product.id) &&
    normalise(product.name + product.category + product.short).includes(search)
  );
  const sort = $('sort').value;
  if (sort === 'price-low') items.sort((a, b) => a.price - b.price);
  if (sort === 'price-high') items.sort((a, b) => b.price - a.price);
  $('result-count').textContent = numbers.format(items.length) + ' محصول';
  $('products').innerHTML = items.length ? items.map(product => `
    <article class="product">
      <button type="button" class="product-cover" data-detail="${product.id}" aria-label="مشاهدهٔ ${product.name}">
        <div class="product-image photo-${product.id}" aria-hidden="true"></div>
      </button>
      <div class="product-info">
        <p class="product-kicker">${product.category} · ${millilitres(product.volume)}</p>
        <h3>${product.name}</h3>
        <p class="product-desc">${product.short}</p>
        <button type="button" class="compare-toggle" data-compare="${product.id}" aria-pressed="${selected.has(product.id)}" aria-label="مقایسهٔ ${product.name}"><span class="compare-square" aria-hidden="true"></span> مقایسه</button>
        <div class="product-bottom">
          <strong class="price">${numbers.format(product.price)} <span>تومان</span></strong>
          <div class="product-quantity" data-control="${product.id}">${productControl(product)}</div>
        </div>
      </div>
    </article>`).join('') : '<p class="empty">محصولی با این مشخصات پیدا نشد. دسته یا عبارت جست‌وجو را تغییر دهید.</p>';
}

function setFilter(id) {
  filter = id;
  for (const button of $('filters').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === id));
  }
  showProducts();
}

function showDetail(id) {
  const product = byId[id];
  detailId = id;
  $('detail-image').className = 'product-image photo-' + id;
  $('detail-title').textContent = product.name;
  $('detail-category').textContent = product.category;
  $('detail-description').textContent = product.description;
  $('detail-size').textContent = millilitres(product.volume);
  $('detail-texture').textContent = product.texture;
  $('detail-price').textContent = toman(product.price);
  $('detail-quantity').innerHTML = productControl(product, true);
  $('product-dialog').showModal();
}

function syncComparison() {
  $('compare-bar').hidden = selected.size === 0;
  $('compare-count').textContent = selected.size === 1 ? 'یک محصول دیگر برای مقایسه انتخاب کنید.' : numbers.format(selected.size) + ' محصول برای مقایسه';
  $('open-compare').disabled = selected.size < 2;
  for (const button of $('products').querySelectorAll('[data-compare]')) {
    button.setAttribute('aria-pressed', String(selected.has(button.dataset.compare)));
  }
}

function showComparison() {
  if (selected.size < 2) return;
  const items = [...selected].map(id => byId[id]);
  const rows = [
    ['دسته', product => product.category],
    ['بافت', product => product.texture],
    ['حجم', product => millilitres(product.volume)],
    ['قیمت', product => toman(product.price)],
    ['قیمت هر ۱۰ میلی‌لیتر', product => toman(Math.round(product.price * 10 / product.volume))]
  ];
  $('compare-table').innerHTML = `
    <thead><tr><th scope="col">مشخصات</th>${items.map(product => `<th scope="col"><div class="product-image photo-${product.id}" aria-hidden="true"></div>${product.name}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([label, cell]) => `<tr><th scope="row">${label}</th>${items.map(product => `<td>${cell(product)}</td>`).join('')}</tr>`).join('')}</tbody>`;
  $('compare-dialog').showModal();
}

function showCart() {
  let total = 0;
  let quantity = 0;
  const lines = [...cart].map(([id, count]) => {
    const product = byId[id];
    total += count * product.price;
    quantity += count;
    return `
      <article class="cart-line">
        <h3>${product.name}</h3><span class="line-total">${toman(product.price * count)}</span>
        ${quantityControls(product, count)}
      </article>`;
  });
  $('cart-lines').innerHTML = lines.join('') || '<p class="empty">سبد خرید خالی است.</p>';
  $('cart-total').textContent = toman(total);
  $('cart-count').textContent = numbers.format(quantity);
  $('checkout').disabled = quantity === 0;
}

function quantityControls(product, count) {
  const remove = count === 1;
  return `
    <div class="quantity" role="group" aria-label="تعداد ${product.name}">
      <button type="button" class="${remove ? 'remove' : ''}" data-quantity="${product.id}" data-step="-1" aria-label="${remove ? 'حذف ' : 'کم کردن تعداد '}${product.name}">${remove ? 'حذف' : '−'}</button>
      <span class="quantity-current" aria-live="polite">${numbers.format(count)}</span>
      <button type="button" data-quantity="${product.id}" data-step="1" aria-label="افزودن تعداد ${product.name}" ${count >= 20 ? 'disabled' : ''}>+</button>
    </div>`;
}

function productControl(product, detail = false) {
  const count = cart.get(product.id);
  if (count) return quantityControls(product, count);
  return `<button type="button" class="${detail ? 'button primary' : 'add'}" data-add="${product.id}" aria-label="افزودن ${product.name} به سبد">${detail ? 'افزودن به سبد' : 'افزودن +'}</button>`;
}

function syncProductControls(id) {
  const card = $('products').querySelector(`[data-control="${id}"]`);
  if (card) card.innerHTML = productControl(byId[id]);
  if (detailId === id) $('detail-quantity').innerHTML = productControl(byId[id], true);
}

function changeQuantity(id, step) {
  const current = cart.get(id) || 0;
  const next = Math.max(0, Math.min(20, current + step));
  if (next === 0) cart.delete(id);
  else cart.set(id, next);
  $('checkout-status').textContent = '';
  persistCart();
  showCart();
  syncProductControls(id);
  return next !== current;
}

function addItem(id) {
  const added = changeQuantity(id, 1);
  $('toast').textContent = added ? byId[id].name + ' به سبد اضافه شد.' : 'حداکثر تعداد این محصول در سبد است.';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 2500);
}

$('search').addEventListener('input', showProducts);
$('sort').addEventListener('change', showProducts);
$('open-compare').addEventListener('click', showComparison);
$('clear-compare').addEventListener('click', () => {
  selected.clear();
  syncComparison();
  $('filters').querySelector('[aria-pressed=true]').focus();
});
$('filters').addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (button) setFilter(button.dataset.filter);
});
$('routine').addEventListener('click', event => {
  const button = event.target.closest('[data-jump-filter]');
  if (!button) return;
  $('search').value = '';
  setFilter(button.dataset.jumpFilter);
  $('catalog').scrollIntoView();
  $('filters').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
});
function changeProductControl(button, target) {
  const id = button.dataset.add || button.dataset.quantity;
  const step = button.dataset.step || '1';
  if (button.dataset.add) addItem(id);
  else changeQuantity(id, Number(step));
  const next = target.querySelector(`[data-step="${step}"]:enabled, [data-add]`) || target.querySelector('button:enabled');
  next?.focus({ preventScroll: true });
}

$('products').addEventListener('click', event => {
  const detail = event.target.closest('[data-detail]');
  const control = event.target.closest('[data-add], [data-quantity]');
  if (detail) showDetail(detail.dataset.detail);
  if (control) changeProductControl(control, control.closest('.product-quantity'));
  const compare = event.target.closest('[data-compare]');
  if (!compare) return;
  const id = compare.dataset.compare;
  if (selected.has(id)) selected.delete(id);
  else if (selected.size < 2) selected.add(id);
  else {
    $('compare-count').textContent = 'برای جایگزینی، یکی از دو محصول انتخاب‌شده را بردارید.';
    return;
  }
  syncComparison();
});
$('detail-quantity').addEventListener('click', event => {
  const control = event.target.closest('[data-add], [data-quantity]');
  if (control) changeProductControl(control, $('detail-quantity'));
});
$('open-cart').addEventListener('click', () => {
  showCart();
  $('cart-dialog').showModal();
});
$('cart-lines').addEventListener('click', event => {
  const button = event.target.closest('[data-quantity]');
  if (!button) return;
  const id = button.dataset.quantity;
  const step = button.dataset.step;
  changeQuantity(id, Number(step));
  const match = $('cart-lines').querySelector(`[data-quantity="${id}"][data-step="${step}"]:enabled`);
  (match || $('cart-dialog').querySelector('.close')).focus();
});
$('checkout').addEventListener('click', () => {
  if (cart.size === 0) return;
  const bought = [...cart.keys()];
  cart.clear();
  persistCart();
  showCart();
  for (const id of bought) syncProductControls(id);
  $('checkout-status').textContent = 'سفارش آزمایشی ثبت شد. سبد خرید خالی شد.';
  $('cart-dialog').querySelector('.close').focus();
});
showProducts();
showCart();
