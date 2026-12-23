const $ = id => document.getElementById(id);
let filter = 'active';

const FILTERS = [
  { id: 'active', name: 'Активные', test: s => s !== 'done' },
  { id: 'ready', name: 'Ждут выдачи', test: s => s === 'ready' },
  { id: 'done', name: 'Выданы', test: s => s === 'done' },
  { id: 'all', name: 'Все', test: () => true },
];
// что написать на кнопке следующего шага
const NEXT = { new: 'Начать диагностику', check: 'Взять в ремонт', repair: 'Отметить готовым', ready: 'Выдать' };

let timer;
function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('on');
  clearTimeout(timer);
  timer = setTimeout(() => $('toast').classList.remove('on'), 2600);
}

/* ---------- заказы ---------- */
function drawOrders() {
  const { orders } = Store.load();
  $('filters').innerHTML = FILTERS.map(f =>
    `<button type="button" data-filter="${f.id}" aria-pressed="${f.id === filter}">${f.name}: ${orders.filter(o => f.test(Store.statusOf(o))).length}</button>`).join('');
  const list = orders.filter(o => FILTERS.find(f => f.id === filter).test(Store.statusOf(o)));
  $('orders').innerHTML = list.map(o => {
    const now = Store.statusOf(o);
    return `<article class="order" id="order-${o.id}" data-id="${o.id}">
      <strong>${o.id}</strong>
      <div><b>${Store.model(o.model).name}</b><span>${Store.repair(o.repair).name}, ${rub(o.price)}</span></div>
      <div><b>${esc(o.name)}</b><span>${esc(o.phone)}</span></div>
      <select id="st-${o.id}" aria-label="Статус заказа ${o.id}">${Store.STATUSES.map(s =>
        `<option value="${s.id}"${s.id === now ? ' selected' : ''}>${s.name}</option>`).join('')}</select>
      ${NEXT[now] ? `<button type="button" class="btn" id="next-${o.id}">${NEXT[now]}</button>`
        : `<a class="btn line" href="index.html?order=${o.id}#status">Как видит клиент</a>`}
    </article>`;
  }).join('') || '<p class="empty">Здесь пока нет заказов.</p>';
}

function change(id, status) {
  const focused = document.activeElement?.id;
  Store.setStatus(id, status);
  drawOrders();
  ($(focused) || $(`st-${id}`))?.focus();
  toast(`Заказ ${id}: ${Store.status(status).name.toLowerCase()}. На сайте уже обновилось`);
}

$('filters').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  filter = b.dataset.filter;
  drawOrders();
  document.querySelector(`[data-filter="${filter}"]`).focus();
};
$('orders').onchange = e => change(Number(e.target.closest('.order').dataset.id), e.target.value);
$('orders').onclick = e => {
  if (!e.target.closest('button')) return;
  const id = Number(e.target.closest('.order').dataset.id);
  const now = Store.STATUSES.findIndex(s => s.id === Store.statusOf(Store.order(id)));
  change(id, Store.STATUSES[now + 1].id);
};

/* ---------- цены ---------- */
$('price-model').innerHTML = Store.MODELS.map(m => `<option value="${m.id}">${m.name}</option>`).join('');
$('price-model').value = 'ip14';

function drawPrices() {
  const prices = Store.load().prices[$('price-model').value];
  $('price-list').innerHTML = Store.REPAIRS.map(r => `<div class="price"><label for="p-${r.id}">${r.name}</label>
    <div><input id="p-${r.id}" data-repair="${r.id}" inputmode="numeric" maxlength="7" autocomplete="off" value="${prices[r.id]}"><i>₽</i></div></div>`).join('');
}
$('price-model').onchange = drawPrices;
$('price-list').onchange = e => {
  const text = e.target.value.replace(/\s/g, '');
  const price = Number(text);
  const ok = /^\d+$/.test(text) && price > 0 && price < 1e6;
  e.target.setAttribute('aria-invalid', !ok);
  if (!ok) return toast('Цена не сохранена: нужно целое число от 1 до 999 999');
  e.target.value = price;
  const model = $('price-model').value;
  Store.setPrice(model, e.target.dataset.repair, price);
  toast(`${Store.model(model).name}, ${Store.repair(e.target.dataset.repair).part.toLowerCase()}: теперь ${rub(price)}`);
};

/* ---------- сброс: второе нажатие подтверждает ---------- */
let armed;
$('reset').onclick = () => {
  if (!armed) {
    $('reset').textContent = 'Точно вернуть? Нажмите ещё раз';
    armed = setTimeout(disarm, 4000);
    return;
  }
  disarm();
  Store.reset();
  refresh();
  toast('Демо вернулось к началу');
};
function disarm() { clearTimeout(armed); armed = 0; $('reset').textContent = 'Вернуть демо к началу'; }

function refresh() { drawOrders(); drawPrices(); }
addEventListener('storage', refresh);
addEventListener('pageshow', e => { if (e.persisted) refresh(); });
refresh();
if (location.hash.startsWith('#order-')) $(location.hash.slice(1))?.scrollIntoView({ block: 'center' });
