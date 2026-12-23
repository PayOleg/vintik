const $ = id => document.getElementById(id);
const pick = { model: 'ip14', repair: 'battery' };

/* ---------- калькулятор ---------- */
$('parts').innerHTML = Store.REPAIRS.map(r => `<button type="button" data-repair="${r.id}">${r.part}</button>`).join('');
$('models').innerHTML = Store.MODELS.map(m => `<button type="button" data-model="${m.id}">${m.name}</button>`).join('');
$('repairs').innerHTML = Store.REPAIRS.map(r =>
  `<button type="button" data-repair="${r.id}"><b>${r.name}</b><strong></strong><small>${r.time}</small></button>`).join('');

function draw() {
  const prices = Store.load().prices[pick.model];
  const model = Store.model(pick.model), repair = Store.repair(pick.repair);
  document.querySelectorAll('[data-repair]').forEach(b => {
    b.setAttribute('aria-pressed', b.dataset.repair === pick.repair);
    const cost = b.querySelector('strong');
    if (cost) cost.textContent = rub(prices[b.dataset.repair]);
  });
  document.querySelectorAll('[data-model]').forEach(b => b.setAttribute('aria-pressed', b.dataset.model === pick.model));
  $('found-name').textContent = `${repair.part}, ${model.name}`;
  $('found-price').textContent = $('bill-sum').textContent = rub(prices[pick.repair]);
  $('found-time').textContent = repair.time;
  $('bill-what').textContent = `${repair.name}, ${model.name}`;
  $('bill-time').textContent = `Срок: ${repair.time}`;
}

function showForm(on) { $('bill-form').hidden = !on; $('bill-done').hidden = on; }

$('models').onclick = e => {
  const b = e.target.closest('button');
  if (b) { pick.model = b.dataset.model; showForm(true); draw(); }
};
$('repairs').onclick = e => {
  const b = e.target.closest('button');
  if (b) { choose(b.dataset.repair); showForm(true); }
};
$('parts').onclick = e => {
  const b = e.target.closest('button');
  if (b) choose(b.dataset.repair);
};
$('found-go').onclick = () => { stopTour(); showForm(true); };

let lastId = null;
$('order').onsubmit = e => {
  e.preventDefault();
  const name = $('name').value.trim(), phone = $('tel').value.trim();
  const digits = phone.replace(/\D/g, '').length;
  const bad = !name ? 'name' : digits < 10 || digits > 15 ? 'tel' : null;
  $('order-err').textContent = bad === 'name' ? 'Напишите, как к вам обращаться.'
    : bad ? 'Проверьте номер: в нём должно быть не меньше 10 цифр.' : '';
  if (bad) return $(bad).focus();
  lastId = Store.addOrder({ ...pick, name, phone }).id;
  $('done-id').textContent = lastId;
  $('done-admin').href = `admin.html#order-${lastId}`;
  e.target.reset();
  showForm(false);
  $('bill-done').focus();
};
$('done-again').onclick = () => showForm(true);
$('done-status').onclick = () => { check(lastId); $('status').scrollIntoView(); };

/* ---------- статус ремонта ---------- */
let shown = 1024;
function check(num) {
  shown = String(num).trim();
  $('num').value = shown;
  const order = /^\d+$/.test(shown) && Store.order(shown);
  if (!order) {
    $('result').innerHTML = shown
      ? `<h3>Заказ ${esc(shown)} не найден</h3><p class="sub">Проверьте номер: в нём четыре цифры, он показан после отправки заявки.</p>`
      : '<h3>Введите номер заказа</h3><p class="sub">Он показан после отправки заявки.</p>';
    return;
  }
  const now = Store.STATUSES.findIndex(s => s.id === Store.statusOf(order));
  $('result').innerHTML = `<h3>Заказ ${order.id}</h3>
    <p class="sub">${Store.repair(order.repair).name}, ${Store.model(order.model).name}, ${rub(order.price)}</p>
    <ol>${Store.STATUSES.map((s, i) => {
      const mark = order.history.find(h => h.s === s.id);
      return `<li class="${i < now ? 'past' : i === now ? 'now' : ''}"${i === now ? ' aria-current="step"' : ''}>
        ${mark ? `<time>${when(mark.t)}</time>` : ''}<b>${s.name}</b>${i === now ? `<p>${s.text}</p>` : ''}</li>`;
    }).join('')}</ol>`;
}
$('find').onsubmit = e => { e.preventDefault(); check($('num').value); };
document.querySelectorAll('[data-try]').forEach(b => { b.onclick = () => check(b.dataset.try); });

/* ---------- рентген-линза ---------- */
const phone = $('phone'), lens = $('lens'), hole = $('lens-hole');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// где у телефона что лежит: x, y, ширина, высота и точка, куда едет линза
const SPOTS = {
  camera: { box: [62, 46, 112, 118], at: [118, 108] },
  screen: { box: [196, 170, 112, 70], at: [246, 206] },
  board: { box: [196, 250, 112, 270], at: [250, 350] },
  battery: { box: [60, 184, 122, 346], at: [122, 380] },
  port: { box: [140, 546, 160, 90], at: [181, 590] },
};
let pos = [...SPOTS.battery.at], goal = [...pos], frame = 0;

function place() {
  lens.setAttribute('transform', `translate(${pos[0]} ${pos[1]})`);
  hole.setAttribute('cx', pos[0]);
  hole.setAttribute('cy', pos[1]);
}
function glide() {
  const dx = goal[0] - pos[0], dy = goal[1] - pos[1];
  if (calm || Math.hypot(dx, dy) < .5) { pos = [...goal]; frame = 0; return place(); }
  pos = [pos[0] + dx * .14, pos[1] + dy * .14];
  place();
  frame = requestAnimationFrame(glide);
}
function moveTo(x, y) { goal = [x, y]; if (!frame) frame = requestAnimationFrame(glide); }

function nearest(x, y) {
  const far = ([bx, by, w, h]) => Math.hypot(Math.max(bx - x, 0, x - bx - w), Math.max(by - y, 0, y - by - h));
  return Object.keys(SPOTS).reduce((a, b) => far(SPOTS[b].box) < far(SPOTS[a].box) ? b : a);
}
function choose(repair, auto) {
  if (!auto) stopTour();
  pick.repair = repair;
  moveTo(...SPOTS[repair].at);
  draw();
}
function follow(e) {
  stopTour();
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(phone.getScreenCTM().inverse());
  const x = Math.min(318, Math.max(42, p.x)), y = Math.min(640, Math.max(20, p.y));
  moveTo(x, y);
  const part = nearest(x, y);
  if (part !== pick.repair) { pick.repair = part; draw(); }
}
// мышь: линза идёт за курсором; палец: тянуть линзу или нажать в нужное место
let drag = false;
phone.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' && e.target.closest('#lens')) { drag = true; phone.setPointerCapture(e.pointerId); }
});
// iPhone: иначе вместо линзы поедет страница
phone.addEventListener('touchstart', e => { if (e.target.closest('#lens')) e.preventDefault(); }, { passive: false });
phone.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || drag) follow(e); });
phone.addEventListener('click', follow);
for (const type of ['pointerup', 'pointercancel']) phone.addEventListener(type, () => { drag = false; });

// пока посетитель ничего не тронул, линза сама обходит детали
const route = ['screen', 'board', 'port', 'battery', 'camera'];
let step = 0;
let tour = calm ? 0 : setInterval(() => choose(route[step++ % route.length], true), 2800);
function stopTour() { clearInterval(tour); tour = 0; }
for (const id of ['calc', 'status']) $(id).addEventListener('pointerdown', stopTour);
for (const id of ['calc', 'status']) $(id).addEventListener('focusin', stopTour);

/* ---------- изменения из админки ---------- */
function refresh() { draw(); if (Store.order(shown)) check(shown); }
addEventListener('storage', refresh);   // админка открыта в соседней вкладке
addEventListener('pageshow', e => { if (e.persisted) refresh(); });   // вернулись кнопкой «Назад»

place();
draw();
const asked = new URLSearchParams(location.search).get('order');
check(asked || shown);
