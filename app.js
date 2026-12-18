import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

// ---------- helpers ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rub = n => n.toLocaleString('uk-UA') + ' ₴';
const age = y => y ? new Date().getFullYear() - y : '';
const sum = pl => pl.reduce((a, x) => a + x[2], 0);
const authErr = m => /not_invited|Database error saving new user/i.test(m) ? 'Цю пошту лікар не додав. Попросіть лікаря вписати її у вашу картку.' : m === 'Invalid login credentials' ? 'Невірна пошта або пароль' : /rate limit/i.test(m) ? 'Забагато листів, спробуйте за годину' : m;
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.append(d); setTimeout(() => d.classList.add('out'), 1900); setTimeout(() => d.remove(), 2250); }

const CONFIGURED = !SUPABASE_URL.includes('YOUR-PROJECT') && (SUPABASE_ANON_KEY.startsWith('sb_') || SUPABASE_ANON_KEY.startsWith('eyJ'));
let sb = null;
if (CONFIGURED) {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

// ---------- справочники ----------
const STAT = { ok: ['Здоровий', 'light-dark(#e3e5e8,#2a3430)'], car: ['Карієс', '#e59a00'], fil: ['Пломба', '#3b82f6'], cr: ['Коронка', '#8b5cf6'], endo: ['Канали', '#ec4899'], miss: ['Немає зуба', '#0b0b10'], imp: ['Імплант', '#0e8f87'], tx: ['Потрібне лікування', '#d93b2b'] };
const PRICE = [['Консультація, діагностика', 800], ['Професійна гігієна', 1500], ['Лікування карієсу', 2000], ['Лікування каналів', 4500], ['Видалення зуба', 1200], ['Імплант під ключ', 25000], ['Синус-ліфтинг', 15000], ['Коронка металокераміка', 6000], ['Коронка цирконій', 10000], ['Вініри E.max', 12000], ['Брекети метал, 1 щелепа', 25000], ['Брекети кераміка, 1 щелепа', 35000], ['Елайнери, курс', 90000], ['Ретейнер', 3000], ['Відбілювання', 6000]];
// [ключ, назва, колір, група, взаємовиключний набір]
const FIND = [
  ['milk', 'Молочний', '#f2b705', 'type'], ['miss', 'Відсутній зуб', '#0b0b10', 'type', 'st'], ['root', 'Корінь зуба', '#a16207', 'type', 'st'], ['ret', 'Ретенований зуб', '#455a64', 'type'],
  ['disc', 'Змінений у кольорі', '#a1887f', 'les'], ['fis', 'Фісурна пігментація (початковий карієс)', '#c9a227', 'les'], ['car', 'Карієс', '#e59a00', 'les'], ['cerv', 'Пришийковий карієс', '#d4580a', 'les'], ['wedge', 'Клиновидний дефект', '#0891b2', 'les'], ['crack', 'Тріщина / відлам', '#6d4c41', 'les'], ['wear', 'Стирання емалі', '#9e9d24', 'les'], ['tx', 'Потрібне лікування', '#d93b2b', 'les'],
  ['ph', 'Здоровий пародонт', '#22a06b', 'perio', 'pd'], ['p1', 'Пародонтит 1 ст.', '#f59e0b', 'perio', 'pd'], ['p2', 'Пародонтит 2 ст.', '#ea580c', 'perio', 'pd'], ['p3', 'Пародонтит 3 ст.', '#b91c1c', 'perio', 'pd'],
  ['g0', 'Запалення відсутнє', '#86c5a4', 'perio', 'gi'], ['g1', 'Запалені ясна', '#f472b6', 'perio', 'gi'], ['g2', 'Значно запалені ясна', '#be185d', 'perio', 'gi'],
  ['calc', 'Зубний камінь 1 ст.', '#8d6e3f', 'perio', 'ca'], ['calc2', 'Зубний камінь 2 ст.', '#5d4520', 'perio', 'ca'], ['rec', 'Рецесія ясен', '#c2185b', 'perio'], ['pock', 'Пародонтальна кишеня', '#ad1457', 'perio'], ['mob', 'Рухомість зуба', '#ef6c00', 'perio'],
  ['pulp', 'Пульпіт', '#e11d48', 'endo'], ['c0', 'Канал не запломбований', '#94a3b8', 'endo', 'cn'], ['endo', 'Канал запломбований до верхівки', '#ec4899', 'endo', 'cn'], ['cpart', 'Канал частково запломбований', '#f9a8d4', 'endo', 'cn'],
  ['ap1', 'Апікальний періодонтит до 3 мм', '#fca5a5', 'endo', 'ap'], ['ap2', 'Апікальний періодонтит 3–5 мм', '#f87171', 'endo', 'ap'], ['ap3', 'Апікальний періодонтит понад 5 мм', '#dc2626', 'endo', 'ap'],
  ['fil', 'Пломба', '#3b82f6', 'rest'], ['cfil', 'Пришийкова пломба', '#60a5fa', 'rest'], ['ven', 'Вінір', '#5b7cfa', 'rest'], ['tcr', 'Тимчасова коронка', '#c4b5fd', 'rest', 'crn'],
  ['cr', 'Коронка керамічна', '#8b5cf6', 'rest', 'crn'], ['crmc', 'Коронка металокерамічна', '#7c3aed', 'rest', 'crn'], ['crm', 'Коронка металева', '#64748b', 'rest', 'crn'], ['crz', 'Коронка цирконієва', '#a78bfa', 'rest', 'crn'],
  ['post', 'Штифт', '#475569', 'rest'], ['inlay', 'Культьова вкладка', '#6b7280', 'rest'], ['abut', 'Абатмент', '#0f766e', 'rest'], ['heal', 'Формувач', '#5eead4', 'rest'], ['imp', 'Імплант', '#0e8f87', 'rest']];
const FGROUPS = [['type', 'Тип зуба'], ['les', 'Ураження'], ['perio', 'Пародонт'], ['endo', 'Ендо'], ['rest', 'Конструкції']];
const FSETS = { pd: ['Пародонт', { ph: 'здоровий', p1: '1 ст.', p2: '2 ст.', p3: '3 ст.' }], gi: ['Ясна', { g0: 'спокійні', g1: 'запалені', g2: 'значно запалені' }], ca: ['Зубний камінь', { calc: '1 ст.', calc2: '2 ст.' }], cn: ['Канал', { c0: 'не запломбований', cpart: 'частково', endo: 'до верхівки' }], ap: ['Апікальний періодонтит', { ap1: 'до 3 мм', ap2: '3–5 мм', ap3: 'понад 5 мм' }], crn: ['Коронка', { cr: 'керамічна', crmc: 'металокерамічна', crm: 'металева', crz: 'цирконієва', tcr: 'тимчасова' }] };
const CROWNS = ['tcr', 'cr', 'crmc', 'crm', 'crz'];
const FK = k => FIND.find(f => f[0] === k);
// старі дані: s (один стан) + marks -> find (список)
const normTooth = t => { if (!t.find) { t.find = [...(t.s && t.s !== 'ok' ? [t.s] : []), ...(t.marks || [])].filter((k, i, a) => FK(k) && a.indexOf(k) === i); } return t; };
const TMARK = [['calc', 'Зубний камінь', '#8d6e3f'], ['rec', 'Рецесія', '#c2185b'], ['imp', 'Імплант', '#0e8f87'], ['ven', 'Фасетка', '#5b7cfa'], ['crack', 'Тріщина / відлам', '#6d4c41'], ['wear', 'Стирання емалі', '#9e9d24'], ['mob', 'Рухомість зуба', '#ef6c00'], ['pock', 'Пародонтальна кишеня', '#ad1457'], ['ret', 'Ретенований зуб', '#455a64']];
const TPROC = ['Лікування карієсу', 'Пломба', 'Реставрація', 'Лікування каналів', 'Коронка', 'Видалення', 'Імплант'];
const VN = ['Базовий', 'Оптимальний', 'Покращений'];
const VD = ['Вирішує головну проблему, бюджетні матеріали', 'Баланс ціни, терміну та естетики', 'Найкращі матеріали та естетика, швидше'];

// Постоянные зубы взрослого по FDI: 4 квадранта по 8 зубов = 32.
const UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
const ADULT_TEETH = [...UPPER, ...LOWER];
const mkTeeth = (o = {}) => { const t = {}; for (const n of ADULT_TEETH) t[n] = { find: [], need: [], n: '' }; for (const [k, v] of Object.entries(o)) t[k] = normTooth({ ...v }); return t; };

const blankPatient = () => ({ name: 'Новий пацієнт', by: '', sex: 'Ж', phone: '', email: '', addr: '', complaint: '', hist: '', meds: '', allergy: '', chronic: '', habits: '', preg: false, smoke: false, cons1: false, cons2: false, cons3: false, doctor: '', status: 'Новий', next: '—', wisdom: false, w8: {}, files: [], teeth: mkTeeth(), plans: [[], [], []], months: [12, 12, 12], vcnt: [10, 10, 10], visits: [], rec: 1, chosen: null });

// Выдуманные данные только для демо-режима.
const DEMO = [
  { ...blankPatient(), id: 1, name: 'Тестова Анна Сергіївна', by: 1989, phone: '+7 900 000-00-01', email: 'patient@example.com', complaint: 'Скупченість передніх зубів, кровоточать ясна', hist: 'Брекети в 14 років, без ретейнера', meds: 'L-тироксин 50 мкг', allergy: 'Лідокаїн', chronic: 'Гіпотиреоз', habits: 'Бруксизм уночі', cons1: true, cons2: true, doctor: 'Демо-лікар', status: 'План готовий', next: '12.01.2027',
    teeth: mkTeeth({ 16: { s: 'endo', n: 'канали 2019' }, 26: { s: 'cr', n: '' }, 36: { s: 'tx', n: 'глибокий карієс' }, 46: { s: 'fil', n: '' }, 12: { s: 'car', n: '' } }),
    plans: [[[0, 'Консультація, діагностика', 800], [36, 'Лікування карієсу', 2000], [0, 'Брекети метал, 1 щелепа', 25000], [0, 'Ретейнер', 3000]],
      [[0, 'Консультація, діагностика', 800], [36, 'Лікування каналів', 4500], [36, 'Коронка металокераміка', 6000], [0, 'Брекети кераміка, 1 щелепа', 35000], [0, 'Ретейнер', 3000]],
      [[0, 'Консультація, діагностика', 800], [36, 'Лікування каналів', 4500], [36, 'Коронка цирконій', 10000], [0, 'Елайнери, курс', 90000], [0, 'Ретейнер', 3000]]],
    months: [24, 20, 16], vcnt: [22, 18, 10] },
  { ...blankPatient(), id: 2, name: 'Прикладов Дмитро', by: 1975, sex: 'Ч', phone: '+7 900 000-00-02', complaint: 'Немає жувальних зубів зліва', chronic: 'Гіпертонія', smoke: true, status: 'Діагностика', next: '20.12.2026', teeth: mkTeeth({ 36: { s: 'miss', n: '' }, 37: { s: 'miss', n: '' }, 35: { s: 'tx', n: '' } }) },
];

// демо-історія: два візити та зміни в зубах
(() => { const d = DEMO[0], h = (at, add, n) => ({ at, by: 'Демо-лікар', add, rem: [], need: [], n: n || '', snapPrev: { find: [], surf: {} } });
  d.teeth[12].hist = [h('2026-11-20T10:00:00', ['car'])]; d.teeth[36].hist = [h('2026-11-20T10:10:00', ['tx'], 'глибокий карієс')];
  d.teeth[16].hist = [h('2026-12-05T11:00:00', ['endo'], 'канали запломбовано')];
  d.visits = [
    { id: 'v1', date: '2026-11-20', doctor: 'Демо-лікар', clinic: 'Наша клініка', ext: false, note: 'Первинний огляд, фото, ОПТГ. Знайдено карієс 12 і глибокий карієс 36.', plan: ['1:0'], files: [] },
    { id: 'v0', date: '2026-10-02', doctor: 'Інший лікар', clinic: 'Клініка «Посмішка»', ext: true, note: 'Професійна гігієна. Висновок у PDF.', plan: [], files: [] },
    { id: 'v2', date: '2026-12-05', doctor: 'Демо-лікар', clinic: 'Наша клініка', ext: false, note: 'Перелікування каналів 16.', plan: [], files: [] }];
})();

// ---------- состояние ----------
const S = { mode: 'login', user: null, role: null, view: 'list', pid: null, tab: 'card', sel: null, q: '', pvar: 1, modal: null, pts: [], busy: false, sent: null, loading: true, demo: false };
const P = () => S.pts.find(p => p.id === S.pid);

// ---------- работа с базой ----------
// Раніше кількість візитів у планах лежала в тому ж полі visits, що й записи візитів: розділяємо.
const splitVisits = p => { const v = Array.isArray(p.visits) ? p.visits : []; const nums = v.filter(x => typeof x === 'number'); if (nums.length) p.vcnt = [0, 1, 2].map(i => nums[i] ?? p.vcnt?.[i] ?? 10); p.visits = v.filter(x => x && typeof x === 'object'); return p; };
const fromRow = r => splitVisits({ ...blankPatient(), ...r.data, teeth: mkTeeth(r.data?.teeth || {}), id: r.id, email: r.patient_email || '', chosen: r.chosen });
const toRow = p => { const { id, email, chosen, ...data } = p; return { patient_email: email?.trim() || null, data, updated_at: new Date().toISOString() }; };

async function loadSession() {
  if (!sb) { S.loading = false; return render(); }
  const { data: { session } } = await sb.auth.getSession();
  await onSession(session);
  sb.auth.onAuthStateChange((_e, s) => { if ((s?.user?.id || null) !== (S.user?.id || null)) onSession(s); });
}

async function onSession(session) {
  S.user = session?.user || null; S.role = null; S.pts = []; S.loading = !!S.user; render();
  if (!S.user) return;
  let { data: prof, error } = await sb.from('profiles').select('role,info').eq('id', S.user.id).maybeSingle();
  if (error) { S.noInfo = true; ({ data: prof, error } = await sb.from('profiles').select('role').eq('id', S.user.id).maybeSingle()); }
  if (error || !prof) {
    S.loading = false; S.role = 'err';
    S.err = error ? error.message : 'Профіль не знайдено';
    return render();
  }
  S.role = prof.role === 'doctor' ? 'dr' : 'pt';
  S.me = { full_name: S.user.user_metadata?.full_name || '', ...(prof.info || {}) };
  if (S.me.photo) ensureUrls([{ path: S.me.photo, bucket: 'doctor-photos' }]).then(() => render());
  await loadPatients();
}

async function loadPatients() {
  S.loading = true; render();
  const { data, error } = await sb.from('patients').select('id,patient_email,data,chosen').order('updated_at', { ascending: false });
  if (error) toast('Помилка завантаження: ' + error.message);
  S.pts = (data || []).map(fromRow);
  if (S.role === 'pt') S.pid = S.pts[0]?.id ?? null;
  S.loading = false; render();
}

const timers = {};
function persist(p, now) {
  if (S.demo || !sb || S.role !== 'dr') return;
  clearTimeout(timers[p.id]);
  timers[p.id] = setTimeout(async () => {
    const { error } = await sb.from('patients').update(toRow(p)).eq('id', p.id);
    if (error) toast('Не збереглося: ' + error.message);
  }, now ? 0 : 600);
}

async function createPatient() {
  const p = blankPatient();
  if (S.demo) { p.id = Math.max(0, ...S.pts.map(x => x.id)) + 1; S.pts.unshift(p); return p.id; }
  const { data, error } = await sb.from('patients').insert(toRow(p)).select('id,patient_email,data,chosen').single();
  if (error) { toast('Не вдалося створити: ' + error.message); return null; }
  S.pts.unshift(fromRow(data)); return data.id;
}

async function deletePatient(id) {
  if (!S.demo) { const { error } = await sb.from('patients').delete().eq('id', id); if (error) return toast('Не вдалося видалити: ' + error.message); }
  S.pts = S.pts.filter(p => p.id !== id); go({ view: 'list', pid: null, modal: null }); toast('Пацієнта видалено');
}

// ---------- экраны ----------
const GOOGLE_ICON = `<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;

function vLogin() {
  return `<div class="login">${themeBtn()}<div class="hero"><div class="logo"><i style="background:#fff"></i>Dentplan <span class="small" style="opacity:.8;font-weight:400">робоча назва</span></div>
<div><h1>Три варіанти лікування.<br>Один зрозумілий план для пацієнта.</h1></div></div>
<div class="lform"><h2>Вхід</h2>
${!CONFIGURED ? `<div class="note" style="margin:0">Вхід ще не підключено: потрібно вписати ключі Supabase в config.js.</div>`
  : S.mode === 'signup' ? `<h3 style="margin:0">Реєстрація лікаря</h3>
<form id="sf" style="display:grid;gap:10px"><div><label for="sn">Ім'я та прізвище</label><input id="sn" required autocomplete="name"></div><div><label for="se">Email</label><input id="se" type="email" required autocomplete="email"></div><div><label for="sp">Пароль, мінімум 8 символів</label><input id="sp" type="password" required minlength="8" autocomplete="new-password"></div><button class="p" type="submit" ${S.busy ? 'disabled' : ''}>Зареєструватися</button></form>
<button class="g" data-a="mode-login">← Вже є акаунт? Увійти</button>`
  : `<form id="pf" style="display:grid;gap:10px"><div><label for="pe">Email</label><input id="pe" type="email" required autocomplete="email" placeholder="name@example.com"></div><div><label for="pp">Пароль</label><input id="pp" type="password" required autocomplete="current-password"></div><button class="p" type="submit" ${S.busy ? 'disabled' : ''}>Увійти</button></form>
<button class="g" data-a="mode-signup">Я лікар, зареєструватися</button>
<div class="or">пацієнтам</div>
<p class="small muted" style="margin:0">Увійдіть з поштою, яку ви дали лікарю: через Google або за посиланням у листі.</p>
<button class="gbtn" data-a="google" ${S.busy ? 'disabled' : ''}>${GOOGLE_ICON} Увійти через Google</button>
${S.sent ? `<div class="note" style="margin:0">Ми надіслали посилання для входу на <b>${esc(S.sent)}</b>. Відкрийте лист і натисніть на посилання.</div><button class="g" data-a="resend">Інша пошта</button>`
    : `<form id="mf" style="display:grid;gap:10px"><div><label for="me">Email</label><input id="me" type="email" required autocomplete="email" placeholder="name@example.com"></div><button type="submit" ${S.busy ? 'disabled' : ''}>Надіслати посилання для входу</button></form>`}`}
<div class="or">без входу</div>
<div class="row"><button data-a="demo-dr">Демо: лікар</button><button data-a="demo-pt">Демо: пацієнт</button></div>
<p class="small muted" style="margin:0">Демо на вигаданих даних, нічого не зберігається.</p></div></div>`;
}

function top() {
  const me = S.me || {};
  const name = S.demo ? (S.role === 'dr' ? 'Демо: лікар' : 'Демо: пацієнт') : (S.role === 'dr' ? (me.full_name || S.user?.email) : S.user?.email);
  const ph = me.photo && urls[me.photo];
  const ini = esc((me.full_name || name || '?').split(/[\s@]/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase());
  const who = S.role === 'dr' ? `<button class="g me" data-a="profile"><span class="av xs">${ph ? `<img src="${ph}" alt="">` : ini}</span><span class="me-t"><b>${esc(name)}</b><span class="small muted">${esc(me.spec || 'Лікар')}</span></span></button>` : `<span class="small muted">${esc(name)}</span>`;
  return `${S.demo ? '<div class="demo">Демо-режим: дані вигадані й не зберігаються</div>' : ''}<div class="bar"><button class="g logo" data-a="home"><i></i>Dentplan</button><span class="sp"></span>${themeBtn()}${who}<button class="g" data-a="logout">Вийти</button></div>`;
}

const initials = p => esc(p.name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join(''));
const facePhoto = p => (p.files || []).find(f => f.cat === 'face' && isImg(f)) || (p.files || []).find(f => f.cat === 'intra' && isImg(f));
const avatar = (p, cls = '') => { const f = facePhoto(p); return `<div class="av ${cls}">${f && urls[f.path] ? `<img src="${urls[f.path]}" alt="">` : initials(p)}</div>`; };
async function loadAvatars() {
  const need = S.pts.map(facePhoto).filter(f => f && !urls[f.path]);
  if (!need.length || S.demo) return;
  await ensureUrls(need); if (S.view === 'list' || S.pid) render();
}

function vList() {
  const q = S.q.toLowerCase(); const r = S.pts.filter(p => !q || p.name.toLowerCase().includes(q) || p.phone.includes(q));
  queueMicrotask(loadAvatars);
  return top() + `<div class="wrap"><div class="list-h"><div><h1>Пацієнти</h1><p class="muted" style="margin:6px 0 0">${S.pts.length} у вашому списку</p></div><button class="p" data-a="newp">+ Новий пацієнт</button></div>
<div class="search"><input id="q" placeholder="Пошук за ім'ям або телефоном" value="${esc(S.q)}"></div>
${S.loading ? '<p class="muted">Завантаження…</p>' : r.length ? `<div class="pcards">${r.map(p => `<button class="pcard2" data-open="${p.id}">
<div class="pc-top">${avatar(p)}<div class="pc-name"><b>${esc(p.name)}</b><span class="small muted">${[p.by ? age(p.by) + ' р.' : '', p.phone].filter(Boolean).map(esc).join(' · ')}</span></div></div>
<div class="pc-meta"><div><span class="small muted">Наступний візит</span><div>${esc(p.next || '—')}</div></div><span class="tag ${p.chosen != null ? 'ok' : ''}">${p.chosen != null ? 'Обрано «' + VN[p.chosen] + '»' : esc(p.status)}</span></div>
${p.allergy ? `<div class="pc-warn">⚠ Алергія: ${esc(p.allergy)}</div>` : ''}</button>`).join('')}</div>` : `<div class="empty"><h3>${S.q ? 'Нічого не знайдено' : 'Пацієнтів поки немає'}</h3><p class="muted">${S.q ? 'Спробуйте інше ім\'я або телефон.' : 'Натисніть «Новий пацієнт», щоб створити першу картку.'}</p></div>`}</div>`;
}

const ME_FIELDS = [['full_name', 'ПІБ', 'text', ''], ['spec', 'Спеціалізація', 'text', 'Ортодонт, стоматолог-терапевт…'], ['clinic', 'Клініка', 'text', 'Назва клініки'], ['address', 'Адреса клініки', 'text', 'Місто, вулиця'], ['phone', 'Телефон', 'tel', '+380 …'], ['license', 'Ліцензія / диплом', 'text', 'Номер, рік'], ['exp', 'Досвід, років', 'number', ''], ['hours', 'Години прийому', 'text', 'Пн–Пт 9:00–18:00']];
let meTimer;
function saveMe(now) {
  if (S.demo || !sb) return;
  clearTimeout(meTimer);
  meTimer = setTimeout(async () => {
    if (S.noInfo) return toast('Профіль ще не підключено: запустіть 005_doctor_profile.sql у Supabase');
    const { error } = await sb.from('profiles').update({ info: S.me }).eq('id', S.user.id);
    if (error) toast('Не збереглося: ' + error.message);
  }, now ? 0 : 600);
}
async function uploadMePhoto(file) {
  if (!file) return;
  if (file.size > 5 * 1048576) return toast('Фото більше 5 МБ');
  const path = `${S.demo ? 'demo' : S.user.id}/${Date.now()}-${file.name.replace(/[^\w.\-]+/g, '_')}`;
  if (S.demo) urls[path] = URL.createObjectURL(file);
  else {
    const { error } = await sb.storage.from('doctor-photos').upload(path, file, { contentType: file.type || undefined });
    if (error) return toast('Не вдалося завантажити фото: ' + error.message);
    if (S.me.photo) sb.storage.from('doctor-photos').remove([S.me.photo]);
    await ensureUrls([{ path, bucket: 'doctor-photos' }]);
  }
  S.me.photo = path; saveMe(true); go({});
}
function vProfile() {
  const me = S.me || {}; const ph = me.photo && urls[me.photo];
  const ini = esc((me.full_name || '?').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase());
  return top() + `<div class="wrap prof"><button class="g" data-a="back">← Пацієнти</button>
<div class="prof-h"><label class="prof-ph" title="Змінити фото"><input type="file" accept="image/*" id="mephoto" hidden>${ph ? `<img src="${ph}" alt="">` : `<span>${ini}</span>`}<em>Змінити фото</em></label>
<div><h1>${esc(me.full_name || 'Мій профіль')}</h1><p class="muted" style="margin:6px 0 0">${esc([me.spec, me.clinic].filter(Boolean).join(' · ') || 'Заповніть профіль, його побачать ваші пацієнти')}</p>${ph ? '<button class="g d small" data-a="mephoto-del" style="margin-top:6px;padding-left:0">Видалити фото</button>' : ''}</div></div>
${S.noInfo ? '<div class="note">Щоб зберігати профіль, запустіть у Supabase файл 005_doctor_profile.sql.</div>' : ''}
<div class="sec"><h3>Про мене</h3><div class="grid">${ME_FIELDS.map(([k, l, t, ph2]) => `<div><label for="me_${k}">${l}</label><input id="me_${k}" data-me="${k}" type="${t}" value="${esc(me[k] || '')}" placeholder="${ph2}"></div>`).join('')}
<div><label>Email для входу</label><input value="${esc(S.demo ? 'demo@example.com' : S.user?.email)}" disabled></div></div>
<div style="margin-top:16px"><label for="me_bio">Коротко про себе</label><textarea id="me_bio" data-me="bio" placeholder="Освіта, підхід до лікування, чим займаєтесь">${esc(me.bio || '')}</textarea></div></div>
<p class="small muted" style="margin-top:14px">Зміни зберігаються автоматично.</p></div>`;
}

function vPatient() {
  const p = P(); if (!p) return vList();
  queueMicrotask(loadAvatars);
  const nf = (p.files || []).length;
  const T = [['card', 'Картка'], ['chart', 'Зубна формула'], ['visits', 'Візити' + ((p.visits || []).length ? ` <span class="cnt">${p.visits.length}</span>` : '')], ['plans', 'Плани лікування'], ['files', 'Файли' + (nf ? ` <span class="cnt">${nf}</span>` : '')], ['preview', 'Як бачить пацієнт']];
  return top() + `<div class="pstrip"><div class="pstrip-in">${avatar(p, 'sm')}<div class="ps-name"><b>${esc(p.name)}</b><span class="small muted">${[p.by ? age(p.by) + ' р.' : '', p.sex, p.phone].filter(Boolean).map(esc).join(' · ')}</span></div>
<span class="sp"></span>${p.allergy ? `<span class="chip warn">⚠ Алергія: ${esc(p.allergy)}</span>` : ''}${p.meds ? `<span class="chip">Приймає: ${esc(p.meds)}</span>` : ''}</div></div>
<div class="playout"><nav class="pnav"><button class="g pback" data-a="back">← Усі пацієнти</button>${T.map(([k, n]) => `<button data-tab="${k}" class="${S.tab === k ? 'on' : ''}">${n}</button>`).join('')}</nav>
<main class="pmain">${({ card: tCard, files: tFiles, chart: tChart, visits: tVisits, plans: tPlans, preview: tPrev })[S.tab](p)}</main></div>`;
}

const F = (k, l, t = 'text', ph = '') => `<div><label for="f_${k}">${l}</label><input id="f_${k}" data-f="${k}" type="${t}" value="${esc(P()[k])}" placeholder="${ph}"></div>`;
const TA = (k, l, ph = '') => `<div><label for="f_${k}">${l}</label><textarea id="f_${k}" data-f="${k}" placeholder="${ph}">${esc(P()[k])}</textarea></div>`;
const CB = (k, l) => `<label class="chk"><input type="checkbox" id="f_${k}" data-f="${k}" ${P()[k] ? 'checked' : ''}>${l}</label>`;

function tCard(p) {
  return `<div class="sec"><h3>Основне</h3><div class="grid">${F('name', 'ПІБ')}${F('by', 'Рік народження', 'number')}<div><label for="f_sex">Стать</label><select id="f_sex" data-f="sex">${['Ж', 'Ч'].map(x => `<option ${p.sex === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>${F('phone', 'Телефон', 'tel')}${F('email', 'Email пацієнта (для входу)', 'email', 'з цією поштою пацієнт побачить свій план')}${F('addr', 'Адреса')}${F('doctor', 'Лікуючий лікар')}${F('next', 'Наступний візит')}</div></div>
<div class="sec"><h3>Скарги та анамнез</h3><div class="grid">${TA('complaint', 'Скарги, з чим прийшов')}${TA('hist', 'Попереднє лікування зубів')}</div></div>
<div class="sec"><h3>Здоров'я</h3><div class="grid">${TA('meds', 'Приймає ліки', 'назва, дозування')}${TA('allergy', 'Алергії', 'препарати, анестетики, латекс…')}${TA('chronic', 'Хронічні захворювання')}${TA('habits', 'Звички', 'куріння, бруксизм…')}</div>
<div class="row" style="margin-top:12px;gap:20px">${p.sex === 'Ч' || p.sex === 'М' ? '' : CB('preg', 'Вагітність / годування')}${CB('smoke', 'Курить')}</div></div>
<div class="sec"><h3>Згоди</h3><div style="display:grid;gap:10px">${CB('cons1', 'Обробка персональних даних')}${CB('cons2', 'Інформована згода на лікування')}${CB('cons3', 'Використання фото в портфоліо клініки')}</div></div>
<div class="row" style="margin-top:16px;justify-content:space-between"><span class="small muted">Зміни зберігаються автоматично.</span><button class="g d" data-a="delp">Видалити пацієнта</button></div>`;
}

// ---------- файли ----------
const BUCKET = 'patient-files';
const MAX_MB = 50; // ліміт безкоштовного тарифу Supabase на один файл
const CAT_MB = { face: 200, intra: 200, xray: 200, docs: 50, stl: 50, jaw: 50 }; // великі фото стискаємо в браузері до ≤ 50 МБ // КТ без ліміту: зберігаємо по зрізах
const FCATS = [
  { k: 'face', n: 'Фото обличчя та посмішки', h: 'Анфас, профіль, посмішка, 3/4', fmt: 'JPG, PNG, HEIC', acc: 'image/*,.heic' },
  { k: 'intra', n: 'Внутрішньоротові фото', h: 'Фронтально, бокові, оклюзійні верх і низ', fmt: 'JPG, PNG, HEIC', acc: 'image/*,.heic' },
  { k: 'xray', n: 'Рентген, ОПТГ', h: 'Панорамний знімок, прицільні, ТРГ', fmt: 'JPG, PNG, DICOM (.dcm)', acc: 'image/*,.dcm,application/dicom' },
  { k: 'ct', n: 'КТ (КЛКТ)', h: 'Серія DICOM: архів ZIP, папка або файли. Без обмеження розміру', fmt: 'ZIP, папка або файли DICOM', acc: '' },
  { k: 'stl', n: 'Скани зубів', h: 'Верхня щелепа, нижня щелепа, прикус', fmt: 'STL, PLY, OBJ', acc: '.stl,.ply,.obj' },
  { k: 'jaw', n: 'Рух щелепи', h: 'Записи датчика руху', fmt: 'формат уточнюється', acc: '' },
  { k: 'docs', n: 'Документи', h: 'Згоди, аналізи, висновки інших лікарів', fmt: 'PDF, JPG', acc: '.pdf,image/*' },
];
const urls = {}; // шлях у сховищі -> тимчасове посилання
const isImg = f => /\.(jpe?g|png|gif|webp)$/i.test(f.name);
const mb = b => b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' КБ' : (b / 1048576).toFixed(b < 10485760 ? 1 : 0) + ' МБ';
const fdate = t => new Date(t).toLocaleString('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const ICO_TRASH = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
const ICO_DL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
function tFiles(p) {
  const files = p.files || [];
  queueMicrotask(() => loadUrls(p));
  const tile = f => { const stl = f.cat === 'stl' && isStl(f); const ext = esc(f.name.split('.').pop().toUpperCase().slice(0, 4));
    return `<div class="ftile">
<button class="ft-prev" ${isImg(f) ? `data-view="${esc(f.path)}"` : stl ? `data-3d="${esc(f.path)}"` : f.cat === 'ct' ? `data-ct="${esc(f.path)}"` : ''} ${!isImg(f) && !stl && f.cat !== 'ct' ? 'disabled' : ''} title="${esc(f.name)}">${isImg(f) && urls[f.path] ? `<img src="${urls[f.path]}" alt="">` : `<span class="ft-ext">${stl ? '3D' : f.cat === 'ct' ? 'КТ' : ext}</span>`}</button>
<div class="ft-body"><div class="ft-name" title="${esc(f.name)}">${esc(f.name)}</div><div class="small muted">${mb(f.size)}${f.series ? ` · ${f.parts.length} файлів` : ''} · ${fdate(f.at).split(',')[0]}</div>
<input class="fnote" data-fnote="${esc(f.path)}" value="${esc(f.note || '')}" placeholder="Коментар">
<div class="ft-act">${!isImg(f) && !stl && urls[f.path] ? `<a class="btn g ico" href="${urls[f.path]}" target="_blank" rel="noopener" download="${esc(f.name)}" title="Завантажити" aria-label="Завантажити ${esc(f.name)}">${ICO_DL}</a>` : ''}<button class="g ico del" data-fdel="${esc(f.path)}" title="Видалити" aria-label="Видалити ${esc(f.name)}">${ICO_TRASH}</button></div></div></div>`; };
  return `<div class="fhead"><p class="muted">Перетягніть файли на потрібний розділ або натисніть «Завантажити». Один файл до ${MAX_MB} МБ.</p>
${S.uploading ? `<div class="tag ok">Завантажується: ${esc(S.uploading)}…</div>` : ''}</div>
<div class="frows">${FCATS.map(c => { const list = files.filter(f => f.cat === c.k); return `<section class="frow2" data-drop="${c.k}">
<div class="fr-info"><div class="fcat-h"><h3>${c.n}</h3>${list.length ? `<span class="tag ok">${list.length}</span>` : ''}</div>
<p class="small muted" style="margin:4px 0 0">${c.h}</p><p class="small muted" style="margin:2px 0 12px">${c.fmt}</p>
<label class="fdrop"><input type="file" multiple ${c.acc ? `accept="${c.acc}"` : ''} data-up="${c.k}" hidden><span>+ Завантажити</span><span class="small muted">або перетягніть сюди</span></label>${c.k === 'ct' ? `<label class="lnk" style="margin-top:8px;display:block;text-align:center"><input type="file" webkitdirectory multiple data-up="ct" hidden>+ Завантажити папку з КТ</label>` : ''}${c.k === 'ct' ? `<div class="ct-local small"><span class="muted">Переглянути з комп'ютера, без збереження:</span><label class="lnk"><input type="file" multiple data-ctlocal hidden>архів або файли</label><label class="lnk"><input type="file" webkitdirectory multiple data-ctlocal hidden>папку</label></div>` : ''}
${c.k === 'stl' && list.some(isStl) ? '<button class="p" style="margin-top:10px;width:100%" data-3d="">Відкрити в 3D</button>' : ''}</div>
<div class="fr-files">${list.length ? list.map(tile).join('') : '<div class="fr-empty small muted">Файлів ще немає</div>'}</div></section>`; }).join('')}</div>
<div class="note" style="margin-top:28px">КТ відкривається в браузері: натисніть на файл КТ. Великі КТ (понад ${MAX_MB} МБ) поки можна лише переглянути з комп'ютера, без збереження. Розбір записів руху щелепи буде пізніше.</div>`;
}

// ---------- карта контактів (підказка) ----------
// Для кожної вершини A: відстань до найближчої вершини B (мм), зі знаком: < 0 означає перекриття.
async function nearestMap(A, B, R, onProgress) {
  const pa = A.attributes.position.array, na = A.attributes.normal.array, pb = B.attributes.position.array;
  const box = arr => { const m = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (let i = 0; i < arr.length; i += 3) for (let k = 0; k < 3; k++) { const v = arr[i + k]; if (v < m[k]) m[k] = v; if (v > m[k + 3]) m[k + 3] = v; } return m; };
  const inBox = (m, x, y, z) => x >= m[0] - R && x <= m[3] + R && y >= m[1] - R && y <= m[4] + R && z >= m[2] - R && z <= m[5] + R;
  const ba = box(pa), bb = box(pb), inv = 1 / R, grid = new Map();
  const key = (x, y, z) => (x * 73856093 ^ y * 19349663 ^ z * 83492791) | 0;
  for (let i = 0; i < pb.length; i += 3) {
    const x = pb[i], y = pb[i + 1], z = pb[i + 2]; if (!inBox(ba, x, y, z)) continue;
    const k = key(Math.floor(x * inv), Math.floor(y * inv), Math.floor(z * inv)); let c = grid.get(k); if (!c) grid.set(k, c = []); c.push(i);
  }
  const n = pa.length / 3, out = new Float32Array(n).fill(Infinity), R2 = R * R;
  for (let j = 0; j < n; j++) {
    if (j % 60000 === 0) { onProgress?.(j / n); await new Promise(r => setTimeout(r)); }
    const x = pa[3 * j], y = pa[3 * j + 1], z = pa[3 * j + 2]; if (!inBox(bb, x, y, z)) continue;
    const cx = Math.floor(x * inv), cy = Math.floor(y * inv), cz = Math.floor(z * inv);
    let best = R2, bi = -1;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      const c = grid.get(key(cx + dx, cy + dy, cz + dz)); if (!c) continue;
      for (const i of c) { const ex = pb[i] - x, ey = pb[i + 1] - y, ez = pb[i + 2] - z, d2 = ex * ex + ey * ey + ez * ez; if (d2 < best) { best = d2; bi = i; } }
    }
    if (bi < 0) continue;
    const d = Math.sqrt(best), dot = (pb[bi] - x) * na[3 * j] + (pb[bi + 1] - y) * na[3 * j + 1] + (pb[bi + 2] - z) * na[3 * j + 2];
    out[j] = dot < 0 ? -d : d;
  }
  return out;
}
const CONTACT_LEVELS = [[0.1, [0.85, 0.2, 0.15], 'Контакт (до 0,1 мм)'], [0.3, [0.96, 0.58, 0.12], 'Майже (0,1–0,3 мм)'], [0.6, [0.98, 0.84, 0.3], 'Близько (0,3–0,6 мм)']];
function paintContacts(mesh, dist, on) {
  const g = mesh.geometry, mat = mesh.material;
  if (!on) { mat.vertexColors = false; mat.color.setHex(mesh.userData.base); mat.needsUpdate = true; return; }
  if (!g.attributes.color) {
    const base = new mesh.material.color.constructor(mesh.userData.base), col = new Float32Array(dist.length * 3);
    for (let j = 0; j < dist.length; j++) { const d = dist[j]; const lv = CONTACT_LEVELS.find(l => d <= l[0]); const c = lv ? lv[1] : [base.r, base.g, base.b]; col[3 * j] = c[0]; col[3 * j + 1] = c[1]; col[3 * j + 2] = c[2]; }
    g.setAttribute('color', new mesh.geometry.attributes.position.constructor(col, 3));
  }
  mat.vertexColors = true; mat.color.setHex(0xffffff); mat.needsUpdate = true;
}

// ---------- перегляд файлів (3D і зображення) ----------
const V3COL = [0xa99be0, 0x6fc2b8, 0xe6a3a3, 0xeee6d3];
const ftext = f => f.name + ' ' + (f.note || '');
const isBite = f => /bite|прикус/i.test(ftext(f));
const isStl = f => /\.stl$/i.test(f.name);
const v3color = (f, i) => isBite(f) ? 0xf0a35e : /upper|верх|maxil/i.test(ftext(f)) ? 0xa99be0 : /lower|ниж|mandib/i.test(ftext(f)) ? 0x6fc2b8 : V3COL[i % V3COL.length];
const hex = c => '#' + c.toString(16).padStart(6, '0');
let T3 = null;
async function three() {
  if (!T3) {
    const [THREE, { STLLoader }, { OrbitControls }] = await Promise.all([import('three'), import('three/addons/loaders/STLLoader.js'), import('three/addons/controls/OrbitControls.js')]);
    T3 = { THREE, STLLoader, OrbitControls };
  }
  return T3;
}
async function ensureUrls(list) {
  if (S.demo) return;
  const need = list.filter(f => !urls[f.path]).map(f => f.path);
  if (!need.length) return;
  const { data } = await sb.storage.from(list[0].bucket || BUCKET).createSignedUrls(need, 3600);
  for (const d of data || []) if (d.signedUrl) urls[d.path] = d.signedUrl;
}

// start: шлях файлу або null (= 3D з усіма моделями)
async function openViewer(start) {
  const p = P(), files = p.files || [];
  const stls = files.filter(f => f.cat === 'stl' && isStl(f));
  const imgs = files.filter(isImg);
  const other = files.filter(f => !isImg(f) && !(f.cat === 'stl' && isStl(f)));
  await ensureUrls(files);
  const startFile = files.find(f => f.path === start);
  const V = { mode: startFile && isImg(startFile) ? 'img' : '3d', img: startFile && isImg(startFile) ? startFile : null, on: stls.map(f => start && isStl(startFile || {}) ? f.path === start : !isBite(f)) };
  const catName = k => FCATS.find(c => c.k === k)?.n || '';
  const label = f => esc(f.note || f.name.replace(/\.[^.]+$/, ''));

  const ov = document.createElement('div'); ov.className = 'vw';
  document.body.append(ov); document.body.style.overflow = 'hidden';
  let alive = true, raf = 0, renderer = null, ro = null, meshes = null, fit = null, built = false;
  const jaw = re => stls.findIndex(f => !isBite(f) && re.test(ftext(f)));
  const ui = jaw(/upper|верх|maxil/i), li = jaw(/lower|ниж|mandib/i);
  const C = { on: false, busy: false, prog: 0, dist: null, stats: null };
  const contactSec = () => ui < 0 || li < 0 ? '' : `<div class="vw-sec"><div class="vw-sh">Підказки</div>
<label class="vw-item"><input type="checkbox" data-vw-contact ${C.on ? 'checked' : ''} ${C.busy ? 'disabled' : ''}><span class="vw-n">Карта контактів зубів</span></label>
${C.busy ? `<div class="small muted" style="margin:0 10px">Розрахунок… ${Math.round(C.prog * 100)}%</div>` : ''}
${C.on && C.stats ? `<div class="clegend">${CONTACT_LEVELS.map(l => `<span><i style="background:rgb(${l[1].map(v => Math.round(v * 255)).join(',')})"></i>${l[2]}</span>`).join('')}</div>
<div class="cfind small">${C.stats.contact ? `Зон контакту: ${C.stats.zones}.` : 'Щільних контактів не знайдено.'}${C.stats.over > 0.05 ? ` Найбільше перекриття: ${C.stats.over.toFixed(2).replace('.', ',')} мм.` : ''}<br><span class="muted">Порада: сховайте одну щелепу, щоб краще побачити контакти на іншій.</span></div>` : ''}
<p class="small muted" style="margin:6px 10px 0">Автоматична підказка за сканами, не діагноз. Перевірте клінічно.</p></div>`;

  const side = () => `
${stls.length ? `<div class="vw-sec"><div class="vw-sh">3D-моделі <button class="g small" data-vw-reset ${V.mode !== '3d' ? 'hidden' : ''}>Скинути вигляд</button></div>
${stls.map((f, i) => `<label class="vw-item ${V.mode === '3d' ? '' : 'dim'}"><input type="checkbox" data-vw-on="${i}" ${V.on[i] ? 'checked' : ''}><i class="sw" style="background:${hex(v3color(f, i))}"></i><span class="vw-n">${label(f)}${isBite(f) ? '<span class="small muted"> · прикус</span>' : ''}</span></label>`).join('')}
${V.mode !== '3d' ? '<button class="vw-open" data-vw-3d>Показати 3D</button>' : ''}</div>` : ''}
${imgs.length ? `<div class="vw-sec"><div class="vw-sh">Фото та знімки</div><div class="vw-thumbs">${imgs.map((f, i) => `<button class="vw-th ${V.mode === 'img' && V.img === f ? 'on' : ''}" data-vw-img="${i}" title="${esc(f.name)}">${urls[f.path] ? `<img src="${urls[f.path]}" alt="">` : ''}<span>${label(f)}</span></button>`).join('')}</div></div>` : ''}
${contactSec()}
${other.length ? `<div class="vw-sec"><div class="vw-sh">Інші файли</div>${other.map(f => `<a class="vw-item" ${urls[f.path] ? `href="${urls[f.path]}" target="_blank" rel="noopener"` : ''}><span class="thumb sm">${esc(f.name.split('.').pop().toUpperCase().slice(0, 4))}</span><span class="vw-n">${label(f)}<span class="small muted"><br>${esc(catName(f.cat))}</span></span></a>`).join('')}</div>` : ''}`;

  const title = () => V.mode === '3d' ? '3D-моделі' : label(V.img);
  ov.innerHTML = `<header class="vw-top"><button class="g" data-vw-close>← До файлів</button><nav class="vw-crumbs small muted"><button class="crumb" data-vw-crumb="list">Пацієнти</button> / <button class="crumb" data-vw-crumb="card">${esc(p.name)}</button> / <button class="crumb" data-vw-crumb="files">Файли</button> / <b class="vw-title"></b></nav><span class="sp"></span><button class="g vw-tgl" data-vw-panel>Файли</button></header>
<div class="vw-body"><aside class="vw-side"></aside><main class="vw-main"><div class="vw-stage"><div class="vw-msg"></div></div><div class="vw-hint small muted"></div></main></div>`;
  const $o = s => ov.querySelector(s), stage = $o('.vw-stage'), msg = $o('.vw-msg');

  const paint = () => {
    $o('.vw-side').innerHTML = side();
    $o('.vw-title').textContent = V.mode === '3d' ? '3D-моделі' : (V.img.note || V.img.name);
    $o('.vw-hint').textContent = V.mode === '3d' ? 'Обертати: ліва кнопка миші або палець · Наблизити: коліщатко або два пальці · Зсунути: права кнопка' : `${V.img.name} · ${mb(V.img.size)} · ${fdate(V.img.at)}`;
    stage.querySelector('.vw-img')?.remove();
    if (renderer) renderer.domElement.style.display = V.mode === '3d' ? 'block' : 'none';
    stage.querySelectorAll('.vw-nav,.vw-cnt').forEach(x => x.remove());
    if (V.mode === 'img') { msg.textContent = ''; stage.insertAdjacentHTML('beforeend', `<img class="vw-img" src="${urls[V.img.path] || ''}" alt="">`);
      if (imgs.length > 1) { const i = imgs.indexOf(V.img); stage.insertAdjacentHTML('beforeend', `<button class="vw-nav prev" data-vw-step="-1" aria-label="Попереднє фото">‹</button><button class="vw-nav next" data-vw-step="1" aria-label="Наступне фото">›</button><div class="vw-cnt small">${i + 1} / ${imgs.length}</div>`); } }
    else if (!built) build();
  };

  const close = () => { alive = false; cancelAnimationFrame(raf); ro?.disconnect(); renderer?.dispose(); ov.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', onKey); };
  const step = d => { if (V.mode !== 'img' || imgs.length < 2) return; V.img = imgs[(imgs.indexOf(V.img) + d + imgs.length) % imgs.length]; paint(); };
  const onKey = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); };
  document.addEventListener('keydown', onKey);
  let tx0 = null; stage.addEventListener('touchstart', e => { tx0 = V.mode === 'img' ? e.touches[0].clientX : null; }, { passive: true }); stage.addEventListener('touchend', e => { if (tx0 == null) return; const dx = e.changedTouches[0].clientX - tx0; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); tx0 = null; });

  async function build() {
    built = true;
    if (!stls.length) { msg.textContent = 'Немає 3D-моделей. Завантажте STL у розділ «Скани зубів».'; return; }
    try {
      msg.textContent = 'Завантаження моделей…';
      const { THREE, STLLoader, OrbitControls } = await three();
      const loader = new STLLoader();
      let done = 0;
      const geos = await Promise.all(stls.map(async f => {
        if (!urls[f.path]) throw new Error('немає доступу до ' + f.name);
        const buf = await (await fetch(urls[f.path])).arrayBuffer();
        const g = loader.parse(buf); g.computeVertexNormals();
        msg.textContent = `Завантаження моделей… ${++done} з ${stls.length}`; return g;
      }));
      if (!alive) return;
      msg.textContent = '';
      const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf3f5f5);
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 5000);
      renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); stage.append(renderer.domElement);
      renderer.domElement.style.display = V.mode === '3d' ? 'block' : 'none';
      scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a8a, 1.6));
      const key = new THREE.DirectionalLight(0xffffff, 1.6); camera.add(key); key.position.set(1, 1, 2); scene.add(camera);
      meshes = geos.map((g, i) => { const bite = isBite(stls[i]); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: v3color(stls[i], i), vertexColors: false, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, transparent: bite, opacity: bite ? 0.45 : 1, depthWrite: !bite, polygonOffset: bite, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.userData.base = v3color(stls[i], i); m.renderOrder = bite ? 1 : 0; m.visible = V.on[i]; scene.add(m); return m; });
      const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true;
      fit = () => {
        const b = new THREE.Box3(); meshes.filter(m => m.visible).forEach(m => b.expandByObject(m)); if (b.isEmpty()) meshes.forEach(m => b.expandByObject(m));
        const c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2 || 10;
        const d = r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.05;
        camera.near = d / 100; camera.far = d * 10; camera.updateProjectionMatrix();
        camera.position.set(c.x, c.y - d * 0.35, c.z + d * 0.94); camera.up.set(0, 1, 0); controls.target.copy(c); controls.update();
      };
      const size = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
      ro = new ResizeObserver(size); ro.observe(stage); size(); fit();
      const loop = () => { if (!alive) return; controls.update(); renderer.render(scene, camera); raf = requestAnimationFrame(loop); };
      loop();
    } catch (err) { console.error(err); if (alive) msg.textContent = 'Не вдалося відкрити 3D: ' + (err.message || err); }
  }

  ov.addEventListener('click', e => {
    const b = e.target.closest('[data-vw-step],[data-vw-crumb],[data-vw-close],[data-vw-img],[data-vw-3d],[data-vw-reset],[data-vw-panel]'); if (!b) return;
    if (b.dataset.vwStep) return step(+b.dataset.vwStep);
    if (b.dataset.vwCrumb) { const c = b.dataset.vwCrumb; close(); return c === 'list' ? go({ view: 'list', pid: null }) : go({ tab: c }); }
    if (b.dataset.vwClose !== undefined) return close();
    if (b.dataset.vwPanel !== undefined) return ov.classList.toggle('side-open');
    if (b.dataset.vwReset !== undefined) return fit?.();
    if (b.dataset.vwImg !== undefined) { V.mode = 'img'; V.img = imgs[+b.dataset.vwImg]; ov.classList.remove('side-open'); return paint(); }
    if (b.dataset.vw3d !== undefined) { V.mode = '3d'; ov.classList.remove('side-open'); return paint(); }
  });
  async function toggleContacts(on) {
    C.on = on;
    if (on && !C.dist) {
      if (!meshes) { C.on = false; paint(); return toast('Спочатку дочекайтеся завантаження моделей'); }
      C.busy = true; paint();
      const prog = (base) => v => { const p2 = base + v / 2; if (p2 - C.prog > 0.04) { C.prog = p2; paint(); } };
      const U = meshes[ui].geometry, L = meshes[li].geometry;
      const du = await nearestMap(U, L, 0.6, prog(0)), dl = await nearestMap(L, U, 0.6, prog(0.5));
      if (!alive) return;
      C.dist = { [ui]: du, [li]: dl };
      // зони: грубо, кластери контактних вершин нижньої щелепи по клітинках 3 мм
      const pa = L.attributes.position.array, cells = new Set(); let contact = 0, over = 0;
      for (let j = 0; j < dl.length; j++) { const d = dl[j]; if (d <= 0.1) { contact++; cells.add(Math.round(pa[3 * j] / 3) + ':' + Math.round(pa[3 * j + 1] / 3) + ':' + Math.round(pa[3 * j + 2] / 3)); } if (d < 0) over = Math.max(over, -d); }
      for (const d of du) if (d < 0) over = Math.max(over, -d);
      const seen = new Set(); let zones = 0;
      for (const c of cells) { if (seen.has(c)) continue; zones++; const st = [c]; seen.add(c); while (st.length) { const [a, b, z] = st.pop().split(':').map(Number); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const k = (a + dx) + ':' + (b + dy) + ':' + (z + dz); if (cells.has(k) && !seen.has(k)) { seen.add(k); st.push(k); } } } }
      C.stats = { contact, over, zones }; C.busy = false;
    }
    if (C.dist) { paintContacts(meshes[ui], C.dist[ui], C.on); paintContacts(meshes[li], C.dist[li], C.on); }
    if (V.mode !== '3d') V.mode = '3d';
    paint();
  }
  ov.addEventListener('change', e => {
    if (e.target.dataset.vwContact !== undefined) return toggleContacts(e.target.checked);
    const i = e.target.dataset.vwOn; if (i === undefined) return;
    V.on[+i] = e.target.checked; if (meshes) meshes[+i].visible = e.target.checked;
    if (V.mode !== '3d') { V.mode = '3d'; paint(); }
  });
  paint();
}

async function loadUrls(p) {
  const need = (p.files || []).filter(f => !f.series && !urls[f.path]);
  if (!need.length) return;
  if (S.demo) return;
  const { data } = await sb.storage.from(BUCKET).createSignedUrls(need.map(f => f.path), 3600);
  let got = false;
  for (const d of data || []) if (d.signedUrl) { urls[d.path] = d.signedUrl; got = true; }
  if (got && S.tab === 'files' && P() === p) render();
}

// ---------- КТ ----------
let ctMod;
async function openCTFiles(list, title) {
  if (!list?.length) return;
  if (!('DecompressionStream' in window)) return toast('Оновіть браузер, щоб відкривати КТ');
  ctMod = ctMod || await import('./ct.js');
  const m = document.createElement('div'); m.className = 'ct-load'; m.innerHTML = '<div><b>Відкриваю КТ…</b><p class="small muted" id="ctp">Читаю архів</p></div>'; document.body.append(m);
  try {
    const V = await ctMod.loadVolume(list, (i, n) => { const el = document.getElementById('ctp'); if (el) el.textContent = `Зріз ${i} з ${n}`; });
    m.remove(); ctMod.openCT(V, title);
  } catch (e) { m.remove(); toast('Не вдалося відкрити КТ: ' + (e.message || e)); console.error(e); }
}
// КТ зберігаємо як окремі файли DICOM у папці (обходить ліміт 50 МБ на файл)
async function uploadCT(p, list) {
  ctMod = ctMod || await import('./ct.js');
  const parts = [];
  for (const f of list) {
    if (await ctMod.isZip(f)) { for (const en of await ctMod.zipEntries(f)) parts.push({ name: en.name, size: en.size, read: async () => new Blob([await ctMod.zipRead(f, en)]) }); }
    else parts.push({ name: f.webkitRelativePath || f.name, size: f.size, read: async () => f });
  }
  const keep = parts.filter(x => x.size > 0 && !/(^|\/)(\.|__MACOSX)|\.(exe|dll|ini|inf|lnk|bat|cmd|ds_store)$/i.test(x.name));
  if (!keep.length) return toast('Не знайдено файлів КТ');
  const title = list.length === 1 ? list[0].name : (list[0].webkitRelativePath?.split('/')[0] || 'КТ');
  const dir = `${p.id}/ct/${Date.now()}`;
  const names = []; let size = 0, done = 0, fail = 0, i = 0;
  const worker = async () => { while (i < keep.length) { const x = keep[i++], nm = String(names.length).padStart(5, '0') + '_' + x.name.split('/').pop().replace(/[^\w.\-]+/g, '_');
    try { const blob = await x.read(); if (blob.size > MAX_MB * 1048576) { fail++; continue; }
      if (S.demo) urls[dir + '/' + nm] = URL.createObjectURL(blob);
      else { const { error } = await sb.storage.from(BUCKET).upload(dir + '/' + nm, blob, { contentType: 'application/dicom' }); if (error) { fail++; continue; } }
      names.push(nm); size += blob.size; } catch (e) { fail++; }
    go({ uploading: `КТ, файл ${++done} з ${keep.length}` }); } };
  go({ uploading: `КТ, файл 0 з ${keep.length}` });
  await Promise.all(Array.from({ length: 6 }, worker));
  if (!names.length) { go({ uploading: null }); return toast('Не вдалося завантажити КТ'); }
  p.files = p.files || [];
  p.files.unshift({ cat: 'ct', series: true, path: dir, parts: names.sort(), name: title, size, at: new Date().toISOString(), by: S.demo ? 'Демо' : S.user?.email, note: '' });
  persist(p, true); go({ uploading: null });
  toast(fail ? `КТ збережено, але ${fail} файлів не завантажилось` : `КТ збережено: ${names.length} файлів`);
}
async function openCTStored(path) {
  const p = P(), f0 = (p.files || []).find(x => x.path === path);
  if (f0?.series) {
    const paths = f0.parts.map(n => path + '/' + n);
    if (!S.demo) { for (let k = 0; k < paths.length; k += 200) { const { data } = await sb.storage.from(BUCKET).createSignedUrls(paths.slice(k, k + 200), 3600); (data || []).forEach(d => { if (d.signedUrl) urls[d.path] = d.signedUrl; }); } }
    const lazy = paths.filter(x => urls[x]).map(x => ({ name: x, size: 2048, slice: () => null, url: urls[x] }));
    if (!lazy.length) return toast('Немає доступу до файлів КТ');
    return openCTFiles(lazy, f0.note || f0.name);
  }
  const f = f0; if (!f) return;
  if (!urls[path]) await loadUrls(p);
  if (!urls[path]) return toast('Немає доступу до файлу');
  toast('Завантажую КТ…');
  try { const blob = await (await fetch(urls[path])).blob(); openCTFiles([new File([blob], f.name)], f.note || f.name); } catch (e) { toast('Не вдалося завантажити КТ'); }
}

// велике фото -> JPEG ≤ 45 МБ, якість висока
async function shrinkImage(file) {
  try {
    const bmp = await createImageBitmap(file);
    for (const [maxSide, q] of [[10000, .93], [8000, .9], [6000, .88], [4500, .85]]) {
      const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
      const cv = new OffscreenCanvas(w, h); cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
      const blob = await cv.convertToBlob({ type: 'image/jpeg', quality: q });
      if (blob.size < 45 * 1048576) return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
    }
  } catch (e) { console.error(e); }
  return null;
}
async function uploadFiles(cat, list) {
  const p = P(); if (!p || !list?.length) return;
  if (cat === 'ct') return uploadCT(p, list);
  p.files = p.files || [];
  let ok = 0;
  for (let file of list) {
    const lim = CAT_MB[cat] || MAX_MB;
    if (file.size > lim * 1048576) { toast(`«${file.name}» більше ${lim} МБ, такий файл не завантажується`); continue; }
    if (file.size > 45 * 1048576) { if (!/\.(jpe?g|png|webp|heic|heif|tiff?)$/i.test(file.name)) { toast(`«${file.name}» більше ${MAX_MB} МБ, такий файл поки не завантажується`); continue; }
      go({ uploading: file.name + ' (стискаю)' }); const small = await shrinkImage(file); if (!small) { toast(`Не вдалося стиснути «${file.name}»`); continue; } file = small; }
    const safe = file.name.replace(/[^\w.\-]+/g, '_');
    const path = `${p.id}/${cat}/${Date.now()}-${safe}`;
    go({ uploading: file.name });
    if (S.demo) urls[path] = URL.createObjectURL(file);
    else {
      const { error } = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined });
      if (error) { toast('Не вдалося завантажити: ' + error.message); continue; }
    }
    p.files.unshift({ cat, path, name: file.name, size: file.size, at: new Date().toISOString(), by: S.demo ? 'Демо' : S.user?.email, note: '' });
    ok++;
  }
  persist(p, true);
  go({ uploading: null });
  if (ok) toast('Завантажено файлів: ' + ok);
}

async function deleteFile(path) {
  const p = P();
  const f0 = p.files.find(f => f.path === path), all = f0?.series ? f0.parts.map(n => path + '/' + n) : [path];
  if (!S.demo) for (let k = 0; k < all.length; k += 500) { const { error } = await sb.storage.from(BUCKET).remove(all.slice(k, k + 500)); if (error) return toast('Не вдалося видалити: ' + error.message); }
  p.files = p.files.filter(f => f.path !== path); delete urls[path];
  persist(p, true); go({ modal: null }); toast('Файл видалено');
}

// ---------- тема ----------
const themeNow = () => localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const applyTheme = () => { const t = themeNow(); document.documentElement.style.colorScheme = t; document.documentElement.classList.toggle('dark', t === 'dark'); };
applyTheme();
const themeBtn = () => `<button class="g theme-b" data-a="theme" title="${themeNow() === 'dark' ? 'Денна тема' : 'Нічна тема'}" aria-label="${themeNow() === 'dark' ? 'Денна тема' : 'Нічна тема'}">${themeNow() === 'dark' ? '☀' : '☾'}</button>`;

// ---------- малюнки зубів ----------
const SURF_COL = { car: '#e59a00', fil: '#3b82f6' };
const SURF_NAME = { O: 'Жувальна / ріжучий край', M: 'Медіальна', D: 'Дистальна', V: 'Вестибулярна', L: 'Оральна' };
const isUpper = n => Math.floor(n / 10) <= 2;
const TW = { 1: 26, 2: 21, 3: 24, 4: 25, 5: 24, 6: 36, 7: 34, 8: 31 };
// яка поверхня в якій частині (на екрані)
const surfAt = (n, pos) => {
  if (pos === 'c') return 'O';
  const q = Math.floor(n / 10), up = q <= 2, leftHalf = q === 1 || q === 4;
  if (pos === 't') return up ? 'V' : 'L';
  if (pos === 'b') return up ? 'L' : 'V';
  if (pos === 'r') return leftHalf ? 'M' : 'D';
  return leftHalf ? 'D' : 'M';
};
// вигляд зверху (жувальна поверхня), поділений на 5 поверхонь
function occlSVG(n, surf = {}, f = [], big = false) {
  const t = n % 10, has = k => f.includes(k), sc = has('milk') ? .82 : 1;
  const w = TW[t] * sc, h = ({ 1: 12, 2: 11, 3: 16, 4: 21, 5: 20, 6: 30, 7: 29, 8: 27 }[t]) * sc;
  const x0 = 20 - w / 2, y0 = 20 - h / 2, rr = t <= 2 ? h / 2 : t === 3 ? h / 2.2 : t <= 5 ? h / 2.1 : 9 * sc;
  const ix = t <= 3 ? w * .34 : w * .22, iy = t <= 3 ? h * .2 : h * .24;
  const id = `oc${n}${big ? 'b' : ''}`;
  const tri = { t: `20,20 ${x0 - 2},${y0 - 2} ${x0 + w + 2},${y0 - 2}`, r: `20,20 ${x0 + w + 2},${y0 - 2} ${x0 + w + 2},${y0 + h + 2}`, b: `20,20 ${x0 + w + 2},${y0 + h + 2} ${x0 - 2},${y0 + h + 2}`, l: `20,20 ${x0 - 2},${y0 + h + 2} ${x0 - 2},${y0 - 2}` };
  const fill = pos => SURF_COL[surf[surfAt(n, pos)]] || '#fff';
  const attr = pos => big ? `data-surf="${surfAt(n, pos)}" class="sf"` : '';
  const ttl = pos => `<title>${SURF_NAME[surfAt(n, pos)]}</title>`;
  const fis = t <= 3 ? '' : t <= 5 ? `<path class="fis" d="M${20 - ix} 20 Q20 ${20 + iy * .5} ${20 + ix} 20"/>` : `<path class="fis" d="M${20 - ix} ${20 - iy * .5} L20 20 L${20 + ix} ${20 - iy * .6} M20 20 L${20 + ix * .3} ${20 + iy}"/>`;
  const miss = has('miss');
  return `<svg class="occl ${big ? 'big' : ''} ${miss ? 'miss' : ''} ${has('root') ? 'rootonly' : ''}" viewBox="0 0 40 40" aria-hidden="${big ? 'false' : 'true'}"><defs><clipPath id="${id}"><rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="${rr}"/></clipPath></defs>
<g clip-path="url(#${id})">${['t', 'r', 'b', 'l'].map(p => `<polygon points="${tri[p]}" fill="${fill(p)}" ${attr(p)}>${ttl(p)}</polygon>`).join('')}<rect x="${20 - ix}" y="${20 - iy}" width="${ix * 2}" height="${iy * 2}" rx="${Math.min(ix, iy)}" fill="${fill('c')}" ${attr('c')}>${ttl('c')}</rect>${fis}${has('fis') ? `<circle class="fdot" cx="${20 - ix * .4}" cy="20" r="1.3"/><circle class="fdot" cx="${20 + ix * .4}" cy="20" r="1.3"/>` : ''}</g>
<rect class="ol ${CROWNS.some(has) ? 'cr' : ''}" x="${x0}" y="${y0}" width="${w}" height="${h}" rx="${rr}"/>${miss ? `<path class="x" d="M8 8L32 32M32 8L8 32"/>` : ''}</svg>`;
}
// вигляд збоку: коронка + корені (для верхніх дзеркально)
function toothSVG(n, f = []) {
  const t = n % 10, up = isUpper(n);
  const has = k => f.includes(k);
  const w = TW[t];
  const ch = { 1: 30, 2: 28, 3: 32, 4: 26, 5: 25, 6: 24, 7: 23, 8: 22 }[t];
  const rl = { 1: 46, 2: 42, 3: 54, 4: 44, 5: 44, 6: 40, 7: 38, 8: 32 }[t];
  const nr = t <= 3 ? 1 : t <= 5 ? (up && t === 4 ? 2 : 1) : up ? 3 : 2;
  const L = 20 - w / 2, Rr = 20 + w / 2, top = 40 - ch, cerv = 40;
  let crown;
  if (t <= 3) crown = `M${L + 1} ${cerv} C${L - 1.5} ${top + 14} ${L + 1} ${top + 2} 20 ${top} C${Rr - 1} ${top + 2} ${Rr + 1.5} ${top + 14} ${Rr - 1} ${cerv} Z`;
  else { const k = t <= 5 ? 2 : t === 8 ? 3 : 4, seg = (w - 2) / k; let d = `M${L + 1.5} ${cerv} C${L - 1} ${cerv - 6} ${L - 1} ${top + 8} ${L + 1} ${top + 4}`; for (let i = 0; i < k; i++) { const xa = L + 1 + i * seg; d += ` Q${xa + seg / 2} ${top - 4} ${xa + seg} ${top + 4}`; } crown = d + ` C${Rr + 1} ${top + 8} ${Rr + 1} ${cerv - 6} ${Rr - 1.5} ${cerv} Z`; }
  let roots = '';
  if (has('imp')) roots = `<g class="imp-s"><path d="M15 ${cerv} L25 ${cerv} L23 ${cerv + rl} L17 ${cerv + rl} Z"/>${[8, 16, 24, 32, 40].filter(y => y < rl).map(y => `<line x1="14.5" y1="${cerv + y}" x2="25.5" y2="${cerv + y - 3}"/>`).join('')}</g>`;
  else {
    const span = w - 10;
    for (let i = 0; i < nr; i++) {
      const cx = nr === 1 ? 20 : L + 5 + span * i / (nr - 1), rw = nr === 1 ? Math.min(w * 0.6, 13) : 9, len = rl - (nr === 3 && i === 1 ? 6 : 0), tilt = nr === 1 ? 0 : (i - (nr - 1) / 2) * 3;
      roots += `<path class="root" d="M${cx - rw / 2} ${cerv - 1} C${cx - rw / 2} ${cerv + len * .55} ${cx - 1.2 + tilt} ${cerv + len} ${cx + tilt} ${cerv + len} C${cx + 1.2 + tilt} ${cerv + len} ${cx + rw / 2} ${cerv + len * .55} ${cx + rw / 2} ${cerv - 1} Z"/>`;
      const cv = has('endo') ? 'canal' : has('cpart') ? 'canal part' : has('c0') ? 'canal open' : '';
      if (cv) roots += `<path class="${cv}" d="M${cx} ${cerv + 2} L${cx + tilt * (has('cpart') ? .5 : 1)} ${has('cpart') ? cerv + len * .5 : cerv + len - 3}"/>`;
      if (has('ap1') || has('ap2') || has('ap3')) roots += `<circle class="apex" cx="${cx + tilt}" cy="${cerv + len + 1}" r="${has('ap3') ? 7 : has('ap2') ? 5 : 3.2}"/>`;
      if (has('post') && i === 0) roots += `<path class="post" d="M${cx} ${cerv - 6} L${cx + tilt * .4} ${cerv + len * .45}"/>`;
    }
  }
  const rootOnly = has('root');
  const ck = CROWNS.find(has);
  const crownCls = 'crown' + (ck ? ' cr ' + ck : has('ven') ? ' ven' : '') + (has('disc') ? ' disc' : '') + (rootOnly ? ' gone' : '');
  const extra = (has('car') ? `<circle class="car-dot" cx="20" cy="${top + ch * 0.45}" r="3"/>` : '')
    + (has('cerv') ? `<circle class="cerv-dot" cx="${L + 5}" cy="${cerv - 4}" r="2.6"/>` : '')
    + (has('wedge') ? `<path class="wedge" d="M${Rr - 1} ${cerv - 8} L${Rr - 6} ${cerv - 4} L${Rr - 1} ${cerv - 1} Z"/>` : '')
    + (has('cfil') ? `<rect class="cfil" x="${20 - 3}" y="${cerv - 6}" width="8" height="4.5" rx="1.5"/>` : '')
    + (has('pulp') ? `<ellipse class="pulp" cx="20" cy="${cerv - ch * .3}" rx="${Math.min(w * .18, 5)}" ry="${ch * .18}"/>` : '')
    + (has('inlay') ? `<path class="inlay" d="M${20 - 4} ${cerv + 1} L${20 + 4} ${cerv + 1} L${20 + 2.5} ${cerv - ch * .45} L${20 - 2.5} ${cerv - ch * .45} Z"/>` : '')
    + (has('abut') || has('heal') ? `<rect class="${has('abut') ? 'abut' : 'heal'}" x="${20 - 5}" y="${cerv - (has('abut') ? 9 : 4)}" width="10" height="${has('abut') ? 9 : 4}" rx="1.5"/>` : '')
    + (has('calc') || has('calc2') ? `<path class="calc" d="M${L + 1} ${cerv - 2} L${Rr - 1} ${cerv - 2}" style="stroke-width:${has('calc2') ? 4.5 : 2.5}"/>` : '');
  const sc = has('milk') ? ' translate(20 40) scale(.82) translate(-20 -40)' : '';
  const flip = `transform="${up ? 'translate(0 80) scale(1 -1)' : ''}${sc}"`;
  const miss = has('miss');
  return `<svg class="tsvg ${miss ? 'miss' : ''} ${has('ret') ? 'ret' : ''}" viewBox="0 ${up ? -16 : 0} 40 96" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g ${flip}>${roots}<path class="${crownCls}" d="${crown}"/>${rootOnly ? '' : extra}</g>${miss ? `<path class="x" d="M6 ${up ? 6 : 10} L34 ${up ? 70 : 74} M34 ${up ? 6 : 10} L6 ${up ? 70 : 74}"/>` : ''}</svg>`;
}
// розкриті вкладки в панелі зуба: за замовчуванням ті, де є позначки, і «Ураження»
const isOpenG = (g, n) => S.openG && g in S.openG ? S.openG[g] : n > 0 || g === 'les' || g === 'need';

// ---------- малюнок зубів (векторний файл Марін) ----------
const ART = { W: 1474, H: 1067 };
const ART_X = (() => { const up = { 18: 65, 17: 165, 16: 280, 15: 380, 14: 452, 13: 527, 12: 597, 11: 672, 21: 755, 22: 828, 23: 897, 24: 968, 25: 1043, 26: 1147, 27: 1266, 28: 1366 }, lo = { 48: 66, 47: 183, 46: 307, 45: 406, 44: 482, 43: 565, 42: 633, 41: 686, 31: 743, 32: 796, 33: 860, 34: 942, 35: 1022, 36: 1120, 37: 1253, 38: 1369 }; const out = {};
  for (const m of [up, lo]) { const ks = Object.keys(m).map(Number).sort((a, b) => m[a] - m[b]); ks.forEach((k, i) => { const l = i ? (m[ks[i - 1]] + m[k]) / 2 : 8, r = i < ks.length - 1 ? (m[k] + m[ks[i + 1]]) / 2 : 1424; out[k] = [l, r - l]; }); }
  out[11][1] = 716 - out[11][0]; out[21][1] = out[21][0] + out[21][1] - 716; out[21][0] = 716; out[41][1] = 716 - out[41][0]; out[31][1] = out[31][0] + out[31][1] - 716; out[31][0] = 716;
  return out; })();
const ART_Y = { up: { side: [28, 268], occ: [302, 108] }, lo: { occ: [584, 122], side: [708, 330] } };
const artBox = (n, part) => { const [x, w] = ART_X[n], [y, h] = ART_Y[isUpper(n) ? 'up' : 'lo'][part]; return { x, y, w, h }; };
const artBg = b => `background-image:url(teeth.svg);background-size:${(ART.W / b.w * 100).toFixed(3)}% auto;background-position:${(b.x / (ART.W - b.w) * 100).toFixed(3)}% ${(b.y / (ART.H - b.h) * 100).toFixed(3)}%;aspect-ratio:${b.w}/${b.h}`;
function artSide(n, f = []) {
  const b = artBox(n, 'side'), up = isUpper(n), has = k => f.includes(k), w = b.w, h = b.h, cx = w / 2;
  // зони у координатах клітинки
  const junc = up ? 160 : 140, apex = up ? 22 : 300, crown = up ? [150, 262] : [20, 160];
  const ck = CROWNS.find(has);
  let o = '';
  if (ck || has('disc')) { const col = ck ? FK(ck)[2] : '#a1887f'; o += `<rect x="${w * .12}" y="${crown[0]}" width="${w * .76}" height="${crown[1] - crown[0]}" rx="${w * .2}" fill="${col}" fill-opacity="${ck === 'tcr' ? .18 : .32}" stroke="${col}" stroke-width="3" ${ck === 'tcr' ? 'stroke-dasharray="8 6"' : ''}/>`; }
  if (has('ven')) o += `<path d="M${w * .18} ${crown[up ? 1 : 0] + (up ? -8 : 8)} Q${cx} ${up ? crown[1] + 4 : crown[0] - 4} ${w * .82} ${crown[up ? 1 : 0] + (up ? -8 : 8)}" stroke="#5b7cfa" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  const cv = has('endo') ? ['#ec4899', 1, ''] : has('cpart') ? ['#f472b6', .5, ''] : has('c0') ? ['#94a3b8', 1, 'stroke-dasharray="6 6"'] : null;
  if (cv) o += `<path d="M${cx} ${junc} L${cx} ${junc + (apex - junc) * cv[1]}" stroke="${cv[0]}" stroke-width="5" stroke-linecap="round" ${cv[2]}/>`;
  if (has('post')) o += `<path d="M${cx} ${junc + (up ? 10 : -10)} L${cx} ${junc + (apex - junc) * .4}" stroke="#475569" stroke-width="8" stroke-linecap="round"/>`;
  const ap = has('ap3') ? 22 : has('ap2') ? 16 : has('ap1') ? 10 : 0;
  if (ap) o += `<circle cx="${cx}" cy="${apex}" r="${ap}" fill="rgba(220,38,38,.25)" stroke="#dc2626" stroke-width="2.5"/>`;
  if (has('pulp')) o += `<ellipse cx="${cx}" cy="${(crown[0] + crown[1]) / 2 + (up ? -10 : 10)}" rx="${w * .1}" ry="18" fill="#e11d48" fill-opacity=".75"/>`;
  if (has('car')) o += `<circle cx="${cx}" cy="${(crown[0] + crown[1]) / 2 + (up ? 20 : -20)}" r="10" fill="#e59a00" stroke="#fff" stroke-width="2"/>`;
  if (has('cerv')) o += `<circle cx="${w * .28}" cy="${junc + (up ? 10 : -10)}" r="8" fill="#d4580a" stroke="#fff" stroke-width="2"/>`;
  if (has('cfil')) o += `<rect x="${cx - 12}" y="${junc + (up ? 2 : -18)}" width="24" height="14" rx="4" fill="#60a5fa"/>`;
  if (has('wedge')) o += `<path d="M${w * .86} ${junc - 12} L${w * .7} ${junc} L${w * .86} ${junc + 12}Z" fill="#0891b2"/>`;
  if (has('calc') || has('calc2')) o += `<path d="M${w * .16} ${junc} L${w * .84} ${junc}" stroke="#8d6e3f" stroke-width="${has('calc2') ? 12 : 7}" stroke-linecap="round"/>`;
  if (has('imp')) { const y0 = junc, y1 = apex + (up ? 30 : -30); o += `<path d="M${cx - 16} ${y0} L${cx + 16} ${y0} L${cx + 9} ${y1} L${cx - 9} ${y1}Z" fill="#bfe6e1" stroke="#0e8f87" stroke-width="3"/>${[.2, .4, .6, .8].map(t => { const y = y0 + (y1 - y0) * t; return `<path d="M${cx - 17} ${y} L${cx + 17} ${y + (up ? 8 : -8)}" stroke="#0e8f87" stroke-width="3"/>`; }).join('')}`; }
  if (has('abut') || has('heal')) o += `<rect x="${cx - 14}" y="${junc + (up ? 0 : -26)}" width="28" height="26" rx="5" fill="${has('abut') ? '#0f766e' : '#5eead4'}"/>`;
  if (has('miss')) o += `<path d="M${w * .15} 30 L${w * .85} ${h - 30} M${w * .85} 30 L${w * .15} ${h - 30}" stroke="#5d6168" stroke-width="5" stroke-linecap="round"/>`;
  const cls = ['art'], st = [];
  if (has('miss')) cls.push('a-miss'); else if (has('imp')) cls.push(up ? 'a-noroot-up' : 'a-noroot-lo'); else if (has('root')) cls.push(up ? 'a-nocrown-up' : 'a-nocrown-lo');
  if (has('ret')) cls.push('a-ret'); if (has('milk')) cls.push('a-milk');
  return `<span class="art-c side"><span class="${cls.join(' ')}" style="${artBg(b)}"></span><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${o}</svg></span>`;
}
function artOcc(n, surf = {}, f = []) {
  const b = artBox(n, 'occ'), w = b.w, h = b.h, has = k => f.includes(k), cx = w / 2, cy = h / 2, rx = w * .4, ry = Math.min(h * .4, w * .42), id = 'ao' + n;
  const P = { t: `${cx},${cy} 0,0 ${w},0`, r: `${cx},${cy} ${w},0 ${w},${h}`, b: `${cx},${cy} ${w},${h} 0,${h}`, l: `${cx},${cy} 0,${h} 0,0` };
  let o = `<defs><clipPath id="${id}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath></defs><g clip-path="url(#${id})">`;
  for (const p of ['t', 'r', 'b', 'l']) { const c = SURF_COL[surf[surfAt(n, p)]]; if (c) o += `<polygon points="${P[p]}" fill="${c}" fill-opacity=".72"/>`; }
  const co = SURF_COL[surf.O]; if (co) o += `<ellipse cx="${cx}" cy="${cy}" rx="${rx * .45}" ry="${ry * .45}" fill="${co}" fill-opacity=".8"/>`;
  o += '</g>';
  if (CROWNS.some(has)) o += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#8b5cf6" stroke-width="4"/>`;
  if (has('fis')) o += `<circle cx="${cx - 8}" cy="${cy}" r="4" fill="#a67c00"/><circle cx="${cx + 8}" cy="${cy}" r="4" fill="#a67c00"/>`;
  if (has('miss')) o += `<path d="M${w * .25} ${h * .2} L${w * .75} ${h * .8} M${w * .75} ${h * .2} L${w * .25} ${h * .8}" stroke="#5d6168" stroke-width="4" stroke-linecap="round"/>`;
  return `<span class="art-c occ"><span class="art ${has('miss') || has('root') ? 'a-miss' : ''} ${has('milk') ? 'a-milk' : ''}" style="${artBg(b)}"></span><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${o}</svg></span>`;
}
const chartStyle = () => localStorage.getItem('chartStyle') || 'art';
const DRAWN = ['car', ...CROWNS, 'endo', 'cpart', 'c0', 'ap1', 'ap2', 'ap3', 'post', 'pulp', 'cfil', 'inlay', 'abut', 'heal', 'imp', 'miss', 'ven', 'ret', 'root', 'milk', 'disc', 'cerv', 'wedge', 'fis', 'calc', 'calc2', 'ph', 'g0'];
const ico = b => `<svg class="lsym" viewBox="0 0 20 20" aria-hidden="true">${b}</svg>`;
const LEGSYM = [
  ['Карієс', ico('<rect x="4" y="4" width="12" height="12" rx="4" fill="#fff" stroke="#b7bcbc"/><path d="M4 4h12v4H4z" fill="#e59a00" clip-path="inset(0 round 4px)"/><circle cx="10" cy="11" r="2.5" fill="#e59a00"/>')],
  ['Пломба', ico('<rect x="4" y="4" width="12" height="12" rx="4" fill="#fff" stroke="#b7bcbc"/><rect x="7" y="7" width="6" height="6" rx="2" fill="#3b82f6"/>')],
  ['Коронка', ico('<rect x="4" y="4" width="12" height="12" rx="4" fill="#e4dafd" stroke="#8b5cf6" stroke-width="1.6"/>')],
  ['Канал запломбований', ico('<path d="M10 3v14" stroke="#ec4899" stroke-width="2.6" stroke-linecap="round"/>')],
  ['Періодонтит', ico('<circle cx="10" cy="10" r="5.5" fill="rgba(220,38,38,.25)" stroke="#dc2626"/>')],
  ['Імплант', ico('<path d="M7 3h6l-1 14H8z" fill="#bfe6e1" stroke="#0e8f87"/><path d="M6.5 7h7M6.8 10.5h6.4M7.2 14h5.6" stroke="#0e8f87"/>')],
  ['Немає зуба', ico('<path d="M4 4l12 12M16 4L4 16" stroke="#5d6168" stroke-width="2" stroke-linecap="round"/>')],
  ['Корінь зуба', ico('<rect x="4" y="4" width="12" height="12" rx="4" fill="none" stroke="#9aa" stroke-dasharray="2 2"/>')],
  ['Потрібно зробити', '<span class="need-ico">1</span>']];
const QNAME = { 1: 'Верхня щелепа, праворуч', 2: 'Верхня щелепа, ліворуч', 3: 'Нижня щелепа, ліворуч', 4: 'Нижня щелепа, праворуч' };
function toothCard(p, s, t) {
  if (!t) return `<aside class="tpanel tcard empty"><h3>Карточка зуба</h3><p class="muted" style="margin:0">Натисніть на зуб на схемі, щоб відкрити його карточку: стан зуба, лікування та історію змін.</p></aside>`;
  const x = normTooth(t), tab = S.ttab || 'state', nNeed = S.draft.need.length, hist = (x.hist || []).slice().reverse();
  const head = `<div class="tc-head"><div class="tc-pic">${chartStyle() === 'art' ? (isUpper(s) ? artSide(s, S.draft.find) + artOcc(s, S.draft.surf, S.draft.find) : artOcc(s, S.draft.surf, S.draft.find) + artSide(s, S.draft.find)) : toothSVG(s, S.draft.find) + occlSVG(s, S.draft.surf, S.draft.find)}</div>
<div class="tc-t"><h3>Зуб ${s}</h3><div class="small muted">${QNAME[Math.floor(s / 10)] || ''}</div>${S.draft.find.length ? `<div class="acc-dots" style="margin-top:6px">${S.draft.find.map(k => FK(k) ? `<i style="background:${FK(k)[2]}" title="${FK(k)[1]}"></i>` : '').join('')}</div>` : '<div class="small muted" style="margin-top:4px">Позначок немає</div>'}</div>
<div class="tc-btns"><button class="g ico" data-a="tfull" title="${S.tfull ? 'Згорнути' : 'Розгорнути на весь екран'}" aria-label="${S.tfull ? 'Згорнути' : 'Розгорнути'}">${S.tfull ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>' : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>'}</button><button class="g ico" data-a="tclose" title="Закрити" aria-label="Закрити карточку">✕</button></div></div>
<div class="tc-tabs"><button class="${tab === 'state' ? 'on' : ''}" data-ttab="state">Стан зуба</button><button class="${tab === 'tx' ? 'on' : ''}" data-ttab="tx">Лікування${nNeed ? ` <span class="acc-n">${nNeed}</span>` : ''}</button></div>`;
  const state = `<div class="tp-blk"><div class="tp-t">Поверхні</div><div class="surf-ed">${occlSVG(s, S.draft.surf, S.draft.find, true)}<div class="small muted">Натискайте на ділянку: карієс → пломба → чисто.<div class="surf-leg"><span><i style="background:${SURF_COL.car}"></i>Карієс</span><span><i style="background:${SURF_COL.fil}"></i>Пломба</span></div></div></div></div>
<div class="tp-blk"><div class="tp-t">Що маємо</div>${FGROUPS.map(([g, gn]) => { const items = FIND.filter(f => f[3] === g), on = items.filter(f => S.draft.find.includes(f[0])), open = isOpenG(g, on.length); return `<div class="acc ${open ? 'open' : ''}"><button class="acc-h" data-grp="${g}"><span>${gn}</span>${on.length ? `<span class="acc-dots">${on.map(f => `<i style="background:${f[2]}" title="${f[1]}"></i>`).join('')}</span>` : ''}<span class="acc-c">${open ? '−' : '+'}</span></button>${open ? `<div class="clist">${items.map(([k, n, c, , ex]) => { const fs = FSETS[ex]; if (fs) { if (Object.keys(fs[1])[0] !== k) return ''; return `<div class="fset"><div class="fset-l">${fs[0]}</div><div class="chips">${Object.entries(fs[1]).map(([kk, lbl]) => `<button class="chip ${S.draft.find.includes(kk) ? 'on' : ''}" data-dchip="${kk}" style="--c:${FK(kk)[2]}">${lbl}</button>`).join('')}</div></div>`; } return `<label class="chk"><input type="checkbox" data-dfind="${k}" ${S.draft.find.includes(k) ? 'checked' : ''}><i class="mk" style="background:${c}"></i>${n}</label>`; }).join('')}</div>` : ''}</div>`; }).join('')}</div>
<div><label for="tn">Нотатка лікаря</label><textarea id="tn">${esc(S.draft.n)}</textarea></div>`;
  const tx = `<div class="tp-blk"><div class="tp-t">Що потрібно зробити</div><div class="clist">${TPROC.map(v => `<label class="chk"><input type="checkbox" data-dneed="${esc(v)}" ${S.draft.need.includes(v) ? 'checked' : ''}>${v}</label>`).join('')}</div><p class="small muted" style="margin:6px 0 0">Попередній список, уточнимо з лікарем. Обране потрапить у плани лікування.</p></div>
<div class="tp-blk"><div class="tp-t">Історія змін</div>${hist.length ? `<ul class="tc-hist">${hist.map(h => `<li><span class="small muted">${fdate(h.at)}${h.by ? ' · ' + esc(h.by) : ''}</span>${h.add?.length ? `<div><b>Додано:</b> ${h.add.map(k => FK(k)?.[1] || k).join(', ')}</div>` : ''}${h.rem?.length ? `<div><b>Прибрано:</b> ${h.rem.map(k => FK(k)?.[1] || k).join(', ')}</div>` : ''}${h.need?.length ? `<div><b>Зробити:</b> ${h.need.map(esc).join(', ')}</div>` : ''}${h.n ? `<div class="muted">«${esc(h.n)}»</div>` : ''}</li>`).join('')}</ul>` : '<p class="small muted" style="margin:0">Змін ще немає. Після «Застосувати» тут з\'явиться запис з датою.</p>'}</div>`;
  return `${S.tfull ? '<div class="tc-back" data-a="tfull"></div>' : ''}<div class="tc-scrim" data-a="tclose"></div><aside class="tpanel tcard ${S.tfull ? 'full' : ''}">${head}<div class="tc-body">${tab === 'state' ? state : tx}</div>
<div class="tp-act">${S.dirty ? '<span class="tag a">не збережено</span>' : ''}<button class="p" data-a="tapply">Застосувати до зуба ${s}</button>${S.dirty ? '<button class="g" data-a="tcancel">Скасувати</button>' : ''}</div></aside>`;
}

// ---------- історія: стан формули на дату ----------
const day = iso => (iso || '').slice(0, 10);
const fday = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
function teethAt(p, d) {
  const out = {};
  for (const [n, t0] of Object.entries(p.teeth)) {
    const x = normTooth(t0), h = x.hist || [];
    let find = [...(x.find || [])], surf = { ...(x.surf || {}) }, need = [...(x.need || [])];
    for (let k = h.length - 1; k >= 0; k--) { const e = h[k]; if (day(e.at) <= d) break;
      if (e.snapPrev) { find = [...e.snapPrev.find]; surf = { ...e.snapPrev.surf }; } else find = find.filter(f => !(e.add || []).includes(f)).concat(e.rem || []);
      need = []; }
    out[n] = { find, surf, need, n: x.n, hist: [] };
  }
  return out;
}
const histDays = p => { const s = new Set(); Object.values(p.teeth).forEach(t => (t.hist || []).forEach(e => s.add(day(e.at)))); (p.visits || []).forEach(v => v.date && s.add(v.date)); return [...s].sort(); };
const sameT = (a, b) => JSON.stringify([...(a.find || [])].sort()) === JSON.stringify([...(b.find || [])].sort()) && JSON.stringify(a.surf || {}) === JSON.stringify(b.surf || {});
const planIdx = p => p.chosen ?? p.rec ?? 1;
function planProgress(p) { const v = planIdx(p), items = p.plans[v] || [], done = new Set((p.visits || []).flatMap(x => x.plan || [])); const k = items.filter((_, i) => done.has(`${v}:${i}`)).length; return { v, items, done, k, pct: items.length ? Math.round(k / items.length * 100) : 0 }; }

function tVisits(p) {
  const vs = [...(p.visits || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const pr = planProgress(p);
  const teethOn = d => { const r = []; Object.entries(p.teeth).forEach(([n, t]) => (t.hist || []).forEach(e => { if (day(e.at) === d) r.push([n, e]); })); return r; };
  const fileChip = f => `<button class="vchip" ${isImg(f) ? `data-view="${esc(f.path)}"` : f.cat === 'stl' ? `data-3d="${esc(f.path)}"` : f.cat === 'ct' ? `data-ct="${esc(f.path)}"` : ''}>📎 ${esc(f.note || f.name)}</button>`;
  const card = v => { const ed = S.vedit === v.id, tt = teethOn(v.date), files = (p.files || []).filter(f => (v.files || []).includes(f.path));
    if (ed) return `<article class="visit ed ${v.ext ? 'ext' : ''}"><div class="v-dot"></div><div class="v-body">
<div class="v-grid"><div><label>Дата</label><input type="date" data-vf="date" data-vid="${v.id}" value="${esc(v.date)}"></div><div><label>Лікар</label><input data-vf="doctor" data-vid="${v.id}" value="${esc(v.doctor)}"></div><div><label>Клініка</label><input data-vf="clinic" data-vid="${v.id}" value="${esc(v.clinic)}"></div></div>
<label class="chk" style="margin:10px 0"><input type="checkbox" data-vext="${v.id}" ${v.ext ? 'checked' : ''}>Запис з іншої клініки</label>
<label>Що зробили</label><textarea data-vf="note" data-vid="${v.id}" placeholder="Скарги, що зробили, рекомендації">${esc(v.note)}</textarea>
${pr.items.length ? `<div class="v-sub">Виконані етапи плану «${VN[pr.v]}»</div><div class="clist">${pr.items.map((it, i) => `<label class="chk"><input type="checkbox" data-vplan="${pr.v}:${i}" data-vid="${v.id}" ${(v.plan || []).includes(`${pr.v}:${i}`) ? 'checked' : ''}>${esc(it[1])}${it[0] ? ` (зуб ${it[0]})` : ''}</label>`).join('')}</div>` : ''}
${(p.files || []).length ? `<div class="v-sub">Прикріплені файли</div><div class="clist v-files">${p.files.map(f => `<label class="chk"><input type="checkbox" data-vfile="${esc(f.path)}" data-vid="${v.id}" ${(v.files || []).includes(f.path) ? 'checked' : ''}>${esc(f.note || f.name)} <span class="small muted">· ${FCATS.find(c => c.k === f.cat)?.n || ''}</span></label>`).join('')}</div>` : '<p class="small muted">Щоб прикріпити висновок чи знімок, спершу завантажте його у «Файли».</p>'}
<div class="row" style="margin-top:12px"><button class="p" data-a="vdone">Готово</button><span class="sp"></span><button class="g ico del" data-vdel="${v.id}" title="Видалити візит" aria-label="Видалити візит">${ICO_TRASH}</button></div></div></article>`;
    return `<article class="visit ${v.ext ? 'ext' : ''}"><div class="v-dot"></div><div class="v-body"><div class="v-head"><div><div class="v-date">${fday(v.date)}</div><div class="small muted">${esc(v.doctor || '')}${v.clinic ? ' · ' + esc(v.clinic) : ''}</div></div>${v.ext ? '<span class="tag ext-tag">Інша клініка</span>' : ''}<span class="sp"></span><button class="g small" data-vedit="${v.id}">Редагувати</button></div>
${v.note ? `<p class="v-note">${esc(v.note)}</p>` : ''}
${tt.length ? `<div class="v-row"><span class="v-k">Зуби</span>${tt.map(([n, e]) => `<button class="vchip tooth-chip" data-gotooth="${n}" title="${esc([...(e.add || []).map(k => '+ ' + (FK(k)?.[1] || k)), ...(e.rem || []).map(k => '− ' + (FK(k)?.[1] || k))].join(', '))}"><b>${n}</b> ${(e.add || []).map(k => FK(k) ? `<i style="background:${FK(k)[2]}"></i>` : '').join('')}</button>`).join('')}</div>` : ''}
${(v.plan || []).length ? `<div class="v-row"><span class="v-k">Етапи</span>${v.plan.map(k => { const [pv, i] = k.split(':'), it = p.plans[pv]?.[i]; return it ? `<span class="vchip done">✓ ${esc(it[1])}</span>` : ''; }).join('')}</div>` : ''}
${files.length ? `<div class="v-row"><span class="v-k">Файли</span>${files.map(fileChip).join('')}</div>` : ''}</div></article>`; };
  return `<div class="vis-wrap"><div class="vis-top sec">
<div class="row" style="justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap"><div><h3>Історія візитів</h3><p class="small muted" style="margin:4px 0 0">Зміни у формулі автоматично підтягуються до візиту з тією ж датою.</p></div><button class="p" data-a="vnew">+ Новий візит</button></div>
${pr.items.length ? `<div class="prog"><div class="row" style="justify-content:space-between"><span>Виконання плану «${VN[pr.v]}»</span><b>${pr.pct}%</b></div><div class="prog-bar"><i style="width:${pr.pct}%"></i></div><div class="small muted">${pr.k} з ${pr.items.length} етапів</div></div>` : ''}</div>
<div class="timeline">${vs.length ? vs.map(card).join('') : '<p class="muted">Візитів ще немає. Натисніть «Новий візит».</p>'}</div></div>`;
}
function tChart(p) {
  const days = histDays(p), hd = S.hdate && days.includes(S.hdate) ? S.hdate : null, cmp = S.cmp && days.length;
  const TT = hd ? teethAt(p, hd) : p.teeth;
  const s = hd || cmp ? null : S.sel, t = s && p.teeth[s];
  const tooth = (n, T = TT, ro = !!hd, ref = hd ? p.teeth : null) => { const x = normTooth(T[n]); const chg = ref && !sameT(x, normTooth(ref[n])); const f = x.find || []; const nd = (x.need || []).length; const up = isUpper(n);
    const sv = Object.values(x.surf || {});
    const other = f.filter(k => FK(k) && !DRAWN.includes(k) && !(k === 'fil' && sv.includes('fil')));
    const segs = `<span class="segs">${other.map(k => `<i style="background:${FK(k)[2]}"></i>`).join('')}</span>`;
    const art = chartStyle() === 'art';
    const parts = art ? [artSide(n, f), artOcc(n, x.surf, f), `<b>${n}</b>`, segs] : [toothSVG(n, f), occlSVG(n, x.surf, f), `<b>${n}</b>`, segs];
    return `<button class="tooth ${up ? 'up' : 'lo'} ${!ro && S.sel == n ? 'sel' : ''} ${art ? 'is-art' : ''} ${chg ? 'chg' : ''} ${ro ? 'ro' : ''}" style="--i:${n % 10};${art ? `flex:${ART_X[n][1]} 1 0` : ''}" ${ro ? 'tabindex="-1"' : `data-tooth="${n}"`} title="${n}${f.length ? ': ' + f.map(k => FK(k)[1]).join(', ') : ''}${nd ? ' · зробити: ' + x.need.join(', ') : ''}">${(up ? parts : parts.reverse()).join('')}${nd ? `<span class="need">${nd}</span>` : ''}</button>`; };
  const w8 = n => !!(p.wisdom === true || (p.w8 || {})[n]);
  const any8 = [18, 28, 38, 48].some(w8);
  const half = (list, ...o) => list.map(n => n % 10 !== 8 ? tooth(n, ...o) : w8(n) ? tooth(n, ...o) : any8 ? '<div></div>' : '').join('');
  const row = (list, ...o) => `<div class="jaw-half">${half(list.slice(0, 8), ...o)}</div><div class="jaw-mid"></div><div class="jaw-half">${half(list.slice(8), ...o)}</div>`;
  const jaws = (...o) => `<div class="jaw-lbl">Верхня щелепа</div><div class="jaw ${chartStyle() === 'art' ? 'art-jaw' : ''}" style="--n:${n8}">${row(UPPER, ...o)}</div><div class="jaw lo ${chartStyle() === 'art' ? 'art-jaw' : ''}" style="--n:${n8}">${row(LOWER, ...o)}</div><div class="jaw-lbl">Нижня щелепа</div>`;
  const hi = hd ? days.indexOf(hd) : days.length;
  const tl = days.length ? `<div class="tl"><span class="small muted">Історія</span><input type="range" min="0" max="${days.length}" value="${cmp ? days.length : hi}" data-hslider ${cmp ? 'disabled' : ''} aria-label="Стан формули на дату"><b class="tl-d">${cmp ? '' : hd ? fday(hd) : 'Зараз'}</b><div class="seg"><button class="${!cmp ? 'on' : ''}" data-cmp="0">Одна</button><button class="${cmp ? 'on' : ''}" data-cmp="1">Було / Стало</button></div></div>${hd ? `<div class="tl-note">Стан на ${fday(hd)}. Підсвічено зуби, що змінилися відтоді. Редагування вимкнено, <button class="lnk" data-a="hnow">повернутися до «Зараз»</button>.</div>` : ''}` : '';
  const first = days[0], before = cmp ? teethAt(p, (() => { const d = new Date(first + 'T12:00:00'); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); })()) : null;
  const cnt = list => list.filter(n => n % 10 !== 8 || w8(n)).length;
  const n8 = any8 ? 8 : 7;
  return `<div class="chart-wrap ${cmp || hd ? 'solo' : ''}"><div class="chart">
<div class="chart-h"><h3>Зубна формула</h3><span class="muted small">${cnt(UPPER) + cnt(LOWER)} зубів</span><span class="sp"></span><div class="seg" role="group" aria-label="Вигляд формули"><button class="${chartStyle() === 'art' ? 'on' : ''}" data-cstyle="art">Малюнок</button><button class="${chartStyle() === 'schema' ? 'on' : ''}" data-cstyle="schema">Схема</button></div></div>
${tl}
${cmp ? `<div class="cmp"><div class="cmp-col"><div class="cmp-h">Було <span class="muted">до ${fday(first)}</span></div>${jaws(before, true, p.teeth)}</div><div class="cmp-col"><div class="cmp-h">Стало <span class="muted">зараз</span></div>${jaws(p.teeth, true, before)}</div></div>` : jaws()}
<div class="chart-foot">
<div class="legend sym">${LEGSYM.map(([n, svg]) => `<span>${svg}${n}</span>`).join('')}</div>
${(() => { const used = new Set(); Object.values(p.teeth).forEach(t => (t.find || []).forEach(k => used.add(k))); const l = FIND.filter(f => used.has(f[0]) && !DRAWN.includes(f[0]) && f[0] !== 'fil'); return l.length ? `<div class="legend"><span class="muted">Інші позначки (смужка під зубом):</span>${l.map(([, n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join('')}</div>` : ''; })()}

<div class="w8"><span class="muted">Зуби мудрості</span>${[18, 28, 38, 48].map(n => `<label class="pill ${w8(n) ? 'on' : ''}"><input type="checkbox" data-w8="${n}" ${w8(n) ? 'checked' : ''} hidden>${n}</label>`).join('')}</div>
</div></div>
${cmp || hd ? '' : toothCard(p, s, t)}</div>`;
}

// ---------- Помічник плану (Claude через Supabase Edge Function) ----------
// Приклад відповіді лише для демо-режиму (без виклику Claude).
const AI_DEMO = { summary: 'Скупченість фронтальних зубів, ймовірний гінгівіт, глибокий карієс 36 з підозрою на пульпіт. Для точного плану потрібні ОПТГ та прицільний знімок 36.',
  problems: [{ title: 'Глибокий карієс, ймовірний пульпіт', teeth: [36], basis: 'У формулі: «потрібне лікування, глибокий карієс»' }, { title: 'Скупченість фронтальних зубів, рецидив після брекетів', teeth: [], basis: 'Скарга пацієнта, брекети в 14 років без ретейнера' }, { title: 'Ймовірний гінгівіт', teeth: [], basis: 'Скарга: кровоточать ясна' }],
  warnings: ['Алергія на лідокаїн: обрати інший анестетик (наприклад, артикаїн після консультації алерголога)', 'Гіпотиреоз, приймає L-тироксин: уточнити компенсацію'],
  missing: ['ОПТГ', 'Прицільний знімок 36', 'Внутрішньоротові фото'],
  basic: { items: [{ tooth: 0, name: 'Консультація, діагностика', price: 800, note: '' }, { tooth: 0, name: 'Професійна гігієна', price: 1500, note: '' }, { tooth: 36, name: 'Лікування каналів', price: 4500, note: '' }, { tooth: 36, name: 'Пломба', price: 2000, note: 'Ціна орієнтовна' }, { tooth: 0, name: 'Брекети метал, 1 щелепа', price: 25000, note: '' }, { tooth: 0, name: 'Ретейнер', price: 3000, note: '' }], months: 18, visits: 20, why: 'Мінімально необхідне: санація, лікування 36, вирівнювання однієї щелепи.' },
  optimal: { items: [{ tooth: 0, name: 'Консультація, діагностика', price: 800, note: '' }, { tooth: 0, name: 'Професійна гігієна', price: 1500, note: '' }, { tooth: 36, name: 'Лікування каналів', price: 4500, note: '' }, { tooth: 36, name: 'Коронка металокераміка', price: 6000, note: '' }, { tooth: 0, name: 'Брекети кераміка, 1 щелепа', price: 35000, note: '' }, { tooth: 0, name: 'Ретейнер', price: 3000, note: '' }], months: 18, visits: 18, why: 'Коронка захистить 36 після лікування каналів, керамічні брекети менш помітні.' },
  improved: { items: [{ tooth: 0, name: 'Консультація, діагностика', price: 800, note: '' }, { tooth: 0, name: 'Професійна гігієна', price: 1500, note: '' }, { tooth: 36, name: 'Лікування каналів', price: 4500, note: '' }, { tooth: 36, name: 'Коронка цирконій', price: 10000, note: '' }, { tooth: 0, name: 'Елайнери, курс', price: 90000, note: '' }, { tooth: 0, name: 'Ретейнер', price: 3000, note: '' }], months: 14, visits: 10, why: 'Найкраща естетика й комфорт, менше візитів.' },
  recommended: 1, recommended_why: 'Надійно зберігає 36 і дає хорошу естетику за помірну ціну.',
  patient_text: 'Ми бачимо, що передні зуби знову змістилися після брекетів, а ясна кровоточать через запалення. В одному нижньому зубі глибокий карієс, і його варто лікувати якнайшвидше, щоб зберегти зуб. Варіанти відрізняються матеріалами, помітністю апаратів і тривалістю лікування. Лікар допоможе обрати той, що підходить саме вам.',
  aftercare: ['Чистіть зуби двічі на день м’якою щіткою', 'Щодня користуйтеся флосом або іригатором', 'Приходьте на гігієну раз на 6 місяців', 'Після зняття брекетів носіть ретейнер постійно'] };

const AI_KEYS = ['basic', 'optimal', 'improved'];
// Знеособлені дані: без імені, телефону, пошти, адреси.
function aiPayload(p) {
  const vis = n => n % 10 !== 8 || p.wisdom === true || (p.w8 || {})[n];
  const teeth = ADULT_TEETH.filter(vis).map(n => { const t = normTooth(p.teeth[n] || { find: [] });
    const surf = Object.entries(t.surf || {}).map(([k, v]) => `${SURF_NAME[k] || k}: ${v === 'car' ? 'карієс' : 'пломба'}`);
    const o = { tooth: n }; if (t.find.length) o.findings = t.find.map(k => FK(k)?.[1]).filter(Boolean); if (surf.length) o.surfaces = surf; if ((t.need || []).length) o.doctor_wants = t.need; if (t.n) o.note = t.n;
    return o; }).filter(o => Object.keys(o).length > 1);
  const cnt = {}; (p.files || []).forEach(f => { const c = FCATS.find(x => x.k === f.cat)?.n || f.cat; (cnt[c] = cnt[c] || []).push(f.note || f.name); });
  return {
    age: age(p.by) || null, sex: p.sex,
    complaint: p.complaint, history: p.hist, medications: p.meds, allergies: p.allergy, chronic_conditions: p.chronic, habits: p.habits,
    pregnant: !!p.preg, smoker: !!p.smoke,
    doctor_signs_and_hypotheses: p.signs || '',
    tooth_chart_fdi: { teeth_with_findings: teeth, other_teeth: 'healthy or not charted', wisdom_teeth_shown: [18, 28, 38, 48].filter(vis) },
    files_available: cnt,
    current_plans_draft: Object.fromEntries(AI_KEYS.map((k, v) => [k, (p.plans[v] || []).map(x => ({ tooth: x[0], name: x[1], price: x[2] }))])),
    clinic_price_list_uah: Object.fromEntries(PRICE),
  };
}
async function runAI(p) {
  if (S.demo || !sb) { go({ aiBusy: p.id }); await new Promise(r => setTimeout(r, 1200)); p.ai = { at: new Date().toISOString(), model: 'демо', draft: structuredClone(AI_DEMO), share: false }; S.aiOpen = true; toast('Демо: приклад чернетки, не справжня відповідь'); return go({ aiBusy: null }); }
  if (!(p.signs || '').trim() && !(p.complaint || '').trim()) return toast('Опишіть скарги або ознаки');
  go({ aiBusy: p.id });
  const { data, error } = await sb.functions.invoke('plan-assistant', { body: { patient: aiPayload(p) } });
  let msg = '';
  if (error) { try { msg = (await error.context?.json())?.error || ''; } catch { } msg = msg || (/Failed to send|fetch/i.test(error.message) ? 'Помічник ще не підключений або немає зв\'язку' : error.message); }
  if (!error && data?.draft) { p.ai = { at: new Date().toISOString(), model: data.model, draft: data.draft, share: false }; persist(p, true); S.aiOpen = true; toast('Чернетку готово'); }
  else toast(msg || 'Не вдалося отримати чернетку');
  go({ aiBusy: null });
}
function applyAI(p) {
  const d = p.ai?.draft; if (!d) return;
  p.plans = AI_KEYS.map(k => (d[k]?.items || []).map(x => [x.tooth || 0, x.name, Math.max(0, Math.round(x.price || 0))]));
  p.months = AI_KEYS.map(k => d[k]?.months || 0); p.vcnt = AI_KEYS.map(k => d[k]?.visits || 0);
  if ([0, 1, 2].includes(d.recommended)) p.rec = d.recommended;
  p.ai.applied = new Date().toISOString(); persist(p, true);
}
function aiDraft(p) {
  const a = p.ai, d = a?.draft; if (!d) return '';
  const when = new Date(a.at).toLocaleString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const ul = (arr, cls = '') => arr?.length ? `<ul class="ai-ul ${cls}">${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  if (S.aiOpen === false) return `<div class="ai-d ai-min"><span class="small muted">Чернетка від ${when}${a.applied ? ' · перенесено у плани' : ''}</span><button class="g small" data-a="ai-open">Показати</button></div>`;
  return `<div class="ai-d"><div class="row" style="justify-content:space-between"><b>Чернетка помічника</b><span class="small muted">${when} · підказка, не діагноз<button class="g small" data-a="ai-open">Згорнути</button></span></div>
<p>${esc(d.summary)}</p>
${d.warnings?.length ? `<div class="ai-warn"><b>Зверніть увагу</b>${ul(d.warnings)}</div>` : ''}
${d.problems?.length ? `<div class="ai-sub">Ймовірні проблеми</div><ul class="ai-ul">${d.problems.map(x => `<li><b>${esc(x.title)}</b>${x.teeth?.length ? ` <span class="muted">· зуб${x.teeth.length > 1 ? 'и' : ''} ${x.teeth.join(', ')}</span>` : ''}<div class="small muted">${esc(x.basis)}</div></li>`).join('')}</ul>` : ''}
${d.missing?.length ? `<div class="ai-sub">Чого бракує для точнішого плану</div>${ul(d.missing)}` : ''}
<div class="ai-vars">${AI_KEYS.map((k, v) => { const x = d[k] || { items: [] }, tot = (x.items || []).reduce((s, i) => s + (i.price || 0), 0); return `<div class="ai-var ${d.recommended === v ? 'rec' : ''}"><div class="row" style="justify-content:space-between"><b>${VN[v]}</b>${d.recommended === v ? '<span class="tag ok">Радить помічник</span>' : ''}</div>
<div class="small muted">${rub(tot)} · ${x.months} міс. · ${x.visits} візитів</div><p class="small">${esc(x.why)}</p>
<ol>${(x.items || []).map(i => `<li><div class="ai-it"><span>${i.tooth ? `<span class="muted">${i.tooth}</span> ` : ''}${esc(i.name)}${i.note ? `<div class="small muted">${esc(i.note)}</div>` : ''}</span><span class="pr">${rub(i.price || 0)}</span></div></li>`).join('')}</ol></div>`; }).join('')}</div>
${d.recommended_why ? `<p class="small"><b>Чому «${VN[d.recommended]}»:</b> ${esc(d.recommended_why)}</p>` : ''}
<div class="ai-sub">Пояснення для пацієнта</div><p class="ai-pt">${esc(d.patient_text)}</p>
${d.aftercare?.length ? `<div class="ai-sub">Поради з догляду</div>${ul(d.aftercare)}` : ''}
<div class="row" style="margin-top:12px;flex-wrap:wrap"><button class="p" data-a="ai-apply">Перенести у плани</button><label class="chk" style="margin:0"><input type="checkbox" data-aishare ${a.share ? 'checked' : ''}>Показати пацієнту пояснення і поради</label><span class="sp"></span><button class="g d" data-a="ai-del">Видалити чернетку</button></div>
<p class="small muted" style="margin:8px 0 0">Перевірте все перед тим, як показувати пацієнту. Ви можете виправити пункти та ціни у планах нижче.</p></div>`;
}

function tPlans(p) {
  const tots = p.plans.map(sum), mx = Math.max(...tots, 1), busy = S.aiBusy === p.id;
  return `<div class="ai-plan"><div class="ai-plan-h"><h3>Помічник плану</h3><span class="tag ok">Claude</span></div>
<label for="signs">Скарги та ознаки, ваші припущення</label><textarea id="signs" data-f="signs" placeholder="Наприклад: біль у СНЩС, ознаки бруксизму, патологічне стирання, відсутнє іклове ведення, відсутні зуби 36, 46">${esc(p.signs || '')}</textarea>
<div class="row" style="margin-top:10px"><button class="p" data-a="ai-run" ${busy ? 'disabled' : ''}>${busy ? '<span class="spin"></span> Помічник думає, до 2 хв…' : p.ai ? 'Скласти нову чернетку' : 'Запропонувати план у 3 варіантах'}</button><span class="small muted">Помічник врахує картку, формулу, список файлів і ваші ознаки. Ім'я та контакти пацієнта не передаються. Це підказка, не діагноз.</span></div>
${aiDraft(p)}</div>
<div class="row" style="justify-content:space-between;margin-top:16px"><p class="muted" style="margin:0">Три варіанти поруч. Ціни приблизні.</p><div class="row"><label for="ps" style="margin:0">Прайс:</label><select id="ps" style="width:auto">${PRICE.map((x, i) => `<option value="${i}">${esc(x[0])} · ${rub(x[1])}</option>`).join('')}</select></div></div>
<div class="plans">${p.plans.map((pl, v) => `<div class="plan ${p.rec === v ? 'rec' : ''}"><header><div class="row" style="justify-content:space-between"><h3>${VN[v]}</h3>${p.rec === v ? '<span class="tag ok">Рекомендуємо</span>' : `<button class="g small" data-rec="${v}">Зробити рекомендованим</button>`}</div>
<div class="small muted">${VD[v]}</div><div class="tot">${rub(tots[v])}</div><div class="meter"><i style="width:${tots[v] / mx * 100}%"></i></div></header>
<ul>${pl.length ? pl.map((x, i) => `<li><span class="muted" style="width:30px">${x[0] || '—'}</span><span>${esc(x[1])}</span><span class="pr">${rub(x[2])}</span><button class="g d" data-rm="${v}:${i}" aria-label="Прибрати">×</button></li>`).join('') : '<li class="muted">Порожньо. Додайте з прайсу або із зубної формули.</li>'}</ul>
<footer><button data-addp="${v}">+ Додати обране з прайсу</button><div class="kv"><span>Термін</span><span><input data-mo="${v}" type="number" value="${p.months[v]}" style="width:70px;padding:4px 6px"> міс.</span></div><div class="kv"><span>Візитів</span><span><input data-vi="${v}" type="number" value="${p.vcnt[v]}" style="width:70px;padding:4px 6px"></span></div></footer></div>`).join('')}</div>
${p.chosen != null ? `<div class="note">Пацієнт обрав «${VN[p.chosen]}».</div>` : ''}
<div class="row" style="margin-top:16px"><button data-tab="preview">Подивитися як пацієнт</button><span class="small muted">${p.email ? `Пацієнт побачить план, увійшовши з поштою ${esc(p.email)}` : 'Впишіть email пацієнта в картці, щоб він міг увійти й побачити план.'}</span></div>`;
}

function patientView(p, inDoc) {
  const tots = p.plans.map(sum);
  queueMicrotask(() => loadUrls(p));
  const first = esc(p.name.split(' ')[1] || p.name);
  const faces = (p.files || []).filter(f => f.cat === 'face' && isImg(f));
  const ph = (f, lbl) => f && urls[f.path] ? `<figure class="pp-ph"><img src="${urls[f.path]}" alt=""><figcaption>${esc(f.note || lbl)}</figcaption></figure>` : `<figure class="pp-ph ph"><span>${lbl}</span><figcaption>Фото з'явиться після візиту</figcaption></figure>`;
  // що знайдено: з зубної формули
  const byF = {}; Object.entries(p.teeth || {}).forEach(([n, t]) => (t.find || []).forEach(k => { if (FK(k) && !['ph', 'g0'].includes(k)) (byF[k] = byF[k] || []).push(n); }));
  const found = Object.entries(byF);
  const after = v => `<div class="pp-after ph"><span>Як буде після</span><small>Візуалізація «${VN[v]}» з'явиться пізніше</small></div>`;
  const nowImg = faces[0] && urls[faces[0].path] ? `<img src="${urls[faces[0].path]}" alt="">` : '<span>Зараз</span>';
  return `<div class="pp ${inDoc ? 'in-doc' : ''}">
<section class="pp-hero"><div><div class="small muted">Вітаємо, ${first}</div><h2>Ваш план лікування</h2><p class="muted">${p.doctor ? `Лікар: ${esc(p.doctor)} · ` : ''}Найближчий візит: ${esc(p.next || '—')}</p></div>
<div class="pp-kpis"><div><b>${p.plans.filter(x => x.length).length || 3}</b><span>варіанти на вибір</span></div><div><b>${found.length}</b><span>знахідок</span></div><div><b>${rub(Math.min(...tots.filter(Boolean), Infinity) === Infinity ? 0 : Math.min(...tots.filter(Boolean)))}</b><span>від</span></div></div></section>

<section class="pp-sec"><h3>Ваша посмішка зараз</h3><div class="pp-photos">${['Анфас', 'Посмішка', 'Профіль', 'Зуби зблизька'].map((l, i) => ph(faces[i], l)).join('')}</div></section>

<section class="pp-sec pp-2"><div><h3>Що ми знайшли</h3>${p.complaint ? `<p><b>Ваша скарга:</b> ${esc(p.complaint)}</p>` : ''}
${found.length ? `<ul class="pp-found">${found.map(([k, ns]) => `<li><i style="background:${FK(k)[2]}"></i><span>${FK(k)[1]}</span><span class="muted">зуб${ns.length > 1 ? 'и' : ''} ${ns.join(', ')}</span></li>`).join('')}</ul>` : '<p class="muted">Лікар ще заповнює зубну формулу.</p>'}
<div class="pp-ph-txt">Тут буде пояснення простими словами: що це означає і чому важливо лікувати.</div></div>
${p.ai?.share && p.ai.draft ? `<div class="pp-ai"><h3>Пояснення лікаря</h3><p>${esc(p.ai.draft.patient_text)}</p>${p.ai.draft.aftercare?.length ? `<h4 style="margin:12px 0 6px">Поради з догляду</h4><ul class="ai-ul">${p.ai.draft.aftercare.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<p class="small muted">Остаточне рішення ухвалюєте ви разом з лікарем.</p></div>` : `<div class="pp-ai"><h3>Рекомендації</h3><p class="muted">Тут з'явиться пояснення лікаря простими словами: що знайшли, чому це важливо і чим відрізняються варіанти.</p><p class="small muted">Остаточне рішення ухвалюєте ви разом з лікарем.</p></div>`}</section>

<section class="pp-sec"><h3>Оберіть варіант</h3><p class="muted" style="margin-top:4px">Порівняйте, як виглядатиме результат, скільки коштує і скільки триває.</p>
<div class="pp-plans">${p.plans.map((pl, v) => `<div class="pp-plan ${S.pvar === v ? 'on' : ''}" data-pv="${v}" role="button" tabindex="0">
<div class="row" style="justify-content:space-between"><h3>${VN[v]}</h3>${p.rec === v ? '<span class="tag ok">Лікар рекомендує</span>' : ''}</div>
<div class="small muted">${VD[v]}</div>
<div class="pp-ba"><div class="pp-now">${nowImg}</div>${after(v)}</div>
<div class="pp-price">${rub(tots[v])}</div><div class="small muted">${p.months[v]} міс. · ${p.vcnt[v]} візитів</div>
<ul class="steps">${pl.length ? pl.map(x => `<li><i></i><span>${esc(x[1])}${x[0] ? ` (зуб ${x[0]})` : ''}</span></li>`).join('') : '<li class="muted">Лікар ще складає цей варіант</li>'}</ul></div>`).join('')}</div>
${p.chosen != null ? `<div class="pcard" style="background:var(--mist)">Ви обрали «${VN[p.chosen]}». Клініка зв'яжеться з вами.</div>` : `<button class="p pp-choose" data-a="choose" ${inDoc ? 'disabled title="Обирає сам пацієнт"' : ''}>Обрати «${VN[S.pvar]}»</button>`}</section>

<section class="pp-sec pp-3">
<div class="pp-box"><h3>Етапи і візити</h3>${(() => { const pr = planProgress(p), vs = [...(p.visits || [])].filter(v => !v.ext).sort((x, y) => (y.date || '').localeCompare(x.date || '')).slice(0, 4); return `${pr.items.length ? `<div class="prog"><div class="row" style="justify-content:space-between"><span class="small">Виконано</span><b>${pr.pct}%</b></div><div class="prog-bar"><i style="width:${pr.pct}%"></i></div></div>` : ''}${vs.length ? `<ul class="pp-vis">${vs.map(v => `<li><b>${fday(v.date)}</b><span>${esc(v.note || 'Візит')}</span></li>`).join('')}</ul>` : '<div class="pp-ph-txt">Тут з\'являться ваші візити.</div>'}`; })()}</div>
<div class="pp-box"><h3>Оплата</h3><div class="pp-ph-txt">Вартість по етапах, можливість оплати частинами.</div></div>
<div class="pp-box"><h3>Гарантія і догляд</h3><div class="pp-ph-txt">Гарантія на роботи та поради з догляду після лікування.</div></div>
</section>
<p class="small muted">Ціни та терміни приблизні. Остаточний план узгоджується з лікарем.</p></div>`;
}
const tPrev = p => `<p class="muted" style="margin-top:16px">Так пацієнт побачить свій план після входу (на комп'ютері і на телефоні). Сірі блоки є заготовками.</p>` + patientView(p, true);

function vPatientHome() {
  if (S.loading) return top() + '<div class="center"><p class="muted">Завантаження…</p></div>';
  const p = P();
  if (!p) return top() + `<div class="center"><div><h2>Плану поки немає</h2><p class="muted">Ви увійшли як ${esc(S.user?.email || 'пацієнт')}.<br>Коли лікар додасть вас із цією поштою, тут з'явиться ваш план.</p></div></div>`;
  return top() + patientView(p, false);
}

function render() {
  const a = $('#app');
  if (!S.demo && !S.user) a.innerHTML = S.loading ? '<div class="center"><p class="muted">Завантаження…</p></div>' : vLogin();
  else if (S.role === 'err') a.innerHTML = top() + `<div class="center"><div><h2>Не вдалося завантажити профіль</h2><p class="muted">${esc(S.err)}</p></div></div>`;
  else if (S.role === 'pt') a.innerHTML = vPatientHome();
  else if (!S.role) a.innerHTML = '<div class="center"><p class="muted">Завантаження…</p></div>';
  else a.innerHTML = S.view === 'profile' ? vProfile() : S.view === 'list' ? vList() : vPatient();
  if (S.modal) a.insertAdjacentHTML('beforeend', `<div class="mod" id="mb"><div>${S.modal}</div></div>`);
  // анімація лише при зміні екрана / зуба / відкритті вікна, а не на кожен клік
  const key = [S.demo, !!S.user, S.role, S.view, S.pid, S.tab].join('|');
  const fx = (cls, on) => { if (!on) return; a.classList.remove(cls); void a.offsetWidth; a.classList.add(cls); clearTimeout(fxT[cls]); fxT[cls] = setTimeout(() => a.classList.remove(cls), 1100); };
  fx('enter', key !== fxLast.key); fx('tc-enter', S.sel && S.sel !== fxLast.sel); fx('mod-enter', !!S.modal && !fxLast.modal); fx('tab-enter', S.ttab !== fxLast.ttab && fxLast.key === key);
  fxLast = { key, sel: S.sel, modal: !!S.modal, ttab: S.ttab };
}
let fxLast = {}; const fxT = {};
function go(o) { Object.assign(S, o); render(); }

// ---------- события ----------
const app = document.getElementById('app');
const redirectTo = location.origin + location.pathname;

app.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id === 'pf') {
    const email = $('#pe').value.trim(), password = $('#pp').value;
    go({ busy: true });
    const { error } = await sb.auth.signInWithPassword({ email, password });
    go({ busy: false });
    if (error) toast(authErr(error.message));
    return;
  }
  if (e.target.id === 'sf') {
    const email = $('#se').value.trim(), password = $('#sp').value, full_name = $('#sn').value.trim();
    go({ busy: true });
    const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo, data: { signup_role: 'doctor', full_name } } });
    go({ busy: false });
    if (error) return toast(authErr(error.message));
    if (!data.session) { S.sent = email; return go({ mode: 'login' }); }
    return;
  }
  if (e.target.id !== 'mf') return;
  const email = $('#me').value.trim(); if (!email) return;
  go({ busy: true });
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } });
  if (error) { toast(authErr(error.message)); return go({ busy: false }); }
  go({ busy: false, sent: email });
});

app.addEventListener('click', async e => {
  const b = e.target.closest('[data-a],[data-tab],[data-open],[data-tooth],[data-addt],[data-rec],[data-rm],[data-addp],[data-pv],[data-fdel],[data-ct],[data-3d],[data-view],[data-surf],[data-grp],[data-dchip],[data-ttab],[data-cstyle],[data-cmp],[data-gotooth],[data-vedit],[data-vdel],#mb'); if (!b) return;
  const d = b.dataset, p = P();
  if (d.cmp !== undefined) return go({ cmp: d.cmp === '1', hdate: null, sel: null });
  if (d.a === 'hnow') return go({ hdate: null });
  if (d.gotooth) return go({ tab: 'chart', sel: +d.gotooth, hdate: null, cmp: false, ttab: 'tx', dirty: false, draft: (x => ({ find: [...x.find], need: [...(x.need || [])], n: x.n || '', surf: { ...(x.surf || {}) } }))(normTooth(p.teeth[+d.gotooth])) });
  if (d.a === 'vnew') { p.visits = p.visits || []; const id = 'v' + Date.now(); p.visits.push({ id, date: new Date().toISOString().slice(0, 10), doctor: S.demo ? 'Демо-лікар' : (S.me?.full_name || ''), clinic: 'Наша клініка', ext: false, note: '', plan: [], files: [] }); persist(p, true); return go({ vedit: id }); }
  if (d.vedit) return go({ vedit: d.vedit });
  if (d.a === 'vdone') { persist(p, true); return go({ vedit: null }); }
  if (d.vdel) return go({ modal: `<h3>Видалити візит?</h3><p class="small muted">Зміни у формулі залишаться, видаляється лише запис візиту.</p><div class="row"><button class="p" style="background:var(--warn);border-color:var(--warn)" data-a="vdelok" data-id="${esc(d.vdel)}">Видалити</button><button data-a="close">Скасувати</button></div>` });
  if (d.a === 'vdelok') { p.visits = (p.visits || []).filter(v => v.id !== d.id); persist(p, true); toast('Візит видалено'); return go({ modal: null, vedit: null }); }
  if (d.cstyle) { localStorage.setItem('chartStyle', d.cstyle); return go({}); }
  if (d.ttab) return go({ ttab: d.ttab });
  if (d.a === 'tfull') return go({ tfull: !S.tfull });
  if (d.a === 'tclose') { if (S.dirty) toast(`Зміни для зуба ${S.sel} не збережено`); return go({ sel: null, tfull: false, dirty: false }); }
  if (d.a === 'theme') { localStorage.setItem('theme', themeNow() === 'dark' ? 'light' : 'dark'); applyTheme(); return go({}); }
  if (b.id === 'mb' && e.target === b) return go({ modal: null });
  if (d.open) return go({ pid: +d.open, view: 'pt', tab: 'card', sel: null, dirty: false });
  if (d.tab) return go({ tab: d.tab });
  if (b.dataset.dchip) { const k = b.dataset.dchip, ex = FK(k)[4], had = S.draft.find.includes(k); const set = new Set(S.draft.find); FIND.filter(f => f[4] === ex).forEach(f => set.delete(f[0])); if (!had) set.add(k); S.draft.find = FIND.map(f => f[0]).filter(x => set.has(x)); return go({ dirty: true }); }
  if (b.dataset.grp) { S.openG = S.openG || {}; const g = b.dataset.grp; S.openG[g] = !isOpenG(g, g === 'need' ? S.draft.need.length : FIND.filter(f => f[3] === g && S.draft.find.includes(f[0])).length); return go({}); }
  if (b.dataset.surf !== undefined) { const k = b.dataset.surf, cur = S.draft.surf[k], nx = !cur ? 'car' : cur === 'car' ? 'fil' : null; if (nx) S.draft.surf[k] = nx; else delete S.draft.surf[k]; return go({ dirty: true }); }
  if (d.tooth) { if (S.dirty && S.sel !== +d.tooth) toast(`Зміни для зуба ${S.sel} не збережено`); const x = normTooth(p.teeth[+d.tooth]); return go({ sel: +d.tooth, dirty: false, draft: { find: [...x.find], need: [...(x.need || [])], n: x.n || '', surf: { ...(x.surf || {}) } } }); }
  if (d.addt) { const t = p.teeth[S.sel]; p.plans[+d.addt].push([S.sel, t.s === 'miss' ? 'Імплант під ключ' : t.s === 'car' ? 'Лікування карієсу' : 'Лікування каналів', t.s === 'miss' ? 25000 : t.s === 'car' ? 2000 : 4500]); toast('Додано в «' + VN[+d.addt] + '»'); return persist(p); }
  if (d.rec) { p.rec = +d.rec; persist(p); return go({}); }
  if (d.rm) { const [v, i] = d.rm.split(':'); p.plans[v].splice(i, 1); persist(p); return go({}); }
  if (d.addp) { const x = PRICE[$('#ps').value]; p.plans[+d.addp].push([S.sel || 0, x[0], x[1]]); persist(p); return go({}); }
  if (d.pv) return go({ pvar: +d.pv });
  if (d.ct) return openCTStored(d.ct);
  if (d['3d'] !== undefined) return openViewer(d['3d'] || null);
  if (d.view !== undefined) return openViewer(d.view);
  if (d.fdel) { const f = p.files.find(x => x.path === d.fdel); return go({ modal: `<h3>Видалити файл?</h3><p>${esc(f.name)}</p><p class="small muted">Файл буде видалено без можливості відновлення.</p><div class="row"><button class="p" style="background:var(--warn);border-color:var(--warn)" data-a="fdelok" data-path="${esc(f.path)}">Видалити</button><button data-a="close">Скасувати</button></div>` }); }
  switch (d.a) {
    case 'google': {
      go({ busy: true });
      const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
      if (error) { toast('Не получилось: ' + error.message); go({ busy: false }); }
      return;
    }
    case 'resend': return go({ sent: null });
    case 'mode-signup': return go({ mode: 'signup' });
    case 'mode-login': return go({ mode: 'login' });
    case 'demo-dr': return go({ me: { full_name: 'Демо Лікар', spec: 'Ортодонт' }, demo: true, role: 'dr', view: 'list', pts: structuredClone(DEMO), loading: false });
    case 'demo-pt': return go({ demo: true, role: 'pt', pts: structuredClone(DEMO), pid: 1, loading: false });
    case 'logout':
      if (S.demo) return go({ demo: false, role: null, pts: [], pid: null, view: 'list' });
      await sb.auth.signOut(); return go({ user: null, role: null, pts: [], pid: null, view: 'list', sent: null, busy: false });
    case 'back': return go({ view: 'list', pid: null });
    case 'tapply': { const x = p.teeth[S.sel]; const sv = Object.values(S.draft.surf); const fs = new Set(S.draft.find); if (sv.includes('car')) fs.add('car'); if (sv.includes('fil')) fs.add('fil'); const prevF = x.find || [], prevN = x.n || '', prevSurf = x.surf; x.find = FIND.map(f => f[0]).filter(k => fs.has(k)); const add = x.find.filter(k => !prevF.includes(k)), rem = prevF.filter(k => !x.find.includes(k)); const needCh = JSON.stringify(x.need || []) !== JSON.stringify(S.draft.need); if (add.length || rem.length || needCh || prevN !== S.draft.n) x.hist = [...(x.hist || []), { snapPrev: { find: prevF, surf: { ...(prevSurf || {}) } }, at: new Date().toISOString(), by: S.demo ? 'Демо' : (S.me?.full_name || S.user?.email || ''), add, rem, need: needCh ? [...S.draft.need] : [], n: prevN !== S.draft.n ? S.draft.n : '' }].slice(-40); x.need = [...S.draft.need]; x.n = S.draft.n; x.surf = { ...S.draft.surf }; delete x.s; delete x.marks; persist(p, true); toast(`Зуб ${S.sel} збережено`); return go({ dirty: false, draft: { ...S.draft, find: [...x.find] } }); }
    case 'tcancel': { const x = normTooth(p.teeth[S.sel]); return go({ dirty: false, draft: { find: [...x.find], need: [...(x.need || [])], n: x.n || '', surf: { ...(x.surf || {}) } } }); }
    case 'home': return S.role === 'dr' ? go({ view: 'list', pid: null }) : null;
    case 'profile': return go({ view: 'profile', pid: null });
    case 'mephoto-del': { if (!S.demo && S.me.photo) await sb.storage.from('doctor-photos').remove([S.me.photo]); delete S.me.photo; saveMe(true); return go({}); }
    case 'newp': { const id = await createPatient(); if (id != null) go({ pid: id, view: 'pt', tab: 'card' }); return; }
    case 'delp': return go({ modal: `<h3>Видалити пацієнта?</h3><p>${esc(p.name)}</p><p class="small muted">Картка, формула та плани видаляться без можливості відновлення.</p><div class="row"><button class="p" style="background:var(--warn);border-color:var(--warn)" data-a="delok">Видалити</button><button data-a="close">Скасувати</button></div>` });
    case 'delok': return deletePatient(p.id);
    case 'fdelok': return deleteFile(d.path);
    case 'close': return go({ modal: null });
    case 'ai-run': return runAI(p);
    case 'ai-open': return go({ aiOpen: S.aiOpen === false });
    case 'ai-apply': return p.plans.some(x => x.length) ? go({ modal: `<h3>Замінити поточні плани?</h3><p class="small muted">Три варіанти, терміни, візити і рекомендований варіант заміняться чернеткою помічника.</p><div class="row"><button class="p" data-a="ai-applyok">Замінити</button><button data-a="close">Скасувати</button></div>` }) : (applyAI(p), toast('Перенесено у плани'), go({}));
    case 'ai-applyok': applyAI(p); toast('Перенесено у плани'); return go({ modal: null });
    case 'ai-del': delete p.ai; persist(p, true); return go({});
    case 'choose': {
      if (!S.demo) { const { error } = await sb.rpc('choose_plan', { pid: p.id, variant: S.pvar }); if (error) return toast('Не збереглося: ' + error.message); }
      p.chosen = S.pvar; return go({});
    }
  }
});

app.addEventListener('input', e => {
  const t = e.target, p = P();
  if (t.id === 'q') { S.q = t.value; const pos = t.selectionStart; render(); const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos); return; }
  if (t.dataset.me) { S.me[t.dataset.me] = t.type === 'number' ? (t.value ? +t.value : '') : t.value; return saveMe(); }
  if (!p) return;
  if (t.dataset.hslider !== undefined) { const ds = histDays(p), i = +t.value; return go({ hdate: i >= ds.length ? null : ds[i] }); }
  if (t.dataset.vid) { const v = (p.visits || []).find(x => x.id === t.dataset.vid); if (!v) return;
    if (t.dataset.vf) v[t.dataset.vf] = t.value;
    if (t.dataset.vplan) { const s = new Set(v.plan || []); t.checked ? s.add(t.dataset.vplan) : s.delete(t.dataset.vplan); v.plan = [...s]; }
    if (t.dataset.vfile) { const s = new Set(v.files || []); t.checked ? s.add(t.dataset.vfile) : s.delete(t.dataset.vfile); v.files = [...s]; }
    return persist(p); }
  if (t.dataset.vext) { const v = (p.visits || []).find(x => x.id === t.dataset.vext); if (v) { v.ext = t.checked; if (t.checked && v.clinic === 'Наша клініка') v.clinic = ''; persist(p); go({}); } return; }
  if (t.dataset.aishare !== undefined) { if (p.ai) { p.ai.share = t.checked; persist(p, true); } return; }
  if (t.dataset.f) { p[t.dataset.f] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? +t.value : t.value; return persist(p); }
  if (t.dataset.fnote) { const f = p.files.find(x => x.path === t.dataset.fnote); if (f) { f.note = t.value; persist(p); } return; }
  if (t.dataset.w8) { const n = +t.dataset.w8; if (p.wisdom === true) p.w8 = { 18: true, 28: true, 38: true, 48: true }; p.wisdom = false; p.w8 = { ...(p.w8 || {}), [n]: t.checked }; if (!t.checked && S.sel === n) S.sel = null; persist(p); return go({}); }
  if (t.dataset.dfind || t.dataset.dneed) { const key = t.dataset.dfind ? 'find' : 'need', v = t.dataset.dfind || t.dataset.dneed, order = t.dataset.dfind ? FIND.map(f => f[0]) : TPROC; const set = new Set(S.draft[key]); if (t.checked && t.dataset.dfind) { const ex = FK(v)[4]; if (ex) FIND.filter(f => f[4] === ex).forEach(f => set.delete(f[0])); } t.checked ? set.add(v) : set.delete(v); S.draft[key] = order.filter(k => set.has(k)); return go({ dirty: true }); }
  if (t.id === 'tn') { S.draft.n = t.value; if (!S.dirty) { S.dirty = true; const h = document.querySelector('.tp-h'); if (h && !h.querySelector('.tag')) h.insertAdjacentHTML('beforeend', '<span class="tag a">не збережено</span>'); } return; }
  if (t.dataset.mo) { p.months[+t.dataset.mo] = +t.value; return persist(p); }
  if (t.dataset.vi) { p.vcnt[+t.dataset.vi] = +t.value; return persist(p); }
});
app.addEventListener('change', e => { if (e.target.dataset.ctlocal !== undefined) { const fs = [...e.target.files]; e.target.value = ''; const dir = fs[0]?.webkitRelativePath?.split('/')[0]; return openCTFiles(fs, dir || (fs.length === 1 ? fs[0].name : 'КТ')); } if (e.target.id === 'mephoto') return uploadMePhoto(e.target.files[0]); if (e.target.dataset.f === 'name') render(); if (e.target.dataset.f === 'sex') { const p = P(); if (p.sex !== 'Ж') { p.preg = false; persist(p); } render(); } if (e.target.dataset.up) uploadFiles(e.target.dataset.up, [...e.target.files]); });
app.addEventListener('dragover', e => { const z = e.target.closest('[data-drop]'); if (z) { e.preventDefault(); z.classList.add('drag'); } });
app.addEventListener('dragleave', e => { e.target.closest?.('[data-drop]')?.classList.remove('drag'); });
app.addEventListener('drop', e => { const z = e.target.closest('[data-drop]'); if (z) { e.preventDefault(); uploadFiles(z.dataset.drop, [...e.dataTransfer.files]); } });
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.pv) e.target.click(); if (e.key === 'Escape' && S.modal) go({ modal: null }); });

loadSession();
