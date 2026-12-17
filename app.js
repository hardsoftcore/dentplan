import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

// ---------- helpers ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rub = n => n.toLocaleString('ru-RU') + ' ₽';
const age = y => y ? new Date().getFullYear() - y : '';
const sum = pl => pl.reduce((a, x) => a + x[2], 0);
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2200); }

const CONFIGURED = !SUPABASE_URL.includes('YOUR-PROJECT') && (SUPABASE_ANON_KEY.startsWith('sb_') || SUPABASE_ANON_KEY.startsWith('eyJ'));
let sb = null;
if (CONFIGURED) {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

// ---------- справочники ----------
const STAT = { ok: ['Здоров', 'light-dark(#e3e5e8,#2a3430)'], car: ['Кариес', '#e59a00'], fil: ['Пломба', '#3b82f6'], cr: ['Коронка', '#8b5cf6'], endo: ['Каналы', '#ec4899'], miss: ['Нет зуба', '#0b0b10'], imp: ['Имплант', '#00a862'], tx: ['Нужно лечение', '#d93b2b'] };
const PRICE = [['Консультация, диагностика', 3000], ['Профгигиена', 6000], ['Лечение кариеса', 8000], ['Лечение каналов', 18000], ['Удаление зуба', 5000], ['Имплант под ключ', 75000], ['Синус-лифтинг', 45000], ['Коронка металлокерамика', 22000], ['Коронка цирконий', 38000], ['Виниры E.max', 45000], ['Брекеты металл, 1 челюсть', 90000], ['Брекеты керамика, 1 челюсть', 130000], ['Элайнеры, курс', 320000], ['Ретейнер', 12000], ['Отбеливание', 25000]];
const VN = ['Базовый', 'Оптимальный', 'Улучшенный'];
const VD = ['Решает главную проблему, бюджетные материалы', 'Баланс цены, срока и эстетики', 'Лучшие материалы и эстетика, быстрее'];

// Постоянные зубы взрослого по FDI: 4 квадранта по 8 зубов = 32.
const UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
const ADULT_TEETH = [...UPPER, ...LOWER];
const mkTeeth = (o = {}) => { const t = {}; for (const n of ADULT_TEETH) t[n] = { s: 'ok', n: '' }; return Object.assign(t, o); };

const blankPatient = () => ({ name: 'Новый пациент', by: '', sex: 'Ж', phone: '', email: '', addr: '', complaint: '', hist: '', meds: '', allergy: '', chronic: '', habits: '', preg: false, smoke: false, cons1: false, cons2: false, cons3: false, doctor: '', status: 'Новый', next: '—', teeth: mkTeeth(), plans: [[], [], []], months: [12, 12, 12], visits: [10, 10, 10], rec: 1, chosen: null });

// Выдуманные данные только для демо-режима.
const DEMO = [
  { ...blankPatient(), id: 1, name: 'Тестова Анна Сергеевна', by: 1989, phone: '+7 900 000-00-01', email: 'patient@example.com', complaint: 'Скученность передних зубов, кровоточат дёсны', hist: 'Брекеты в 14 лет, без ретейнера', meds: 'Л-тироксин 50 мкг', allergy: 'Лидокаин', chronic: 'Гипотиреоз', habits: 'Бруксизм ночью', cons1: true, cons2: true, doctor: 'Демо-врач', status: 'План готов', next: '12.01.2027',
    teeth: mkTeeth({ 18: { s: 'miss', n: '' }, 16: { s: 'endo', n: 'каналы 2019' }, 26: { s: 'cr', n: '' }, 36: { s: 'tx', n: 'глубокий кариес' }, 46: { s: 'fil', n: '' }, 38: { s: 'miss', n: '' }, 12: { s: 'car', n: '' } }),
    plans: [[[0, 'Консультация, диагностика', 3000], [36, 'Лечение кариеса', 8000], [0, 'Брекеты металл, 1 челюсть', 90000], [0, 'Ретейнер', 12000]],
      [[0, 'Консультация, диагностика', 3000], [36, 'Лечение каналов', 18000], [36, 'Коронка металлокерамика', 22000], [0, 'Брекеты керамика, 1 челюсть', 130000], [0, 'Ретейнер', 12000]],
      [[0, 'Консультация, диагностика', 3000], [36, 'Лечение каналов', 18000], [36, 'Коронка цирконий', 38000], [0, 'Элайнеры, курс', 320000], [0, 'Ретейнер', 12000]]],
    months: [24, 20, 16], visits: [22, 18, 10] },
  { ...blankPatient(), id: 2, name: 'Примеров Дмитрий', by: 1975, sex: 'М', phone: '+7 900 000-00-02', complaint: 'Нет жевательных зубов слева', chronic: 'Гипертония', smoke: true, status: 'Диагностика', next: '20.12.2026', teeth: mkTeeth({ 36: { s: 'miss', n: '' }, 37: { s: 'miss', n: '' }, 35: { s: 'tx', n: '' } }) },
];

// ---------- состояние ----------
const S = { user: null, role: null, view: 'list', pid: null, tab: 'card', sel: null, q: '', pvar: 1, modal: null, pts: [], busy: false, sent: null, loading: true, demo: false };
const P = () => S.pts.find(p => p.id === S.pid);

// ---------- работа с базой ----------
const fromRow = r => ({ ...blankPatient(), ...r.data, teeth: mkTeeth(r.data?.teeth || {}), id: r.id, email: r.patient_email || '', chosen: r.chosen });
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
  const { data: prof, error } = await sb.from('profiles').select('role').eq('id', S.user.id).maybeSingle();
  if (error) { toast('Ошибка загрузки профиля: ' + error.message); }
  S.role = prof?.role === 'doctor' ? 'dr' : 'pt';
  await loadPatients();
}

async function loadPatients() {
  S.loading = true; render();
  const { data, error } = await sb.from('patients').select('id,patient_email,data,chosen').order('updated_at', { ascending: false });
  if (error) toast('Ошибка загрузки: ' + error.message);
  S.pts = (data || []).map(fromRow);
  if (S.role === 'pt') S.pid = S.pts[0]?.id ?? null;
  S.loading = false; render();
}

const timers = {};
function persist(p) {
  if (S.demo || !sb || S.role !== 'dr') return;
  clearTimeout(timers[p.id]);
  timers[p.id] = setTimeout(async () => {
    const { error } = await sb.from('patients').update(toRow(p)).eq('id', p.id);
    if (error) toast('Не сохранилось: ' + error.message);
  }, 600);
}

async function createPatient() {
  const p = blankPatient();
  if (S.demo) { p.id = Math.max(0, ...S.pts.map(x => x.id)) + 1; S.pts.unshift(p); return p.id; }
  const { data, error } = await sb.from('patients').insert(toRow(p)).select('id,patient_email,data,chosen').single();
  if (error) { toast('Не удалось создать: ' + error.message); return null; }
  S.pts.unshift(fromRow(data)); return data.id;
}

async function deletePatient(id) {
  if (!S.demo) { const { error } = await sb.from('patients').delete().eq('id', id); if (error) return toast('Не удалось удалить: ' + error.message); }
  S.pts = S.pts.filter(p => p.id !== id); go({ view: 'list', pid: null, modal: null }); toast('Пациент удалён');
}

// ---------- экраны ----------
const GOOGLE_ICON = `<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;

function vLogin() {
  return `<div class="login"><div class="hero"><div class="logo"><i style="background:#fff"></i>Dentplan <span class="small" style="opacity:.8;font-weight:400">рабочее название</span></div>
<div><h1>Три варианта лечения.<br>Один понятный план для пациента.</h1></div>
<svg viewBox="0 0 520 150" fill="none" stroke="#fff" stroke-width="2">${Array.from({ length: 16 }, (_, i) => { const x = 10 + i * 31, y = 40 + Math.abs(7.5 - i) ** 1.6 * 1.2; return `<path d="M${x} ${y} q13 -14 26 0 v22 q-3 22 -8 26 q-5 -12 -5 -16 q0 4 -5 16 q-5 -4 -8 -26z" fill="${i === 5 ? '#fff' : 'none'}"/>`; }).join('')}</svg></div>
<div class="lform"><h2>Вход</h2>
<p class="muted small" style="margin:0">Для врачей и пациентов. Роль определяется после входа.</p>
${CONFIGURED ? `<form id="pf" style="display:grid;gap:10px"><div><label for="pe">Email</label><input id="pe" type="email" required autocomplete="email" placeholder="name@example.com"></div><div><label for="pp">Пароль</label><input id="pp" type="password" required autocomplete="current-password"></div><button class="p" type="submit" ${S.busy ? 'disabled' : ''}>Войти</button></form>
<div class="or">или</div>
<button class="gbtn" data-a="google" ${S.busy ? 'disabled' : ''}>${GOOGLE_ICON} Войти через Google</button>
${S.sent ? `<div class="note" style="margin:0">Мы отправили ссылку для входа на <b>${esc(S.sent)}</b>. Откройте письмо и нажмите на ссылку.</div><button class="g" data-a="resend">Другая почта</button>`
    : `<form id="mf" style="display:grid;gap:10px"><div><label for="me">Нет пароля? Ссылка на почту</label><input id="me" type="email" required autocomplete="email" placeholder="name@example.com"></div><button type="submit" ${S.busy ? 'disabled' : ''}>Прислать ссылку для входа</button></form>`}`
    : `<div class="note" style="margin:0">Вход ещё не подключён: нужно вписать ключи Supabase в config.js.</div>`}
<div class="or">без входа</div>
<div class="row"><button data-a="demo-dr">Демо: врач</button><button data-a="demo-pt">Демо: пациент</button></div>
<p class="small muted" style="margin:0">Демо на выдуманных данных, ничего не сохраняется.</p></div></div>`;
}

function top() {
  const who = S.demo ? (S.role === 'dr' ? 'Демо: врач' : 'Демо: пациент') : `${S.role === 'dr' ? 'Врач' : 'Пациент'}: ${esc(S.user?.email)}`;
  return `${S.demo ? '<div class="demo">Демо-режим: данные выдуманные и не сохраняются</div>' : ''}<div class="bar"><div class="logo"><i></i>Dentplan</div><span class="sp"></span><span class="small muted">${who}</span><button class="g" data-a="logout">Выйти</button></div>`;
}

function vList() {
  const q = S.q.toLowerCase(); const r = S.pts.filter(p => !q || p.name.toLowerCase().includes(q) || p.phone.includes(q));
  return top() + `<div class="wrap"><div class="row" style="justify-content:space-between"><h1>Пациенты</h1><button class="p" data-a="newp">+ Новый пациент</button></div>
<div style="margin:16px 0;max-width:420px"><input id="q" placeholder="Поиск по имени или телефону" value="${esc(S.q)}"></div>
${S.loading ? '<p class="muted">Загрузка…</p>' : r.length ? `<table><thead><tr><th>Пациент</th><th>Возраст</th><th>Статус</th><th>Следующий визит</th><th>Внимание</th></tr></thead><tbody>
${r.map(p => `<tr class="click" data-open="${p.id}"><td><b>${esc(p.name)}</b><div class="small muted">${esc(p.phone)}</div></td><td>${age(p.by)}</td><td><span class="tag ${p.chosen != null ? 'ok' : ''}">${p.chosen != null ? 'Выбран «' + VN[p.chosen] + '»' : esc(p.status)}</span></td><td>${esc(p.next)}</td><td>${p.allergy ? `<span class="tag a">Аллергия: ${esc(p.allergy)}</span>` : ''}</td></tr>`).join('')}
</tbody></table>` : '<p class="muted">Пациентов пока нет. Нажмите «Новый пациент».</p>'}</div>`;
}

function vPatient() {
  const p = P(); if (!p) return vList();
  const T = [['card', 'Карточка'], ['chart', 'Зубная формула'], ['plans', 'Планы лечения'], ['files', 'Файлы'], ['preview', 'Как видит пациент']];
  return top() + `<div class="wrap"><button class="g" data-a="back">← Все пациенты</button>
<div class="ph"><div class="av">${esc(p.name.split(' ').slice(0, 2).map(w => w[0]).join(''))}</div><div style="flex:1"><h1>${esc(p.name)}</h1><div class="muted">${p.by ? age(p.by) + ' лет · ' : ''}${esc(p.sex)} · ${esc(p.phone)}</div></div>
${p.allergy ? `<div class="alert">⚠ Аллергия: ${esc(p.allergy)}</div>` : ''}${p.meds ? `<div class="alert" style="background:var(--soft);color:var(--ink)">Принимает: ${esc(p.meds)}</div>` : ''}</div>
<div class="tabs">${T.map(([k, n]) => `<button data-tab="${k}" class="${S.tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>
${({ card: tCard, files: tFiles, chart: tChart, plans: tPlans, preview: tPrev })[S.tab](p)}</div>`;
}

const F = (k, l, t = 'text', ph = '') => `<div><label for="f_${k}">${l}</label><input id="f_${k}" data-f="${k}" type="${t}" value="${esc(P()[k])}" placeholder="${ph}"></div>`;
const TA = (k, l, ph = '') => `<div><label for="f_${k}">${l}</label><textarea id="f_${k}" data-f="${k}" placeholder="${ph}">${esc(P()[k])}</textarea></div>`;
const CB = (k, l) => `<label class="chk"><input type="checkbox" id="f_${k}" data-f="${k}" ${P()[k] ? 'checked' : ''}>${l}</label>`;

function tCard(p) {
  return `<div class="sec"><h3>Основное</h3><div class="grid">${F('name', 'ФИО')}${F('by', 'Год рождения', 'number')}<div><label for="f_sex">Пол</label><select id="f_sex" data-f="sex">${['Ж', 'М'].map(x => `<option ${p.sex === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>${F('phone', 'Телефон', 'tel')}${F('email', 'Email пациента (для входа)', 'email', 'с этой почтой пациент увидит свой план')}${F('addr', 'Адрес')}${F('doctor', 'Лечащий врач')}${F('next', 'Следующий визит')}</div></div>
<div class="sec"><h3>Жалобы и анамнез</h3><div class="grid">${TA('complaint', 'Жалобы, с чем пришёл')}${TA('hist', 'Прошлое лечение зубов')}</div></div>
<div class="sec"><h3>Здоровье</h3><div class="grid">${TA('meds', 'Принимает лекарства', 'название, дозировка')}${TA('allergy', 'Аллергии', 'препараты, анестетики, латекс…')}${TA('chronic', 'Хронические заболевания')}${TA('habits', 'Привычки', 'курение, бруксизм…')}</div>
<div class="row" style="margin-top:12px;gap:20px">${CB('preg', 'Беременность / кормление')}${CB('smoke', 'Курит')}</div></div>
<div class="sec"><h3>Согласия</h3><div style="display:grid;gap:10px">${CB('cons1', 'Обработка персональных данных')}${CB('cons2', 'Информированное согласие на лечение')}${CB('cons3', 'Использование фото в портфолио клиники')}</div></div>
<div class="row" style="margin-top:16px;justify-content:space-between"><span class="small muted">Изменения сохраняются автоматически.</span><button class="g d" data-a="delp">Удалить пациента</button></div>`;
}

function tFiles() {
  return `<div class="note">Загрузка фото, рентгена, КТ и сканов будет следующим шагом (нужно файловое хранилище). Сейчас здесь пусто.</div>`;
}

function tChart(p) {
  const s = S.sel, t = s && p.teeth[s];
  const tooth = n => { const x = p.teeth[n]; return `<button class="tooth ${S.sel == n ? 'sel' : ''} ${n === 11 || n === 41 ? 'ml' : ''}" data-tooth="${n}" title="${n}: ${STAT[x.s][0]}"><b>${n}</b><span class="dot" style="background:${STAT[x.s][1]}"></span></button>`; };
  return `<div class="split" style="margin-top:16px"><div class="sec" style="margin:0"><div class="row" style="justify-content:space-between"><h3>Зубная формула: 32 зуба, нумерация FDI</h3><span class="small muted">Пациент смотрит на нас: справа его левая сторона</span></div>
<div class="small muted" style="margin:6px 0">Верхняя челюсть, 16 зубов</div><div class="jaw">${UPPER.map(tooth).join('')}</div>
<div style="height:10px"></div><div class="jaw lo">${LOWER.map(tooth).join('')}</div><div class="small muted" style="margin-top:6px">Нижняя челюсть, 16 зубов</div>
<div class="legend">${Object.values(STAT).map(([n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join('')}</div>
<p class="small muted" style="margin:10px 0 0">Номер зуба = квадрант (1–4) + позиция (1–8). Например, 38 это нижний левый зуб мудрости, а не 38-й зуб.</p></div>
<div class="sec" style="margin:0">${t ? `<h3>Зуб ${s}</h3><label style="margin-top:10px" for="ts">Состояние</label><select id="ts">${Object.entries(STAT).map(([k, [n]]) => `<option value="${k}" ${t.s === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
<label for="tn" style="margin-top:10px">Заметка врача</label><textarea id="tn">${esc(t.n)}</textarea>
<label style="margin-top:10px">Добавить в план</label><div style="display:grid;gap:6px">${VN.map((v, i) => `<button data-addt="${i}">+ в «${v}»</button>`).join('')}</div>` : '<h3>Выберите зуб</h3><p class="muted">Нажмите на зуб, чтобы указать состояние и добавить лечение в план.</p>'}</div></div>`;
}

function tPlans(p) {
  const tots = p.plans.map(sum), mx = Math.max(...tots, 1);
  return `<div class="row" style="justify-content:space-between;margin-top:16px"><p class="muted" style="margin:0">Три варианта рядом. Цены примерные.</p><div class="row"><label for="ps" style="margin:0">Прайс:</label><select id="ps" style="width:auto">${PRICE.map((x, i) => `<option value="${i}">${esc(x[0])} · ${rub(x[1])}</option>`).join('')}</select></div></div>
<div class="plans">${p.plans.map((pl, v) => `<div class="plan ${p.rec === v ? 'rec' : ''}"><header><div class="row" style="justify-content:space-between"><h3>${VN[v]}</h3>${p.rec === v ? '<span class="tag ok">Рекомендуем</span>' : `<button class="g small" data-rec="${v}">Сделать рекомендуемым</button>`}</div>
<div class="small muted">${VD[v]}</div><div class="tot">${rub(tots[v])}</div><div class="meter"><i style="width:${tots[v] / mx * 100}%"></i></div></header>
<ul>${pl.length ? pl.map((x, i) => `<li><span class="muted" style="width:30px">${x[0] || '—'}</span><span>${esc(x[1])}</span><span class="pr">${rub(x[2])}</span><button class="g d" data-rm="${v}:${i}" aria-label="Убрать">×</button></li>`).join('') : '<li class="muted">Пусто. Добавьте из прайса или с зубной формулы.</li>'}</ul>
<footer><button data-addp="${v}">+ Добавить выбранное из прайса</button><div class="kv"><span>Срок</span><span><input data-mo="${v}" type="number" value="${p.months[v]}" style="width:70px;padding:4px 6px"> мес.</span></div><div class="kv"><span>Визитов</span><span><input data-vi="${v}" type="number" value="${p.visits[v]}" style="width:70px;padding:4px 6px"></span></div></footer></div>`).join('')}</div>
${p.chosen != null ? `<div class="note">Пациент выбрал «${VN[p.chosen]}».</div>` : ''}
<div class="row" style="margin-top:16px"><button data-tab="preview">Посмотреть как пациент</button><span class="small muted">${p.email ? `Пациент увидит план, войдя с почтой ${esc(p.email)}` : 'Впишите email пациента в карточке, чтобы он мог войти и увидеть план.'}</span></div>`;
}

function patientView(p, inDoc) {
  const tots = p.plans.map(sum);
  return `<div class="phone" style="${inDoc ? 'border:1px solid var(--line);border-radius:24px;margin-top:16px' : ''}">
<div class="small muted">Здравствуйте, ${esc(p.name.split(' ')[1] || p.name)}</div><h2 style="margin-top:4px">Ваш план лечения</h2>
<div class="pcard"><b>Что мы нашли</b><p class="small" style="margin:6px 0 0">${esc(p.complaint || '—')}</p>
<div class="ba"><div>Сейчас<br>фото появится позже</div><div>После<br>появится позже</div></div></div>
<h3 style="margin-top:18px">Выберите вариант</h3>
${p.plans.map((pl, v) => `<div class="pv ${S.pvar === v ? 'on' : ''}" data-pv="${v}" role="button" tabindex="0"><div class="row" style="justify-content:space-between"><b>${VN[v]}</b>${p.rec === v ? '<span class="tag ok">Врач рекомендует</span>' : ''}</div><div class="small muted">${VD[v]}</div>
<div class="row" style="margin-top:8px;justify-content:space-between"><span style="font:700 20px 'Space Grotesk'">${rub(tots[v])}</span><span class="small muted">${p.months[v]} мес. · ${p.visits[v]} визитов</span></div>
${S.pvar === v ? `<ul class="steps">${pl.map(x => `<li><i></i><span>${esc(x[1])}${x[0] ? ` (зуб ${x[0]})` : ''}</span></li>`).join('')}</ul>` : ''}</div>`).join('')}
${p.chosen != null ? `<div class="pcard" style="background:var(--mist)">Вы выбрали «${VN[p.chosen]}». Клиника свяжется с вами.</div>` : `<button class="p" style="width:100%;margin-top:14px" data-a="choose" ${inDoc ? 'disabled title="Выбирает сам пациент"' : ''}>Выбрать «${VN[S.pvar]}»</button>`}
<div class="pcard"><b>Ближайший визит</b><div>${esc(p.next)}${p.doctor ? ', ' + esc(p.doctor) : ''}</div></div>
<p class="small muted">Цены и сроки примерные.</p></div>`;
}
const tPrev = p => `<p class="muted" style="margin-top:16px">Так пациент увидит план на телефоне после входа.</p>` + patientView(p, true);

function vPatientHome() {
  if (S.loading) return top() + '<div class="center"><p class="muted">Загрузка…</p></div>';
  const p = P();
  if (!p) return top() + `<div class="center"><div><h2>Плана пока нет</h2><p class="muted">Вы вошли как ${esc(S.user?.email || 'пациент')}.<br>Когда врач добавит вас с этой почтой, здесь появится ваш план.</p></div></div>`;
  return top() + patientView(p, false);
}

function render() {
  const a = $('#app');
  if (!S.demo && !S.user) a.innerHTML = S.loading ? '<div class="center"><p class="muted">Загрузка…</p></div>' : vLogin();
  else if (S.role === 'pt') a.innerHTML = vPatientHome();
  else if (!S.role) a.innerHTML = '<div class="center"><p class="muted">Загрузка…</p></div>';
  else a.innerHTML = S.view === 'list' ? vList() : vPatient();
  if (S.modal) a.insertAdjacentHTML('beforeend', `<div class="mod" id="mb"><div>${S.modal}</div></div>`);
}
function go(o) { Object.assign(S, o); render(); }

// ---------- события ----------
const app = document.getElementById('app');
const redirectTo = location.origin + location.pathname;

app.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id === 'pf') {
    go({ busy: true });
    const { error } = await sb.auth.signInWithPassword({ email: $('#pe').value.trim(), password: $('#pp').value });
    go({ busy: false });
    if (error) toast(error.message === 'Invalid login credentials' ? 'Неверная почта или пароль' : 'Не получилось: ' + error.message);
    return;
  }
  if (e.target.id !== 'mf') return;
  const email = $('#me').value.trim(); if (!email) return;
  go({ busy: true });
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } });
  if (error) { toast('Не получилось: ' + error.message); return go({ busy: false }); }
  go({ busy: false, sent: email });
});

app.addEventListener('click', async e => {
  const b = e.target.closest('[data-a],[data-tab],[data-open],[data-tooth],[data-addt],[data-rec],[data-rm],[data-addp],[data-pv],#mb'); if (!b) return;
  const d = b.dataset, p = P();
  if (b.id === 'mb' && e.target === b) return go({ modal: null });
  if (d.open) return go({ pid: +d.open, view: 'pt', tab: 'card', sel: null });
  if (d.tab) return go({ tab: d.tab });
  if (d.tooth) return go({ sel: +d.tooth });
  if (d.addt) { const t = p.teeth[S.sel]; p.plans[+d.addt].push([S.sel, t.s === 'miss' ? 'Имплант под ключ' : t.s === 'car' ? 'Лечение кариеса' : 'Лечение каналов', t.s === 'miss' ? 75000 : t.s === 'car' ? 8000 : 18000]); toast('Добавлено в «' + VN[+d.addt] + '»'); return persist(p); }
  if (d.rec) { p.rec = +d.rec; persist(p); return go({}); }
  if (d.rm) { const [v, i] = d.rm.split(':'); p.plans[v].splice(i, 1); persist(p); return go({}); }
  if (d.addp) { const x = PRICE[$('#ps').value]; p.plans[+d.addp].push([S.sel || 0, x[0], x[1]]); persist(p); return go({}); }
  if (d.pv) return go({ pvar: +d.pv });
  switch (d.a) {
    case 'google': {
      go({ busy: true });
      const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
      if (error) { toast('Не получилось: ' + error.message); go({ busy: false }); }
      return;
    }
    case 'resend': return go({ sent: null });
    case 'demo-dr': return go({ demo: true, role: 'dr', view: 'list', pts: structuredClone(DEMO), loading: false });
    case 'demo-pt': return go({ demo: true, role: 'pt', pts: structuredClone(DEMO), pid: 1, loading: false });
    case 'logout':
      if (S.demo) return go({ demo: false, role: null, pts: [], pid: null, view: 'list' });
      await sb.auth.signOut(); return go({ user: null, role: null, pts: [], pid: null, view: 'list', sent: null, busy: false });
    case 'back': return go({ view: 'list', pid: null });
    case 'newp': { const id = await createPatient(); if (id != null) go({ pid: id, view: 'pt', tab: 'card' }); return; }
    case 'delp': return go({ modal: `<h3>Удалить пациента?</h3><p>${esc(p.name)}</p><p class="small muted">Карточка, формула и планы удалятся без возможности восстановления.</p><div class="row"><button class="p" style="background:var(--warn);border-color:var(--warn)" data-a="delok">Удалить</button><button data-a="close">Отмена</button></div>` });
    case 'delok': return deletePatient(p.id);
    case 'close': return go({ modal: null });
    case 'choose': {
      if (!S.demo) { const { error } = await sb.rpc('choose_plan', { pid: p.id, variant: S.pvar }); if (error) return toast('Не сохранилось: ' + error.message); }
      p.chosen = S.pvar; return go({});
    }
  }
});

app.addEventListener('input', e => {
  const t = e.target, p = P();
  if (t.id === 'q') { S.q = t.value; const pos = t.selectionStart; render(); const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos); return; }
  if (!p) return;
  if (t.dataset.f) { p[t.dataset.f] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? +t.value : t.value; return persist(p); }
  if (t.id === 'ts') { p.teeth[S.sel].s = t.value; persist(p); return go({}); }
  if (t.id === 'tn') { p.teeth[S.sel].n = t.value; return persist(p); }
  if (t.dataset.mo) { p.months[+t.dataset.mo] = +t.value; return persist(p); }
  if (t.dataset.vi) { p.visits[+t.dataset.vi] = +t.value; return persist(p); }
});
app.addEventListener('change', e => { if (e.target.dataset.f === 'name') render(); });
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.pv) e.target.click(); if (e.key === 'Escape' && S.modal) go({ modal: null }); });

loadSession();
