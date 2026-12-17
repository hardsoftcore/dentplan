// Перегляд КТ (DICOM) прямо в браузері: ZIP, папка або окремі .dcm файли.
// Без сторонніх бібліотек: власне читання ZIP (DecompressionStream) і DICOM (нестиснений).

// ---------- ZIP ----------
const u16 = (v, o) => v.getUint16(o, true), u32 = (v, o) => v.getUint32(o, true);
const u64 = (v, o) => Number(v.getBigUint64(o, true));
async function rd(blob, a, b) { return new DataView(await blob.slice(a, b).arrayBuffer()); }

export async function isZip(f) { if (/\.zip$/i.test(f.name || '')) return true; const s = new DataView(await f.slice(0, 4).arrayBuffer()); return s.byteLength === 4 && u32(s, 0) === 0x04034b50; }
export async function zipEntries(blob) {
  const tailLen = Math.min(blob.size, 66000), tailStart = blob.size - tailLen;
  const t = await rd(blob, tailStart, blob.size);
  let e = -1;
  for (let i = tailLen - 22; i >= 0; i--) if (u32(t, i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('Це не ZIP-архів або архів пошкоджений');
  let count = u16(t, e + 10), cdSize = u32(t, e + 12), cdOff = u32(t, e + 16);
  if (cdOff === 0xffffffff || count === 0xffff) { // zip64
    const loc = e - 20;
    if (loc >= 0 && u32(t, loc) === 0x07064b50) { const z = await rd(blob, u64(t, loc + 8), u64(t, loc + 8) + 56); count = u64(z, 32); cdSize = u64(z, 40); cdOff = u64(z, 48); }
  }
  const cd = await rd(blob, cdOff, cdOff + cdSize), dec = new TextDecoder();
  const out = [];
  for (let p = 0, n = 0; n < count && p < cdSize; n++) {
    if (u32(cd, p) !== 0x02014b50) break;
    const method = u16(cd, p + 10); let csize = u32(cd, p + 20), size = u32(cd, p + 24);
    const nl = u16(cd, p + 28), xl = u16(cd, p + 30), cl = u16(cd, p + 32); let off = u32(cd, p + 42);
    const name = dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nl));
    // zip64 extra
    let x = p + 46 + nl; const xe = x + xl;
    while (x + 4 <= xe) { const id = u16(cd, x), len = u16(cd, x + 2); if (id === 1) { let q = x + 4; if (size === 0xffffffff) { size = u64(cd, q); q += 8; } if (csize === 0xffffffff) { csize = u64(cd, q); q += 8; } if (off === 0xffffffff) { off = u64(cd, q); } } x += 4 + len; }
    if (!name.endsWith('/') && !/(^|\/)(__MACOSX|\.)/.test(name)) out.push({ name, method, csize, size, off });
    p += 46 + nl + xl + cl;
  }
  return out;
}
export async function zipRead(blob, en) {
  const h = await rd(blob, en.off, en.off + 30);
  const start = en.off + 30 + u16(h, 26) + u16(h, 28);
  const raw = blob.slice(start, start + en.csize);
  if (en.method === 0) return new Uint8Array(await raw.arrayBuffer());
  if (en.method !== 8) throw new Error('Непідтримуваний тип стиснення в архіві');
  return new Uint8Array(await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}

// ---------- DICOM ----------
const LONG_VR = new Set(['OB', 'OW', 'OF', 'SQ', 'UT', 'UN', 'OD', 'OL', 'OV', 'UC', 'UR', 'SV', 'UV']);
const WANT = { '00280010': 'rows', '00280011': 'cols', '00280100': 'bits', '00280103': 'sign', '00281053': 'slope', '00281052': 'icpt', '00280030': 'ps', '00180050': 'thick', '00180088': 'gap', '00200032': 'pos', '00200013': 'inst', '00281050': 'wc', '00281051': 'ww', '00280002': 'spp', '00280008': 'frames', '00020010': 'ts', '00080060': 'mod' };
const NUM = new Set(['rows', 'cols', 'bits', 'sign', 'spp']);

function parseDicom(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), n = buf.byteLength;
  const str = (o, l) => { let s = ''; for (let i = 0; i < l; i++) { const c = buf[o + i]; if (c) s += String.fromCharCode(c); } return s.trim(); };
  let p = 0;
  if (n > 132 && str(128, 4) === 'DICM') p = 132;
  const d = {};
  let explicit = true;
  // група 0002 завжди explicit LE; далі залежно від синтаксису
  const elem = (p, expl) => {
    const g = u16(v, p), e = u16(v, p + 2), tag = g.toString(16).padStart(4, '0') + e.toString(16).padStart(4, '0');
    if (g === 0xfffe) return { tag, g, vr: '', len: u32(v, p + 4), hdr: 8 };
    if (expl) { const vr = String.fromCharCode(buf[p + 4], buf[p + 5]); if (LONG_VR.has(vr)) return { tag, g, vr, len: u32(v, p + 8), hdr: 12 }; return { tag, g, vr, len: u16(v, p + 6), hdr: 8 }; }
    return { tag, g, vr: '', len: u32(v, p + 4), hdr: 8 };
  };
  const skipUndef = (p, expl) => { // пропустити послідовність невизначеної довжини
    while (p < n - 8) {
      const el = elem(p, expl); p += el.hdr;
      if (el.tag === 'fffee0dd') return p;
      if (el.tag === 'fffee000') { if (el.len === 0xffffffff) p = skipItem(p, expl); else p += el.len; continue; }
      p += el.len === 0xffffffff ? 0 : el.len;
    }
    return p;
  };
  const skipItem = (p, expl) => {
    while (p < n - 8) {
      const el = elem(p, expl); p += el.hdr;
      if (el.tag === 'fffee00d') return p;
      if (el.len === 0xffffffff) p = skipUndef(p, expl); else p += el.len;
    }
    return p;
  };
  let firstAfterMeta = true;
  while (p < n - 8) {
    if (firstAfterMeta && u16(v, p) !== 2) {
      firstAfterMeta = false;
      const ts = d.ts || '1.2.840.10008.1.2';
      if (ts === '1.2.840.10008.1.2') explicit = false;
      else if (ts === '1.2.840.10008.1.2.1' || ts === '1.2.840.10008.1.2.1.99') explicit = true;
      else if (ts === '1.2.840.10008.1.2.2') throw new Error('big-endian');
      else throw new Error('compressed:' + ts);
      if (!d.ts && p === 0) { const vr = String.fromCharCode(buf[4], buf[5]); explicit = /^[A-Z]{2}$/.test(vr); }
    }
    const el = elem(p, u16(v, p) === 2 ? true : explicit); p += el.hdr;
    if (el.tag === '7fe00010') {
      if (el.len === 0xffffffff) throw new Error('compressed:encapsulated');
      d.pixOff = p; d.pixLen = Math.min(el.len, n - p); break;
    }
    if (el.len === 0xffffffff) { p = skipUndef(p, explicit); continue; }
    const k = WANT[el.tag];
    if (k) {
      if (NUM.has(k)) d[k] = u16(v, p);
      else d[k] = str(p, el.len);
    }
    p += el.len;
  }
  if (!d.pixOff || !d.rows || !d.cols) return null;
  return d;
}
const nums = s => (s || '').split('\\').map(Number).filter(x => !isNaN(x));

// ---------- збирання об'єму ----------
export async function loadVolume(sources, onProgress) {
  // sources: масив File/Blob; ZIP розпаковуємо
  const items = [];
  for (const f of sources) {
    if (f.url) { items.push({ name: f.name, size: f.size, read: async () => new Uint8Array(await (await fetch(f.url)).arrayBuffer()) }); continue; }
    const name = f.name || '';
    let isZip = /\.zip$/i.test(name);
    if (!isZip) { const sig = new DataView(await f.slice(0, 4).arrayBuffer()); isZip = sig.byteLength === 4 && u32(sig, 0) === 0x04034b50; }
    if (isZip) { const es = await zipEntries(f); es.forEach(en => items.push({ name: en.name, size: en.size, read: () => zipRead(f, en) })); }
    else items.push({ name, size: f.size, read: async () => new Uint8Array(await f.arrayBuffer()) });
  }
  const cand = items.filter(it => it.size > 1024 && !/\.(txt|xml|html?|jpe?g|png|pdf|exe|dll|ini|inf|db|json|js|css|bmp|ico|lnk|bat|cmd|plist|ds_store)$/i.test(it.name));
  if (!cand.length) throw new Error('В архіві не знайдено файлів DICOM');
  const slices = []; let compressed = null, done = 0;
  for (const it of cand) {
    onProgress?.(++done, cand.length);
    let buf; try { buf = await it.read(); } catch (e) { continue; }
    let d; try { d = parseDicom(buf); } catch (e) { if (String(e.message).startsWith('compressed')) compressed = e.message; continue; }
    if (!d || (d.spp && d.spp !== 1)) continue;
    const frames = Math.max(1, parseInt(d.frames) || 1), fsz = d.rows * d.cols;
    const bytes = d.bits === 8 ? 1 : 2;
    const slope = parseFloat(d.slope) || 1, icpt = parseFloat(d.icpt) || 0;
    const pos = nums(d.pos), ps = nums(d.ps), th = parseFloat(d.gap) || parseFloat(d.thick) || 0;
    for (let fr = 0; fr < frames; fr++) {
      const o = d.pixOff + fr * fsz * bytes; if (o + fsz * bytes > buf.byteLength + 2) break;
      const out = new Int16Array(fsz);
      if (bytes === 1) for (let i = 0; i < fsz; i++) out[i] = buf[o + i] * slope + icpt;
      else { const dv = new DataView(buf.buffer, buf.byteOffset + o, Math.min(fsz * 2, buf.byteLength - o)); const sg = d.sign === 1; const m = dv.byteLength >> 1;
        for (let i = 0; i < m; i++) { const raw = sg ? dv.getInt16(i * 2, true) : dv.getUint16(i * 2, true); const x = raw * slope + icpt; out[i] = x > 32767 ? 32767 : x < -32768 ? -32768 : x; } }
      slices.push({ rows: d.rows, cols: d.cols, z: pos.length === 3 ? pos[2] + fr * (th || 1) : null, inst: (parseInt(d.inst) || 0) * 10000 + fr, data: out, ps, th, wc: nums(d.wc)[0], ww: nums(d.ww)[0], mod: d.mod });
    }
  }
  if (!slices.length) throw new Error(compressed ? 'Знімки в стиснутому форматі DICOM (' + compressed.split(':')[1] + '). Такий поки не відкривається, спробуйте експорт без стиснення.' : 'Не вдалося прочитати знімки DICOM');
  // беремо найбільшу серію з однаковим розміром
  const key = s => s.rows + 'x' + s.cols, groups = {};
  slices.forEach(s => (groups[key(s)] = groups[key(s)] || []).push(s));
  const ser = Object.values(groups).sort((a, b) => b.length - a.length)[0];
  const hasZ = ser.every(s => s.z != null) && new Set(ser.map(s => s.z)).size === ser.length;
  ser.sort((a, b) => hasZ ? a.z - b.z : a.inst - b.inst);
  const { rows, cols } = ser[0], nz = ser.length;
  const vol = new Int16Array(rows * cols * nz);
  ser.forEach((s, k) => { vol.set(s.data, k * rows * cols); s.data = null; });
  const dy = ser[0].ps[0] || 1, dx = ser[0].ps[1] || dy;
  let dz = hasZ && nz > 1 ? Math.abs(ser[nz - 1].z - ser[0].z) / (nz - 1) : ser[0].th || dx;
  if (!dz) dz = dx;
  // автоматичне вікно: перцентилі
  const sample = []; for (let i = 0; i < vol.length; i += Math.max(1, Math.floor(vol.length / 200000))) sample.push(vol[i]);
  sample.sort((a, b) => a - b);
  const lo = sample[Math.floor(sample.length * .02)], hi = sample[Math.floor(sample.length * .998)];
  return { vol, rows, cols, nz, dx, dy, dz, lo, hi, min: sample[0], max: sample[sample.length - 1] };
}

// ---------- переглядач ----------
export function openCT(V, title) {
  const ov = document.createElement('div'); ov.className = 'ct';
  const c = { z: V.nz >> 1, y: V.rows >> 1, x: V.cols >> 1 };
  let lo = V.lo, hi = V.hi;
  ov.innerHTML = `<header class="vw-top"><button class="g" data-ct-close>← Назад</button><b class="ct-title"></b><span class="sp"></span>
<label class="ct-w small">Яскравість<input type="range" data-ct-l min="0" max="1000"></label><label class="ct-w small">Контраст<input type="range" data-ct-w min="1" max="1000"></label><button class="g small" data-ct-auto>Авто</button></header>
<div class="ct-grid">${[['ax', 'Аксіальний (згори)', 'z', V.nz], ['co', 'Корональний (спереду)', 'y', V.rows], ['sa', 'Сагітальний (збоку)', 'x', V.cols]].map(([k, n, a, m]) => `<div class="ct-p ct-${k}"><div class="ct-h small"><span>${n}</span><span class="muted" data-ct-n="${a}"></span></div><div class="ct-c"><canvas data-ct-cv="${k}"></canvas></div><input type="range" data-ct-s="${a}" min="0" max="${m - 1}" value="${c[a]}" aria-label="${n}"></div>`).join('')}</div>
<div class="vw-hint small muted">Гортайте зрізи повзунком або коліщатком миші над зображенням. Натисніть на зображення, щоб навести інші проєкції на цю точку. Це перегляд, не діагностичний інструмент.</div>`;
  ov.querySelector('.ct-title').textContent = title;
  document.body.append(ov); document.body.style.overflow = 'hidden';
  const cv = k => ov.querySelector(`[data-ct-cv="${k}"]`);
  const R = V.rows, C = V.cols, Z = V.nz, plane = R * C;
  const span = V.max - V.min || 1;
  const sl = ov.querySelector('[data-ct-l]'), sw = ov.querySelector('[data-ct-w]');
  const syncSliders = () => { sl.value = Math.round(((lo + hi) / 2 - V.min) / span * 1000); sw.value = Math.max(1, Math.round((hi - lo) / span * 1000)); };
  const setup = (k, w, h) => { const el = cv(k); el.width = w; el.height = h; return el.getContext('2d'); };
  const ctx = { ax: setup('ax', C, R, C * V.dx, R * V.dy), co: setup('co', C, Z, C * V.dx, Z * V.dz), sa: setup('sa', R, Z, R * V.dy, Z * V.dz) };
  const imgs = { ax: ctx.ax.createImageData(C, R), co: ctx.co.createImageData(C, Z), sa: ctx.sa.createImageData(R, Z) };
  const g = x => { const t = (x - lo) / (hi - lo || 1); return t <= 0 ? 0 : t >= 1 ? 255 : t * 255 | 0; };
  const put = (k, get, w, h) => { const im = imgs[k], d = im.data; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = (j * w + i) * 4, val = g(get(i, j)); d[q] = d[q + 1] = d[q + 2] = val; d[q + 3] = 255; } ctx[k].putImageData(im, 0, 0); };
  const cross = (k, x, y, w, h) => { const t = ctx[k]; t.strokeStyle = 'rgba(14,143,135,.8)'; t.lineWidth = Math.max(1, w / 400); t.beginPath(); t.moveTo(x + .5, 0); t.lineTo(x + .5, h); t.moveTo(0, y + .5); t.lineTo(w, y + .5); t.stroke(); };
  let pend = 0;
  const draw = () => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0;
    put('ax', (i, j) => V.vol[c.z * plane + j * C + i], C, R); cross('ax', c.x, c.y, C, R);
    put('co', (i, j) => V.vol[(Z - 1 - j) * plane + c.y * C + i], C, Z); cross('co', c.x, Z - 1 - c.z, C, Z);
    put('sa', (i, j) => V.vol[(Z - 1 - j) * plane + i * C + c.x], R, Z); cross('sa', c.y, Z - 1 - c.z, R, Z);
    ov.querySelectorAll('[data-ct-s]').forEach(s => { s.value = c[s.dataset.ctS]; });
    ov.querySelector('[data-ct-n="z"]').textContent = `${c.z + 1} / ${Z}`; ov.querySelector('[data-ct-n="y"]').textContent = `${c.y + 1} / ${R}`; ov.querySelector('[data-ct-n="x"]').textContent = `${c.x + 1} / ${C}`;
  }); };
  syncSliders(); draw();
  const clamp = (a, v) => Math.max(0, Math.min((a === 'z' ? Z : a === 'y' ? R : C) - 1, v));
  ov.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.ctS) { c[t.dataset.ctS] = +t.value; draw(); }
    if (t.dataset.ctL !== undefined || t.dataset.ctW !== undefined) { const mid = V.min + sl.value / 1000 * span, wd = sw.value / 1000 * span; lo = mid - wd / 2; hi = mid + wd / 2; draw(); }
  });
  const axisOf = { ax: 'z', co: 'y', sa: 'x' };
  ov.addEventListener('wheel', e => { const el = e.target.closest('[data-ct-cv]'); if (!el) return; e.preventDefault(); const a = axisOf[el.dataset.ctCv]; c[a] = clamp(a, c[a] + (e.deltaY > 0 ? 1 : -1)); draw(); }, { passive: false });
  ov.addEventListener('click', e => {
    if (e.target.closest('[data-ct-close]')) return close();
    if (e.target.closest('[data-ct-auto]')) { lo = V.lo; hi = V.hi; syncSliders(); return draw(); }
    const el = e.target.closest('[data-ct-cv]'); if (!el) return;
    const r = el.getBoundingClientRect(), s = Math.min(r.width / el.width, r.height / el.height), ox = r.left + (r.width - el.width * s) / 2, oy = r.top + (r.height - el.height * s) / 2;
    const fx = (e.clientX - ox) / (el.width * s), fy = (e.clientY - oy) / (el.height * s), k = el.dataset.ctCv;
    if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return;
    if (k === 'ax') { c.x = clamp('x', fx * C | 0); c.y = clamp('y', fy * R | 0); }
    if (k === 'co') { c.x = clamp('x', fx * C | 0); c.z = clamp('z', Z - 1 - (fy * Z | 0)); }
    if (k === 'sa') { c.y = clamp('y', fx * R | 0); c.z = clamp('z', Z - 1 - (fy * Z | 0)); }
    draw();
  });
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  function close() { ov.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', onKey); }
}
