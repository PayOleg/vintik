// Общие данные сайта и админки. Всё хранится только в браузере посетителя.
const Store = (() => {
  const KEY = 'vintik-demo-v1';

  const REPAIRS = [
    { id: 'screen', name: 'Замена экрана', part: 'Экран', time: '1–2 часа' },
    { id: 'battery', name: 'Замена батареи', part: 'Батарея', time: '40 минут' },
    { id: 'camera', name: 'Ремонт камеры', part: 'Камера', time: '1 час' },
    { id: 'port', name: 'Разъём зарядки', part: 'Разъём зарядки', time: '1–2 часа' },
    { id: 'board', name: 'Ремонт платы и после воды', part: 'Плата', time: '1–3 дня' },
  ];

  const MODELS = [
    { id: 'ip15', name: 'iPhone 15' },
    { id: 'ip14', name: 'iPhone 14' },
    { id: 'ip13', name: 'iPhone 13' },
    { id: 's23', name: 'Samsung Galaxy S23' },
    { id: 'a54', name: 'Samsung Galaxy A54' },
    { id: 'rn12', name: 'Xiaomi Redmi Note 12' },
  ];

  const STATUSES = [
    { id: 'new', name: 'Принят', text: 'Заявка у нас, телефон ждёт своей очереди к мастеру.' },
    { id: 'check', name: 'Диагностика', text: 'Мастер проверяет, что именно сломалось.' },
    { id: 'repair', name: 'В ремонте', text: 'Меняем деталь и проверяем, как всё работает.' },
    { id: 'ready', name: 'Готов', text: 'Телефон починен, можно забирать.' },
    { id: 'done', name: 'Выдан', text: 'Телефон снова у владельца.' },
  ];

  const row = (screen, battery, camera, port, board) => ({ screen, battery, camera, port, board });

  function seed() {
    const ago = h => Date.now() - h * 3600e3;
    return {
      prices: {
        ip15: row(18900, 6900, 9900, 5900, 8900),
        ip14: row(14900, 5900, 8500, 5400, 7900),
        ip13: row(11900, 4900, 6900, 4900, 6900),
        s23: row(16900, 4900, 7900, 3900, 7400),
        a54: row(8900, 3400, 4500, 2900, 5400),
        rn12: row(5900, 2700, 3400, 2300, 4400),
      },
      orders: [
        { id: 1026, model: 'rn12', repair: 'port', price: 2300, name: 'Марина', phone: '+7 900 555-01-26',
          history: [{ s: 'new', t: ago(1) }] },
        { id: 1025, model: 'ip13', repair: 'battery', price: 4900, name: 'Денис', phone: '+7 900 555-01-25',
          history: [{ s: 'new', t: ago(6) }, { s: 'check', t: ago(5) }, { s: 'repair', t: ago(4) }, { s: 'ready', t: ago(3) }] },
        { id: 1024, model: 'ip14', repair: 'screen', price: 14900, name: 'Алина', phone: '+7 900 555-01-24',
          history: [{ s: 'new', t: ago(27) }, { s: 'check', t: ago(25) }, { s: 'repair', t: ago(2) }] },
      ],
    };
  }

  let memory = null; // запасной вариант, если браузер запретил хранение

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY));
      if (data && data.prices && Array.isArray(data.orders)) return data;
    } catch { /* хранилище недоступно или повреждено: берём пример */ }
    if (!memory) memory = seed();
    return memory;
  }

  function save(data) {
    memory = data;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* останется в памяти страницы */ }
  }

  const byId = (list, id) => list.find(x => x.id === id);

  return {
    KEY, REPAIRS, MODELS, STATUSES, load,
    model: id => byId(MODELS, id),
    repair: id => byId(REPAIRS, id),
    status: id => byId(STATUSES, id),
    statusOf: order => order.history[order.history.length - 1].s,
    order: id => load().orders.find(o => o.id === Number(id)),

    addOrder({ model, repair, name, phone }) {
      const data = load();
      const id = Math.max(1023, ...data.orders.map(o => o.id)) + 1;
      const order = { id, model, repair, price: data.prices[model][repair], name, phone,
        history: [{ s: 'new', t: Date.now() }] };
      data.orders.unshift(order);
      save(data);
      return order;
    },

    // Шаг вперёд дописывает историю, шаг назад убирает лишние этапы.
    setStatus(id, status) {
      const data = load();
      const order = data.orders.find(o => o.id === id);
      const rank = s => STATUSES.findIndex(x => x.id === s);
      order.history = order.history.filter(h => rank(h.s) < rank(status));
      order.history.push({ s: status, t: Date.now() });
      save(data);
    },

    setPrice(model, repair, price) {
      const data = load();
      data.prices[model][repair] = price;
      save(data);
    },

    reset() { save(seed()); },
  };
})();

const rub = n => n.toLocaleString('ru-RU') + ' ₽';
const when = t => new Date(t).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
