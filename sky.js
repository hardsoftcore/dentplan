// Живе небо на фоні: час доби за годинником браузера, погода лише якщо користувач увімкне.
const PH = {
  dawn: { sky: ['#24345f', '#7d5a8f', '#e9978f', '#fcd6b0'], sun: { x: 260, y: 600, r: 46, c: '#ffd9a0', g: '#ff9e7a' }, mtn: ['#b893b4', '#7c6f9f', '#4a527c', '#2c3558'], mist: '#f7c9b5', stars: .35, cloud: '#f9d2c4' },
  day: { sky: ['#3e97d6', '#6fbbe6', '#a9dcf2', '#e3f5fb'], sun: { x: 1320, y: 150, r: 50, c: '#fffbe8', g: '#fff1b8' }, mtn: ['#a9d0dd', '#79b4b8', '#4f9a92', '#2f7a72'], mist: '#e6f6f8', stars: 0, cloud: '#ffffff' },
  dusk: { sky: ['#1f2a5c', '#6a3f7d', '#e0746a', '#ffc37f'], sun: { x: 1180, y: 590, r: 58, c: '#ffd08a', g: '#ff7a59' }, mtn: ['#b07796', '#7a4d77', '#4a3260', '#271c3d'], mist: '#f3a98f', stars: .25, cloud: '#ffc3a8' },
  night: { sky: ['#030818', '#0a1636', '#132a52', '#1d3b64'], sun: { x: 1330, y: 140, r: 34, c: '#f3f1e6', g: '#9fb8e8', moon: true }, mtn: ['#22375a', '#182a48', '#101e36', '#081224'], mist: '#2b4a74', stars: 1, cloud: '#43577e' },
};
const NAMES = { auto: 'Авто (за часом)', dawn: 'Світанок', day: 'День', dusk: 'Захід сонця', night: 'Ніч' };
export const skyNames = NAMES;
const phaseByTime = (d = new Date()) => { const h = d.getHours() + d.getMinutes() / 60; return h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 18 ? 'day' : h >= 18 && h < 21 ? 'dusk' : 'night'; };
export const skyMode = () => localStorage.getItem('sky') || 'auto';
export const skyPhase = () => { const m = skyMode(); return m === 'auto' ? phaseByTime() : m; };

// детермінований «випадковий» генератор, щоб зірки не стрибали
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const STARS = Array.from({ length: 140 }, () => [rnd() * 1600, rnd() * 520, rnd() * 1.4 + .3, rnd() * 6]);

function ridge(y0, amp, seed, n = 26, smooth = false) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n * 12; const h = .55 * Math.sin(t * .9 + seed) + .3 * Math.sin(t * 2.1 + seed * 1.9) + .18 * Math.sin(t * 4.7 + seed * .7); pts.push([i * 1600 / n, y0 - amp * (h + .6)]); }
  let d = `M0 900 L${pts[0][0]} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) { const [x, y] = pts[i]; if (smooth) { const [px, py] = pts[i - 1]; d += ` Q${px + (x - px) / 2} ${(py - 6).toFixed(1)} ${x} ${y.toFixed(1)}`; } else d += ` L${x} ${y.toFixed(1)}`; }
  return d + ' L1600 900 Z';
}
function cloud(x, y, s, o, cls) {
  return `<g class="cl ${cls}" style="--x:${x}px" opacity="${o}"><g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="120" ry="34"/><ellipse cx="-50" cy="-18" rx="60" ry="38"/><ellipse cx="30" cy="-30" rx="70" ry="48"/><ellipse cx="90" cy="-8" rx="55" ry="30"/></g></g>`;
}

function svg(ph, w) {
  const P = PH[ph], s = P.sun, cloudy = w?.clouds ?? (ph === 'day' ? .35 : .25), rain = w?.rain, snow = w?.snow, fog = w?.fog;
  const nCl = Math.round(2 + cloudy * 7);
  const clouds = Array.from({ length: nCl }, (_, i) => cloud((i * 397) % 1700 - 100, 110 + (i * 83) % 260, .7 + ((i * 37) % 10) / 12, (.45 + cloudy * .45) * (ph === 'night' ? .55 : 1), i % 2 ? 'slow' : 'fast')).join('');
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="skg" x1="0" y1="0" x2="0" y2="1">${P.sky.map((c, i) => `<stop offset="${[0, .45, .75, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>
<radialGradient id="sung"><stop offset="0" stop-color="${s.g}" stop-opacity=".85"/><stop offset=".35" stop-color="${s.g}" stop-opacity=".28"/><stop offset="1" stop-color="${s.g}" stop-opacity="0"/></radialGradient>
<linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.mist}" stop-opacity="0"/><stop offset="1" stop-color="${P.mist}" stop-opacity=".75"/></linearGradient>
<linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.sky[3]}" stop-opacity=".9"/><stop offset="1" stop-color="${P.sky[1]}" stop-opacity=".9"/></linearGradient>
<filter id="blur8"><feGaussianBlur stdDeviation="8"/></filter><filter id="blur3"><feGaussianBlur stdDeviation="3"/></filter>
</defs>
<rect width="1600" height="900" fill="url(#skg)"/>
<g class="stars" opacity="${P.stars}">${STARS.map(([x, y, r, d]) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(2)}" fill="#fff" style="animation-delay:-${d.toFixed(1)}s"/>`).join('')}</g>
<circle cx="${s.x}" cy="${s.y}" r="${s.r * 6}" fill="url(#sung)"/>
${s.moon ? `<mask id="mm"><rect width="1600" height="900" fill="#fff"/><circle cx="${s.x + 15}" cy="${s.y - 9}" r="${s.r * .88}" fill="#000"/></mask>` : ''}<circle cx="${s.x}" cy="${s.y}" r="${s.r}" fill="${s.c}" ${s.moon ? 'mask="url(#mm)"' : ''}/>
<g fill="${P.cloud}" filter="url(#blur8)">${clouds}</g>
<path d="${ridge(560, 120, 1, 22)}" fill="${P.mtn[0]}" opacity=".8"/>
<path d="${ridge(640, 90, 2.4, 30)}" fill="${P.mtn[1]}" opacity=".92"/>
<rect y="560" width="1600" height="160" fill="url(#mist)"/>
<path d="${ridge(720, 40, 4.1, 16, true)}" fill="${P.mtn[2]}"/>
<rect y="760" width="1600" height="140" fill="url(#lake)" opacity=".55"/>
<path d="M${s.x - 40} 770 h80 M${s.x - 70} 790 h140 M${s.x - 30} 812 h60 M${s.x - 90} 836 h180" stroke="${s.c}" stroke-width="3" stroke-linecap="round" opacity=".35" filter="url(#blur3)"/>
<path d="${ridge(850, 26, 6.3, 18, true)}" fill="${P.mtn[3]}"/>
${fog ? `<rect width="1600" height="900" fill="${P.mist}" opacity=".45"/>` : ''}
${rain ? `<g class="rain" stroke="#dbe8f5" stroke-width="1.4" opacity=".55">${STARS.slice(0, 90).map(([x, y]) => `<line x1="${x.toFixed(0)}" y1="${(y + 100).toFixed(0)}" x2="${(x - 8).toFixed(0)}" y2="${(y + 128).toFixed(0)}"/>`).join('')}</g>` : ''}
${snow ? `<g class="snow" fill="#fff" opacity=".85">${STARS.slice(0, 110).map(([x, y, r]) => `<circle cx="${x.toFixed(0)}" cy="${(y + 120).toFixed(0)}" r="${(r * 1.8).toFixed(1)}"/>`).join('')}</g>` : ''}
</svg>`;
}

// ---------- погода (за згодою) ----------
let weather = null;
export const weatherOn = () => localStorage.getItem('weather') === 'on';
const wFromCode = c => ({ clouds: c <= 1 ? .1 : c <= 3 ? .45 + (c - 1) * .2 : .8, fog: c === 45 || c === 48, rain: (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95, snow: (c >= 71 && c <= 77) || c === 85 || c === 86 });
export const weatherText = () => weather?.text || '';
async function loadWeather() {
  if (!weatherOn() || !navigator.geolocation) return;
  try {
    const pos = await new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, no, { timeout: 10000, maximumAge: 3600e3 }));
    const lat = pos.coords.latitude.toFixed(2), lon = pos.coords.longitude.toFixed(2);
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=weather_code,temperature_2m,is_day`);
    const j = await r.json(), c = j.current.weather_code;
    weather = { ...wFromCode(c), text: `${Math.round(j.current.temperature_2m)}°` };
  } catch (e) { weather = null; }
  paint();
}

// ---------- малювання ----------
let host, last = '';
export function paint() {
  host = host || document.getElementById('sky');
  if (!host) { host = document.createElement('div'); host.id = 'sky'; host.setAttribute('aria-hidden', 'true'); document.body.prepend(host); }
  const ph = skyPhase(), key = ph + JSON.stringify(weather);
  document.documentElement.dataset.sky = ph;
  if (key === last) return; last = key;
  host.innerHTML = svg(ph, weather) + '<div class="sky-veil"></div>';
}
export function initSky() {
  paint();
  setInterval(paint, 5 * 60e3);
  loadWeather(); setInterval(loadWeather, 30 * 60e3);
}
export function setSky(mode) { localStorage.setItem('sky', mode); last = ''; paint(); }
export function setWeather(on) { localStorage.setItem('weather', on ? 'on' : 'off'); if (on) loadWeather(); else { weather = null; last = ''; paint(); } }
