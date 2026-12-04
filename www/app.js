/* Lerntagebuch – Ausbildungsnachweis-App (Formular „Lerntagebuch“, Stand 11/2025) · © Florian Enders */
'use strict';

/* ---------- Grunddaten ---------- */
const LF = [
  ['LF1', 'Das Unternehmen und die eigene Rolle im Betrieb beschreiben'],
  ['LF2', 'Arbeitsplätze nach Kundenwunsch ausstatten'],
  ['LF3', 'Clients in Netzwerke einbinden'],
  ['LF4', 'Schutzbedarfsanalyse im eigenen Arbeitsbereich durchführen'],
  ['LF5', 'Software zur Verwaltung von Daten anpassen'],
  ['LF6', 'Serviceanfragen bearbeiten'],
  ['LF7', 'Cyber-physische Systeme ergänzen'],
  ['LF8', 'Daten systemübergreifend bereitstellen'],
  ['LF9', 'Netzwerke und Dienste bereitstellen'],
  ['LF10', 'Serverdienste bereitstellen und Administrationsaufgaben automatisieren'],
  ['LF11', 'Betrieb und Sicherheit vernetzter Systeme gewährleisten'],
  ['LF12', 'Kundenspezifisches Systemintegrationsprojekt umsetzen'],
];
// Schlüsselwörter für die Offline-Lernfeld-Schätzung
const LF_KEYS = {
  LF1: /unternehmen|betrieb kennen|organigramm|einarbeitung|abteilung(en)? kennen|rolle|vorstellung|rundgang/,
  LF2: /arbeitsplatz|rechner|notebook|laptop|pc\b|monitor|drucker|peripherie|hardware|installier|einricht|imag(e|ing)|bios|tastatur|dockingstation|beschaffung/,
  LF3: /client|domäne|domain beitr|netzlaufwerk|ip-?adress|lan|wlan|netzwerkkabel|patch|dose|verbindung/,
  LF4: /schutzbedarf|datenschutz|dsgvo|passwort|virenschutz|antivirus|bsi|grundschutz|berechtigung/,
  LF5: /datenbank|sql|excel|tabelle|skript.*daten|access\b|software anpass/,
  LF6: /ticket|support|anfrage|hotline|störung|kunde|anwender|helpdesk|fehler(suche|behebung)|telefon/,
  LF7: /sensor|iot|raspberry|arduino|mikrocontroller|steuerung|smart/,
  LF8: /schnittstelle|api|json|xml|csv|export|import|synchronis|freigabe/,
  LF9: /switch|vlan|router|routing|subnetz|dhcp|dns|firewall-regel|netzwerk|ipv6|wlan-controller|access ?point|vpn/,
  LF10: /server|active directory|\bad\b|gruppenrichtlinie|gpo|powershell|bash|skript|automatis|hyper-?v|vmware|proxmox|virtuell|exchange|linux/,
  LF11: /backup|sicherung|monitoring|patch|update|firewall|sicherheit|log|wiederherstell|usv|überwach/,
  LF12: /projekt|planung|angebot|kostenkalk/,
};
const ORTE = ['Akademie', 'Betrieb', 'mobil', 'Urlaub', 'Krank', 'Feiertag'];
const ORT_LABEL = { Akademie: 'Akademie/Standort', Betrieb: 'Betrieb', mobil: 'mobil', Urlaub: 'Urlaub', Krank: 'Krank', Feiertag: 'Feiertag' };
const LERNORT = ['Akademie', 'Betrieb', 'mobil'];             // Ankreuzfelder im Formular
const unitOf = ort => ort === 'Betrieb' ? 'h' : 'UE';       // 1 UE = 45 min, Betrieb in h
const VM = ['betreute Selbstlernphase', 'E-Learning', 'Gruppenarbeit', 'Präsentation/Vortrag', 'Projektarbeit'];
const VM_SHORT = ['Selbstlernphase', 'E-Learning', 'Gruppenarbeit', 'Präsentation', 'Projektarbeit'];
const VM_KEYS = [/selbst|eigenständig|selbstlern|übungsaufgabe|übungen/, /e-?learning|online|video|lernplattform|moodle|webinar|ilias/,
  /gruppe|team|zusammen mit|partner/, /präsent|vortrag|referat|vorgestellt|vorstellen/, /projekt/];
const TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr'];
const TAGE_LANG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];
const isAbsent = o => ['Urlaub', 'Krank', 'Feiertag'].includes(o);
const STATUS = ['offen', 'fertig', 'unterschrieben'];

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const Cap = window.Capacitor;
const native = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
const P = (Cap && Cap.Plugins) || {};

/* ---------- Speicher ---------- */
const STORE = 'bh.v1';
let db = load();
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(STORE)); } catch (e) {}
  const def = { name: '', beruf: 'Fachinformatiker für Systemintegration', start: '', ueMoDo: 10, ueFr: 7, std: 8, land: 'BY', key: '', model: 'gemini-flash-latest' };
  if (!d || !d.weeks) return { settings: def, weeks: {} };
  d.settings = { ...def, ...d.settings };
  Object.values(d.weeks).forEach(w => {               // Migration aus v1.0
    w.thema = w.thema ?? w.abt ?? ''; w.bem = w.bem ?? '';
    w.days.forEach(x => { if (x.ort === 'Unterricht') x.ort = 'Akademie'; x.vm = x.vm || []; });
  });
  return d;
}
let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(() => localStorage.setItem(STORE, JSON.stringify(db)), 250); }
function saveNow() { clearTimeout(saveT); localStorage.setItem(STORE, JSON.stringify(db)); }
window.addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => document.hidden && saveNow());

/* ---------- Datum ---------- */
const pad = n => String(n).padStart(2, '0');
const fmt = d => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
const fmtShort = d => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`;
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
function monday(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const wd = (x.getDay() + 6) % 7; return addDays(x, -wd); }
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear(); const w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return { y, w };
}
const keyOf = mon => { const { y, w } = isoWeek(mon); return `${y}-W${pad(w)}`; };
function monOfKey(k) {
  const [y, w] = k.split('-W').map(Number);
  const jan4 = new Date(y, 0, 4); return addDays(monday(jan4), (w - 1) * 7);
}
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mo - 1, da);
}
const holCache = {};
function holidays(y) {
  const land = db.settings.land || 'BY', ck = y + land;
  if (holCache[ck]) return holCache[ck];
  const e = easter(y), H = {};
  const add = (d, n) => { H[ymd(d)] = n; };
  add(new Date(y, 0, 1), 'Neujahr');
  add(addDays(e, -2), 'Karfreitag'); add(addDays(e, 1), 'Ostermontag');
  add(new Date(y, 4, 1), 'Tag der Arbeit'); add(addDays(e, 39), 'Christi Himmelfahrt');
  add(addDays(e, 50), 'Pfingstmontag'); add(new Date(y, 9, 3), 'Tag der Deutschen Einheit');
  add(new Date(y, 11, 25), '1. Weihnachtstag'); add(new Date(y, 11, 26), '2. Weihnachtstag');
  if (land.startsWith('BY')) {
    add(new Date(y, 0, 6), 'Heilige Drei Könige'); add(addDays(e, 60), 'Fronleichnam');
    add(new Date(y, 10, 1), 'Allerheiligen');
    if (land === 'BY') add(new Date(y, 7, 15), 'Mariä Himmelfahrt');
  }
  return (holCache[ck] = H);
}
const holidayOf = d => holidays(d.getFullYear())[ymd(d)] || '';

/* ---------- Wochen ---------- */
let curKey = keyOf(monday(new Date()));
function autoNr(key) {
  const s = db.settings.start; if (!s) return '';
  const start = monday(new Date(s + 'T12:00:00'));
  const n = Math.round((monOfKey(key) - start) / (7 * 864e5)) + 1;
  return n > 0 ? String(n) : '';
}
function defHours(ort, i) { const s = db.settings; return isAbsent(ort) ? 0 : ort === 'Betrieb' ? (Number(s.std) || 8) : (i === 4 ? Number(s.ueFr ?? 7) : Number(s.ueMoDo ?? 10)); }
function newWeek(key) {
  const mon = monOfKey(key);
  return {
    nr: '', thema: '', bem: '', status: 0,
    days: TAGE.map((_, i) => {
      const hol = holidayOf(addDays(mon, i)), ort = hol ? 'Feiertag' : 'Akademie';
      return { ort, h: defHours(ort, i), text: '', lf: [], vm: [] };
    }),
  };
}
function week(key = curKey, create = false) {
  if (db.weeks[key]) return db.weeks[key];
  const w = newWeek(key);
  if (create) db.weeks[key] = w;
  return w;
}
const touch = () => { if (!db.weeks[curKey]) db.weeks[curKey] = week(curKey); save(); return db.weeks[curKey]; };
const sumUnit = (w, u) => w.days.reduce((s, d) => s + (!isAbsent(d.ort) && unitOf(d.ort) === u ? (Number(d.h) || 0) : 0), 0);
const weekLabel = w => { const ue = sumUnit(w, 'UE'), h = sumUnit(w, 'h'); return [ue && fmtH(ue) + ' UE', h && fmtH(h) + ' h'].filter(Boolean).join(' · ') || '0'; };
const isEmpty = w => !w.thema && !w.bem && w.days.every(d => !d.text.trim());
/* Was fehlt noch, damit die Woche abgabefertig ist? */
function checkWeek(w) {
  const out = [];
  if (!db.settings.name) out.push({ t: 'Name fehlt (Einstellungen)', go: 'set' });
  if (!w.thema.trim()) out.push({ t: 'Wochenthema lt. Lehrplan fehlt', go: 'wThema' });
  w.days.forEach((d, i) => {
    if (isAbsent(d.ort)) return;
    if (!d.text.trim()) out.push({ t: `${TAGE_LANG[i]}: keine Inhalte`, go: i });
    else if (!d.lf.length) out.push({ t: `${TAGE_LANG[i]}: kein Lernfeld`, go: i });
    if (!d.h) out.push({ t: `${TAGE_LANG[i]}: keine ${unitOf(d.ort)} eingetragen`, go: i });
  });
  return out;
}
function renderCheck(w) {
  const box = $('#wCheck'); if (!box) return;
  const issues = checkWeek(w);
  box.className = 'check-card ' + (issues.length ? 'warn' : 'ok');
  box.innerHTML = issues.length
    ? `<b>Noch ${issues.length} ${issues.length === 1 ? 'Punkt' : 'Punkte'} offen</b>` + issues.map(x => `<button class="issue" data-go="${x.go}">${esc(x.t)} →</button>`).join('')
    : `<b>✓ Woche vollständig</b><span>Alles ausgefüllt – bereit für die Word-Datei.${w.status === 0 ? ' <button class="issue" data-done="1">Als „fertig“ markieren</button>' : ''}</span>`;
}

/* ---------- UI: Woche ---------- */
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
const openDays = new Set();
function autoOpen() {               // beim ersten Anzeigen einer Woche: heutigen bzw. ersten unvollständigen Tag öffnen
  if ([...openDays].some(k => k.startsWith(curKey))) return;
  const w = week(), mon = monOfKey(curKey), today = ymd(new Date());
  let i = w.days.findIndex((_, j) => ymd(addDays(mon, j)) === today);
  if (i < 0) i = w.days.findIndex(d => !isAbsent(d.ort) && (!d.text.trim() || !d.lf.length));
  if (i >= 0) openDays.add(curKey + i);
}
function renderWeek() {
  autoOpen();
  const mon = monOfKey(curKey), w = week();
  const { w: kw, y } = isoWeek(mon);
  $('#kwLbl').textContent = `KW ${kw} · ${y}`;
  $('#rngLbl').textContent = `${fmt(mon)} – ${fmt(addDays(mon, 4))}`;
  $('#wNr').value = w.nr; $('#wNr').placeholder = autoNr(curKey) || '–';
  $('#wThema').value = w.thema; $('#wBem').value = w.bem;
  $$('#wStatus .chip').forEach(c => c.classList.toggle('on', +c.dataset.s === w.status));
  $('#days').innerHTML = w.days.map((d, i) => {
    const dt = addDays(mon, i), hol = holidayOf(dt), off = isAbsent(d.ort);
    const cls = d.ort === 'Akademie' ? 'school' : (off ? 'off' : '');
    const open = openDays.has(curKey + i);
    const first = d.text.trim().split('\n')[0].replace(/^[-–•]\s*/, '');
    const flag = off ? '' : (!d.text.trim() ? '<i class="fl warn">leer</i>' : !d.lf.length ? '<i class="fl warn">LF?</i>' : '<i class="fl ok">✓</i>');
    return `<div class="card day ${cls} ${open ? 'open' : ''}" data-i="${i}">
      <div class="dayhead" data-toggle="1">
        <div class="dayname">${TAGE[i]}</div>
        <div class="daydate">${fmtShort(dt)}${hol ? `<div class="hol">${esc(hol)}</div>` : ''}</div>
        <select data-k="ort">${ORTE.map(o => `<option value="${o}" ${o === d.ort ? 'selected' : ''}>${ORT_LABEL[o]}</option>`).join('')}</select>
        ${off ? '' : `<input data-k="h" type="number" step="${unitOf(d.ort) === 'h' ? 0.25 : 1}" min="0" max="16" value="${d.h}" aria-label="Zeit"><span class="unit">${unitOf(d.ort)}</span>`}
        <span class="caret">${open ? '▴' : '▾'}</span>
      </div>
      <div class="dsum" data-toggle="1"><span class="tx ${first ? '' : 'mut'}">${first ? esc(first) : (off ? esc(hol || ORT_LABEL[d.ort]) : 'Noch nichts eingetragen – antippen')}</span><span class="badges">${d.lf.map(l => `<b>${l}</b>`).join('')}${flag}</span></div>
      <div class="dbody">
      <textarea data-k="text" placeholder="${off ? 'optional' : 'Unterrichtsthemen / betriebliche Inhalte – Stichpunkte oder einfach einsprechen …'}">${esc(d.text)}</textarea>
      <div class="sub">Lernfeld(er)</div>
      <div class="chips">${lfChips(d.lf, false)}</div>
      <div class="sub">vermittelt durch</div>
      <div class="chips vmbox">${VM.map((v, j) => `<span class="chip vm ${d.vm.includes(v) ? 'on' : ''}" data-vm="${j}">${VM_SHORT[j]}</span>`).join('')}</div>
      <div class="tools">
        <button class="btn" data-act="mic">🎤 Diktat</button>
        <button class="btn" data-act="ai">✨ Formulieren</button>
      </div>
      </div>
    </div>`;
  }).join('');
  $('#wSum').textContent = weekLabel(w);
  renderCheck(w);
}
function lfChips(sel, open) {
  const list = open ? LF : LF.filter(([k]) => sel.includes(k));
  return list.map(([k, t]) => `<span class="chip ${sel.includes(k) ? 'on' : ''}" data-lf="${k}" title="${esc(t)}">${k}</span>`).join('')
    + `<span class="chip" data-lf="+">${open ? '✓ fertig' : '+ Lernfeld'}</span>`;
}
const fmtH = h => (Math.round(h * 100) / 100).toLocaleString('de-DE');

$('#days').addEventListener('input', e => {
  const card = e.target.closest('.day'); if (!card) return;
  const w = touch(), d = w.days[+card.dataset.i], k = e.target.dataset.k;
  if (k === 'h') d.h = parseFloat(e.target.value) || 0;
  else if (k === 'text') d.text = e.target.value;
  $('#wSum').textContent = weekLabel(w); save(); renderCheck(w);
  if (k === 'text') { const s = card.querySelector('.dsum .tx'); if (s) { const f = d.text.trim().split('\n')[0].replace(/^[-–•]\s*/, ''); if (f) { s.textContent = f; s.classList.remove('mut'); } } }
});
$('#days').addEventListener('change', e => {
  if (e.target.dataset.k !== 'ort') return;
  const card = e.target.closest('.day'), w = touch(), d = w.days[+card.dataset.i];
  const before = d.ort; d.ort = e.target.value;
  if (isAbsent(d.ort) || isAbsent(before) || unitOf(before) !== unitOf(d.ort)) d.h = defHours(d.ort, +card.dataset.i);
  save(); renderWeek();
});
$('#days').addEventListener('click', e => {
  const card = e.target.closest('.day'); if (!card) return;
  if (e.target.closest('[data-toggle]') && !e.target.closest('select,input')) {
    const k = curKey + card.dataset.i, o = !card.classList.contains('open');
    o ? openDays.add(k) : openDays.delete(k);
    card.classList.toggle('open', o); card.querySelector('.caret').textContent = o ? '▴' : '▾';
    if (o) setTimeout(() => card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
    return;
  }
  const i = +card.dataset.i, chip = e.target.closest('[data-lf]'), btn = e.target.closest('[data-act]'), vm = e.target.closest('[data-vm]');
  if (vm) {
    const d = touch().days[i], v = VM[+vm.dataset.vm];
    d.vm = d.vm.includes(v) ? d.vm.filter(x => x !== v) : VM.filter(x => x === v || d.vm.includes(x));
    vm.classList.toggle('on', d.vm.includes(v)); save(); return;
  }
  if (chip) {
    const box = chip.parentElement, k = chip.dataset.lf;
    const open = box.dataset.open === '1';
    if (k === '+') { box.dataset.open = open ? '' : '1'; box.innerHTML = lfChips(week().days[i].lf, !open); return; }
    const d = touch().days[i];
    d.lf = d.lf.includes(k) ? d.lf.filter(x => x !== k) : [...d.lf, k].sort((a, b) => +a.slice(2) - +b.slice(2));
    save(); box.innerHTML = lfChips(d.lf, open); return;
  }
  if (btn && btn.dataset.act === 'mic') dictate(card.querySelector('textarea'), btn);
  if (btn && btn.dataset.act === 'ai') formulate(i, btn);
});
['wNr:nr', 'wThema:thema', 'wBem:bem'].forEach(p => {
  const [id, k] = p.split(':');
  $('#' + id).addEventListener('input', e => { touch()[k] = e.target.value; save(); if (k === 'thema') renderCheck(week()); });
});
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'), dn = e.target.closest('[data-done]');
  if (dn) { touch().status = 1; save(); renderWeek(); planReminder(); toast('Woche als fertig markiert.'); return; }
  if (!g) return;
  const v = g.dataset.go;
  if (v === 'set') return show('set');
  if (v !== 'wThema' && !openDays.has(curKey + v)) { openDays.add(curKey + v); renderWeek(); }
  const el = v === 'wThema' ? $('#wThema') : document.querySelector(`.day[data-i="${v}"] textarea`);
  if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => el.focus({ preventScroll: true }), 350); }
});
$('#wStatus').addEventListener('click', e => {
  const c = e.target.closest('.chip'); if (!c) return;
  touch().status = +c.dataset.s; save(); renderWeek(); planReminder();
});
$('#prevW').onclick = () => { if (sess) stopDictation(); curKey = keyOf(addDays(monOfKey(curKey), -7)); renderWeek(); };
$('#nextW').onclick = () => { if (sess) stopDictation(); curKey = keyOf(addDays(monOfKey(curKey), 7)); renderWeek(); };
$('#themaAi').onclick = e => suggestThema(e.currentTarget);
$('#copyPrev').onclick = () => {
  const prev = db.weeks[keyOf(addDays(monOfKey(curKey), -7))];
  if (!prev) return toast('Vorwoche ist noch leer.');
  const w = touch(), mon = monOfKey(curKey);
  w.days.forEach((d, i) => { if (!holidayOf(addDays(mon, i)) && !d.text.trim()) { d.ort = prev.days[i].ort; d.h = prev.days[i].h; } });
  save(); renderWeek(); toast('Lernorte und Zeiten übernommen.');
};
$('[data-mic="wBem"]').onclick = e => dictate($('#wBem'), e.currentTarget);

/* Wischen zwischen Wochen */
let sx = null, sy = 0;
$('#v-week').addEventListener('touchstart', e => { if (e.target.closest('textarea,input,select')) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
$('#v-week').addEventListener('touchend', e => {
  if (sx === null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
  if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2) (dx < 0 ? $('#nextW') : $('#prevW')).click();
});

/* ---------- Spracheingabe ---------- */
/* Nachbearbeitung: Sprachbefehle + IT-Fachbegriffe richtig schreiben */
const SPEECH_FIX = [
  [/\s*\b(?:neue zeile|neuer punkt|nächster punkt|neuer stichpunkt|nächster stichpunkt|absatz)\b[.,]?\s*/gi, '\n'],
  [/\s*\bkomma\b/gi, ','],
  [/\bi\s?p\s?v\s?(?:4|vier)\b/gi, 'IPv4'], [/\bi\s?p\s?v\s?(?:6|sechs)\b/gi, 'IPv6'],
  [/\bi\s?p[\s-]?adress/gi, 'IP-Adress'], [/\bmac[\s-]?adress/gi, 'MAC-Adress'],
  [/\bhyper[\s-]?(?:v|fau|vau)\b/gi, 'Hyper-V'], [/\bpower\s?shell\b/gi, 'PowerShell'],
  [/\btcp\s?(?:\/|slash|schrägstrich)?\s?ip\b/gi, 'TCP/IP'], [/\bosi[\s-]?modell\b/gi, 'OSI-Modell'],
  [/\b(?:raid|reid|rate|rait)\s?(0|1|5|6|10|null|eins|fünf|sechs|zehn)\b/gi, (m, n) => 'RAID ' + ({ null: 0, eins: 1, fünf: 5, sechs: 6, zehn: 10 }[n.toLowerCase()] ?? n)],
  [/\bv\s?lan\b/gi, 'VLAN'], [/\bw\s?lan\b/gi, 'WLAN'], [/\bprox\s?mocks?\b|\bprox\s?mox\b/gi, 'Proxmox'],
  [/\bactive directory\b/gi, 'Active Directory'], [/\bwindows server\b/gi, 'Windows Server'],
  [/\bvisual studio code\b/gi, 'Visual Studio Code'], [/\bsystem\s?ctl\b|\bsystem control\b/gi, 'systemctl'],
  [/\bu\s?f\s?w\b/gi, 'ufw'], [/\bapt get\b/gi, 'apt-get'], [/\bscrum\b/gi, 'Scrum'], [/\bkanban\b/gi, 'Kanban'],
  [/\bitil\b|\bi teil\b/gi, 'ITIL'], [/\bdsgvo\b/gi, 'DSGVO'], [/\barduino\b/gi, 'Arduino'], [/\btinker\s?cad\b/gi, 'Tinkercad'],
  [/\bubuntu\b/gi, 'Ubuntu'], [/\blinux\b/gi, 'Linux'], [/\bpython\b/gi, 'Python'], [/\bteams\b/gi, 'Teams'],
  [/\b(switch|switches|router|server|client|clients|firewall|subnetting|subnetz|subnetze|netzwerk|netzwerke|domäne|domänencontroller|ticket|tickets|drucker|backup|backups|port|ports|kabel|patchfeld|benutzer|benutzerkonten|freigabe|dienst|dienste|übung|übungen|präsentation|gruppenarbeit|projekt|schaltung|sensor|code|programm|diagramm|terminal)\b/g, m => m[0].toUpperCase() + m.slice(1)],
  [/\b(ssh|dns|dhcp|lan|wan|nat|arp|vpn|sql|api|usb|cpu|ram|ssd|hdd|nas|san|led|uml|gpo|it|pc)\b/gi, m => m.toUpperCase()],
];
function postSpeech(t) {
  t = ' ' + t + ' ';
  // einzeln buchstabierte Abkürzungen zusammenziehen: "d h c p" -> "DHCP"
  t = t.replace(/(?<=\s)((?:[a-zA-Z]\s){1,}[a-zA-Z])(?=[\s.,])/g, m => m.replace(/\s/g, '').toUpperCase());
  for (const [re, rep] of SPEECH_FIX) t = t.replace(re, rep);
  return t.split('\n').map(l => l.trim().replace(/\s+([,.])/g, '$1')).filter(Boolean)
    .map(l => l[0].toUpperCase() + l.slice(1)).join('\n');
}
/* Live-Anzeige unter dem Textfeld */
function liveBox(ta) {
  let el = ta.parentElement.querySelector('.live');
  if (!el) { el = document.createElement('div'); el.className = 'live'; ta.insertAdjacentElement('afterend', el); }
  el.innerHTML = '<span class="pulse"></span><span class="lt">Ich höre zu … sprich einfach weiter. „Neue Zeile“ = neuer Stichpunkt.</span>';
  return el;
}
const setLive = (s, txt) => { const e = s.live && s.live.querySelector('.lt'); if (e) { e.textContent = txt; e.classList.add('heard'); } };
let sess = null;                       // laufende Diktat-Sitzung
const within = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise(r => setTimeout(r, ms))]);
function beginUI(ta, btn) {
  const tgt = ta.id === 'wBem' ? 'bem' : +ta.closest('.day').dataset.i;
  sess = { ta, btn, tgt, key: curKey, cur: '', last: Date.now(), label: btn.innerHTML, live: liveBox(ta), wait: false };
  btn.classList.add('rec'); btn.innerHTML = '■ Stopp';
  return sess;
}
function endUI(s) {
  if (s.live) s.live.remove();
  s.btn.classList.remove('rec'); s.btn.innerHTML = s.label;
  if (sess === s) sess = null;
  if (db.settings.autoAi && s.tgt !== 'bem' && s.key === curKey && week().days[s.tgt].text.trim()) {   // optional: direkt formulieren
    const b = document.querySelector(`.day[data-i="${s.tgt}"] [data-act="ai"]`); if (b) formulate(s.tgt, b);
  }
}
/* Erkanntes in die Daten schreiben – auch wenn die Ansicht inzwischen neu gezeichnet wurde */
function commit(s) {
  const raw = s.cur; s.cur = '';
  const txt = raw.trim() && postSpeech(raw); if (!txt) return;
  const w = db.weeks[s.key] || (db.weeks[s.key] = week(s.key));
  const old = s.tgt === 'bem' ? w.bem : w.days[s.tgt].text;
  const val = old.trim() ? old.replace(/\s*$/, '') + '\n' + txt : txt;
  if (s.tgt === 'bem') w.bem = val; else w.days[s.tgt].text = val;
  save();
  if (s.key === curKey) {
    const el = s.tgt === 'bem' ? $('#wBem') : document.querySelector(`.day[data-i="${s.tgt}"] textarea`);
    if (el) { el.value = val; s.ta = el; }
  }
}

/* Android: fortlaufendes Diktat ohne Google-Dialog, startet nach jeder Sprechpause neu */
const SR = P.SpeechRecognition; let srHooked = false;
const IDLE_STOP = 12000;               // nach 12 s ohne neue Worte automatisch beenden
async function srListen(s) {
  s.wait = true;
  try { await SR.start({ language: 'de-DE', maxResults: 1, partialResults: true, popup: false }); } catch (e) {}
  setTimeout(() => { s.wait = false; }, 500);
}
async function srWatch(s) {
  if (sess !== s || s.wait || s.stopping) return;
  let on = true; try { on = (await SR.isListening()).listening; } catch (e) {}
  if (on || sess !== s) return;
  s.wait = true;
  setTimeout(() => {                    // Endergebnis abwarten, dann übernehmen
    if (sess !== s || s.stopping) return;
    commit(s);
    if (Date.now() - s.last > IDLE_STOP) return stopDictation();
    setLive(s, 'Weiter … (Stopp tippen zum Beenden)'); srListen(s);
  }, 600);
}
async function stopDictation() {
  const s = sess; if (!s || s.stopping) return; s.stopping = true;
  clearInterval(s.timer);
  s.btn.classList.remove('rec'); s.btn.innerHTML = '…';
  const t = s.live && s.live.querySelector('.lt'); if (t) t.textContent = 'Wird übernommen …';
  if (s.kind === 'android') { SR.stop().catch(() => {}); await new Promise(r => setTimeout(r, 700)); }   // stop() meldet sich nie zurück
  if (s.kind === 'web') { s.rec.onend = null; try { s.rec.stop(); } catch (e) {} await new Promise(r => setTimeout(r, 300)); }
  if (s.kind === 'claude') await within(dict.stop(), 1500);
  commit(s);
  endUI(s);
}
let dict = null;                       // Artefakt: claude.use('dictation')
function initDictation(d) {
  dict = d;
  d.onPartial(({ text }) => { if (sess && sess.kind === 'claude') { sess.cur = text; setLive(sess, text); } });
  d.onFinal(({ text }) => { if (sess && sess.kind === 'claude') { sess.cur = text; commit(sess); setLive(sess, 'Weiter … (Stopp tippen zum Beenden)'); } });
  d.onState(({ state }) => { if (state === 'idle' && sess && sess.kind === 'claude' && !sess.stopping) { commit(sess); endUI(sess); } });
}
async function dictate(ta, btn) {
  if (sess) {
    const s = sess, same = s.btn === btn || s.ta === ta;
    if (s.stopping) { commit(s); endUI(s); if (same) return; }      // hängt? sofort aufräumen
    else { await stopDictation(); if (same) return; }
  }
  if (dict) {                           // Artefakt
    const s = beginUI(ta, btn); s.kind = 'claude';
    dict.start().catch(e => { endUI(s); toast(e && e.code === 'not_granted' ? 'Mikrofon nicht freigegeben.' : 'Spracheingabe nicht möglich.'); });
    return;
  }
  if (native && SR) {                   // Android-App
    try {
      if (!(await SR.available()).available) return toast('Spracherkennung nicht verfügbar – nutze das Mikrofon der Tastatur.');
      if ((await SR.requestPermissions()).speechRecognition !== 'granted') return toast('Mikrofon-Berechtigung fehlt.');
    } catch (e) { return toast('Spracheingabe nicht möglich.'); }
    if (!srHooked) {
      srHooked = true;
      SR.addListener('partialResults', d => {
        const s = sess; if (!s || s.kind !== 'android') return;   // auch während des Stopps: Endergebnis übernehmen
        const m = (d.matches || [])[0] || '';
        if (m && m !== s.cur) { s.cur = m; s.last = Date.now(); setLive(s, m); }
      });
    }
    const s = beginUI(ta, btn); s.kind = 'android';
    await srListen(s);
    s.timer = setInterval(() => srWatch(s), 700);
    return;
  }
  const W = window.SpeechRecognition || window.webkitSpeechRecognition;   // Browser
  if (!W) return toast('Tipp: Nutze das Mikrofon auf deiner Tastatur.');
  const s = beginUI(ta, btn); s.kind = 'web';
  const rec = s.rec = new W(); rec.lang = 'de-DE'; rec.continuous = true; rec.interimResults = true;
  rec.onresult = ev => {
    let interim = '';
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const r = ev.results[i];
      if (r.isFinal) { s.cur = r[0].transcript; commit(s); } else interim += r[0].transcript;
    }
    s.cur = interim; s.last = Date.now(); if (interim) setLive(s, interim);
  };
  rec.onerror = () => {};
  rec.onend = () => { if (sess === s && Date.now() - s.last < IDLE_STOP) { try { rec.start(); } catch (e) { stopDictation(); } } else if (sess === s) stopDictation(); };
  rec.start();
}

/* ---------- Formulieren ---------- */
function guessVM(text) { const t = text.toLowerCase(); return VM.filter((_, j) => VM_KEYS[j].test(t)); }
function guessLF(text) {
  const t = text.toLowerCase();
  return Object.keys(LF_KEYS).filter(k => LF_KEYS[k].test(t));
}
function offlineFormat(text) {
  const parts = text
    .replace(/^[\s\-•*]+/gm, '')
    .split(/\n|(?<=[.!?])\s+|,?\s+(?:und dann noch|und dann|danach|anschließend|außerdem|dann noch|und noch)\s+/i)
    .map(s => s.trim().replace(/[.!?]+$/, '').replace(/^(ich habe|ich hab|hab ich|habe ich|heute habe ich|heute hab ich|heute)\s+/i, ''))
    .filter(s => s.length > 2);
  return parts.map(s => '- ' + s[0].toUpperCase() + s.slice(1)).join('\n');
}
/* Allgemeine KI-Anfrage: im Artefakt Claude, in der App Gemini (falls Key) – sonst null */
async function askAI(prompt) {
  if (typeof ai !== 'undefined' && ai) return ai.json(prompt, { modelTier: 'quick' });
  if (!db.settings.key) return null;
  const model = (db.settings.model || 'gemini-flash-latest').trim();
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': db.settings.key.trim() },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.3, responseMimeType: 'application/json' } }),
  });
  if (!res.ok) throw new Error('KI ' + res.status);
  const j = await res.json();
  return JSON.parse((j.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '{}').replace(/^```(json)?|```$/g, '').trim());
}
function offlineThema(w) {
  const cnt = {};
  w.days.forEach(d => d.lf.forEach(l => cnt[l] = (cnt[l] || 0) + (d.h || 1)));
  const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 2);
  if (!top.length) return '';
  return `${top[0].replace('LF', 'Lernfeld ')} – ${LF.find(([x]) => x === top[0])[1]}` + (top[1] ? `, ${top[1].replace('LF', 'Lernfeld ')}` : '');
}
async function suggestThema(btn) {
  const w = touch(), notes = w.days.map((d, i) => `${TAGE_LANG[i]}: ${d.text.replace(/\n/g, '; ')} [${d.lf.join(', ')}]`).filter(l => !/: \s*\[\]$/.test(l)).join('\n');
  if (!w.days.some(d => d.text.trim())) return toast('Erst ein paar Tage eintragen.');
  const label = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  let t = '';
  try {
    const o = await askAI(`Formuliere aus den Tageseinträgen eines Lerntagebuchs (Umschulung ${db.settings.beruf || 'Fachinformatiker für Systemintegration'}) ein kurzes Wochenthema wie in einem Lehrplan, höchstens 90 Zeichen, sachlich, ohne Anführungszeichen. Nenne das Lernfeld, wenn eindeutig (z. B. "Lernfeld 6 – IT-Service-Management mit ITIL"). Antworte nur als JSON {"thema":"..."}.\n\n${notes}`);
    t = (o && o.thema || '').trim();
  } catch (e) {}
  if (!t) t = offlineThema(w);
  btn.disabled = false; btn.innerHTML = label;
  if (!t) return toast('Ordne den Tagen Lernfelder zu – dann kann ich ein Thema vorschlagen.');
  const old = w.thema; w.thema = t; save(); renderWeek();
  toastUndo('Wochenthema vorgeschlagen.', () => { w.thema = old; save(); renderWeek(); });
}
async function gemini(text, ort) {
  const s = db.settings, model = (s.model || 'gemini-flash-latest').trim();
  const prompt = `Du hilfst beim Führen des wöchentlichen Lerntagebuchs (Ausbildungsnachweis) einer Umschulung zum ${s.beruf || 'Fachinformatiker für Systemintegration'}.
Lernort an diesem Tag: ${ORT_LABEL[ort] || ort}.
Formuliere die folgenden (evtl. gesprochenen, unsauberen) Notizen für das Feld "Unterrichtsthemen / betriebliche Qualifizierungsinhalte" in 1 bis 3 kurze, sachliche Zeilen im Nominalstil (je höchstens ca. 90 Zeichen, z. B. "Einrichtung eines neuen Clients in der Domäne"). Fachbegriffe korrekt schreiben. Nichts erfinden, keine Wertungen, keine Kundennamen.
Ordne passende Lernfelder zu (Rahmenlehrplan FISI 2020): ${LF.map(([k, t]) => k + ' ' + t).join('; ')}.
Wähle die Vermittlungsform nur, wenn sie aus den Notizen hervorgeht, aus: ${VM.join(', ')}.
Antworte nur als JSON: {"zeilen":["..."],"lernfelder":["LF3"],"vermittelt":["Gruppenarbeit"]}

Notizen:
${text}`;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': s.key.trim() },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.3, responseMimeType: 'application/json' } }),
  });
  if (!res.ok) throw new Error('Gemini ' + res.status);
  const j = await res.json();
  const raw = j.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
  const o = JSON.parse(raw.replace(/^```(json)?|```$/g, '').trim());
  return {
    text: (o.zeilen || o.stichpunkte || []).map(x => '- ' + String(x).replace(/^[-•\s]+/, '')).join('\n'),
    lf: (o.lernfelder || []).filter(k => LF.some(([x]) => x === k)),
    vm: (o.vermittelt || []).filter(v => VM.includes(v)),
  };
}
async function formulate(i, btn) {
  const w = touch(), d = w.days[i];
  if (!d.text.trim()) return toast('Erst etwas eintragen oder einsprechen.');
  const old = d.text, label = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span> …';
  let out;
  try {
    if (db.settings.key) out = await gemini(d.text, d.ort);
  } catch (e) { toast('KI nicht erreichbar – offline formatiert.'); }
  if (!out || !out.text) out = { text: offlineFormat(d.text), lf: guessLF(d.text), vm: guessVM(d.text) };
  const oldLf = d.lf, oldVm = d.vm;
  d.text = out.text;
  d.lf = [...new Set([...d.lf, ...out.lf])].sort((a, b) => +a.slice(2) - +b.slice(2));
  d.vm = VM.filter(v => d.vm.includes(v) || (out.vm || []).includes(v));
  save(); renderWeek();
  btn.disabled = false; btn.innerHTML = label;
  toastUndo('Formuliert.', () => { d.text = old; d.lf = oldLf; d.vm = oldVm; save(); renderWeek(); });
}

/* ---------- Übersicht ---------- */
function renderOver() {
  const keys = Object.keys(db.weeks).filter(k => !isEmpty(db.weeks[k])).sort().reverse();
  let ue = 0, hb = 0; const lfH = {};
  keys.forEach(k => {
    const w = db.weeks[k]; ue += sumUnit(w, 'UE'); hb += sumUnit(w, 'h');
    w.days.forEach(d => {
      if (!d.lf.length || !d.h || isAbsent(d.ort)) return;
      const hrs = unitOf(d.ort) === 'UE' ? d.h * 0.75 : d.h;            // UE in Zeitstunden umrechnen
      d.lf.forEach(l => lfH[l] = (lfH[l] || 0) + hrs / d.lf.length);
    });
  });
  $('#stW').textContent = keys.length; $('#stU').textContent = fmtH(Math.round(ue)); $('#stH').textContent = fmtH(Math.round(hb));
  const max = Math.max(1, ...Object.values(lfH));
  $('#lfStats').innerHTML = LF.map(([k, t]) => `<div class="lfrow" title="${esc(t)}"><span class="n">${k}</span><div class="bar"><i style="width:${(lfH[k] || 0) / max * 100}%"></i></div><span class="v">${fmtH(Math.round(lfH[k] || 0))} h</span></div>`).join('');
  // fehlende Wochen seit Beginn der Umschulung bis zur aktuellen Woche
  const all = new Set(keys);
  if (db.settings.start) {
    const nowKey = keyOf(monday(new Date()));
    for (let m = monday(new Date(db.settings.start + 'T12:00:00')); keyOf(m) <= nowKey && all.size < 400; m = addDays(m, 7)) all.add(keyOf(m));
  }
  const list = [...all].sort().reverse();
  const missing = list.filter(k => !keys.includes(k)).length;
  $('#stMiss').textContent = missing ? `${missing} ${missing === 1 ? 'Woche fehlt' : 'Wochen fehlen'} seit Beginn` : (db.settings.start ? 'Keine Woche fehlt ✓' : 'Beginn in den Einstellungen eintragen, um Lücken zu sehen');
  $('#wlist').innerHTML = list.length ? list.map(k => {
    const w = db.weeks[k], mon = monOfKey(k), { w: kw } = isoWeek(mon), nr = (w && w.nr) || autoNr(k) || '–';
    if (!w || isEmpty(w)) return `<div class="w miss" data-k="${k}"><span class="dot miss"></span>
      <div class="t">Woche ${esc(nr)} · KW ${kw}<small>${fmtShort(mon)}–${fmt(addDays(mon, 4))} · noch leer</small></div>
      <button class="dx add" data-open="${k}">eintragen</button></div>`;
    const n = checkWeek(w).length;
    return `<div class="w" data-k="${k}"><span class="dot s${w.status}"></span>
      <div class="t">Woche ${esc(nr)} · KW ${kw}<small>${fmtShort(mon)}–${fmt(addDays(mon, 4))}${w.thema ? ' · ' + esc(w.thema) : ''}</small></div>
      <span class="h">${weekLabel(w)} · ${n ? n + ' offen' : STATUS[w.status]}</span><button class="dx" data-dx="${k}" aria-label="Woche als Word-Datei">.docx</button></div>`;
  }).join('') : '<p class="hint">Noch keine Wochen eingetragen.</p>';
}
$('#wlist').addEventListener('click', e => {
  const x = e.target.closest('[data-dx]'); if (x) { e.stopPropagation(); exportWeeks([x.dataset.dx], x); return; }
  const r = e.target.closest('.w'); if (r) { curKey = r.dataset.k; show('week'); }
});

/* ---------- Word-Export ---------- */
/* Word-Export: füllt die Original-Vorlage „Lerntagebuch“ (Stand 11/2025) – bleibt in Word editierbar */
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const W14 = 'http://schemas.microsoft.com/office/word/2010/wordml';
const TEMPLATE = 'vorlage/Lerntagebuch_UMS_2025-11.docx';
let templateBuf = null;
async function loadTemplate() {
  if (templateBuf) return templateBuf;
  const r = await fetch(TEMPLATE);
  if (!r.ok) throw new Error('Vorlage nicht gefunden');
  return (templateBuf = await r.arrayBuffer());
}
const kids = (el, name) => [...el.childNodes].filter(n => n.nodeType === 1 && n.namespaceURI === W && n.localName === name);
const rowsOf = tbl => kids(tbl, 'tr');
const cellsOf = tr => kids(tr, 'tc');
function wEl(doc, name, attrs = {}) {
  const e = doc.createElementNS(W, 'w:' + name);
  Object.entries(attrs).forEach(([k, v]) => e.setAttributeNS(W, 'w:' + k, v));
  return e;
}
function makeRun(doc, text, { b = false, sz = 20 } = {}) {
  const r = wEl(doc, 'r'), pr = wEl(doc, 'rPr');
  pr.appendChild(wEl(doc, 'rFonts', { cstheme: 'minorHAnsi' }));
  if (b) { pr.appendChild(wEl(doc, 'b')); pr.appendChild(wEl(doc, 'bCs')); }
  pr.appendChild(wEl(doc, 'sz', { val: String(sz) })); pr.appendChild(wEl(doc, 'szCs', { val: String(sz) }));
  r.appendChild(pr);
  const t = wEl(doc, 't'); t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve'); t.textContent = text;
  r.appendChild(t);
  return r;
}
/* Text in einen Absatz schreiben (vorhandene Läufe ersetzen, Absatzformat behalten) */
function fillPara(p, text, opt) {
  kids(p, 'r').forEach(r => p.removeChild(r));
  if (text) p.appendChild(makeRun(p.ownerDocument, text, opt));
}
/* Zellinhalt setzen; weitere Zeilen werden als zusätzliche Absätze angehängt (Zelle wächst in Word mit) */
function fillCell(tc, lines, opt) {
  lines = [].concat(lines).filter(l => l !== undefined && l !== null);
  const ps = kids(tc, 'p'), first = ps[0];
  lines.forEach((l, n) => {
    let p = ps[n];
    if (!p) { p = first.cloneNode(true); tc.appendChild(p); }
    fillPara(p, l, opt);
  });
}
/* Kontrollkästchen (w14:checkbox) setzen */
function setCheck(sdt, on) {
  const c = sdt.getElementsByTagNameNS(W14, 'checked')[0];
  if (c) c.setAttributeNS(W14, 'w14:val', on ? '1' : '0');
  const t = sdt.getElementsByTagNameNS(W, 'sdtContent')[0]?.getElementsByTagNameNS(W, 't')[0];
  if (t) t.textContent = on ? '☒' : '☐';
}
const checksIn = el => [...el.getElementsByTagNameNS(W, 'sdt')].filter(s => s.getElementsByTagNameNS(W14, 'checkbox').length);
/* Themenzeilen: eine Zeile je Stichpunkt; Überlänge verteilt Word selbst */
const themeLines = d => {
  const off = isAbsent(d.ort), hol = d._hol;
  let lines = d.text.split('\n').map(l => l.trim().replace(/^[-•*]\s*/, '– ')).filter(Boolean);
  if (off && !lines.length) lines.unshift(d.ort === 'Feiertag' ? `Feiertag${hol ? ' – ' + hol : ''}` : d.ort);
  return lines;
};
function fillDay(tbl, d) {
  const rows = rowsOf(tbl);
  const boxes = checksIn(tbl);                       // 0–2: Lernort, 3–7: vermittelt durch
  LERNORT.forEach((o, j) => boxes[j] && setCheck(boxes[j], d.ort === o));
  VM.forEach((v, j) => boxes[3 + j] && setCheck(boxes[3 + j], d.vm.includes(v)));
  // Themen: Zeilen 2–4, Rest in Zeile 4 anhängen
  const t = themeLines(d);
  [2, 3].forEach((r, n) => fillCell(cellsOf(rows[r])[1], [t[n] || '']));
  fillCell(cellsOf(rows[4])[1], t.length > 3 ? t.slice(2) : [t[2] || '']);
  // Lernfelder: Zeilen 6–7
  const lf = d.lf.map(k => `${k} – ${LF.find(([x]) => x === k)[1]}`);
  fillCell(cellsOf(rows[6])[1], [lf[0] || '']);
  fillCell(cellsOf(rows[7])[1], lf.length > 2 ? lf.slice(1) : [lf[1] || '']);
  // UE/h (verbundene Zelle ab Zeile 1)
  const ue = cellsOf(rows[1])[2];
  if (!isAbsent(d.ort) && d.h) {
    fillCell(ue, [fmtH(d.h), unitOf(d.ort)], { b: true, sz: 24 });
    const ps = kids(ue, 'p');
    ps.forEach(p => {                                  // zentrieren
      let pPr = kids(p, 'pPr')[0]; if (!pPr) { pPr = wEl(p.ownerDocument, 'pPr'); p.insertBefore(pPr, p.firstChild); }
      kids(pPr, 'jc').forEach(j => pPr.removeChild(j)); pPr.appendChild(wEl(p.ownerDocument, 'jc', { val: 'center' }));
    });
    if (ps[1]) fillPara(ps[1], unitOf(d.ort), { sz: 18 });
  }
}
async function makeDocx(key) {
  if (!window.JSZip) throw new Error('JSZip fehlt');
  const zip = await JSZip.loadAsync(await loadTemplate());
  const w = week(key), mon = monOfKey(key), P = new DOMParser(), S = new XMLSerializer();
  // Kopfzeile: Name + Wochen-Nr.
  for (const f of Object.keys(zip.files).filter(f => /^word\/header\d*\.xml$/.test(f))) {
    const hx = P.parseFromString(await zip.file(f).async('string'), 'application/xml');
    const tbl = hx.getElementsByTagNameNS(W, 'tbl')[0]; if (!tbl) continue;
    const rows = rowsOf(tbl);
    if (rows[0] && cellsOf(rows[0])[2]) fillCell(cellsOf(rows[0])[2], [String(w.nr || autoNr(key) || '')], { b: true, sz: 28 });
    if (rows[1] && cellsOf(rows[1])[1]) fillCell(cellsOf(rows[1])[1], [db.settings.name || ''], { sz: 24 });
    zip.file(f, S.serializeToString(hx));
  }
  const dx = P.parseFromString(await zip.file('word/document.xml').async('string'), 'application/xml');
  const body = dx.getElementsByTagNameNS(W, 'body')[0], tbls = kids(body, 'tbl');
  // Woche
  const r0 = cellsOf(rowsOf(tbls[0])[0]), r1 = cellsOf(rowsOf(tbls[0])[1]);
  fillCell(r0[2], [fmt(mon)], { sz: 22 }); fillCell(r0[4], [fmt(addDays(mon, 4))], { sz: 22 }); fillCell(r1[1], [w.thema || ''], { sz: 22 });
  // Tage
  w.days.forEach((d, i) => fillDay(tbls[1 + i], { ...d, _hol: holidayOf(addDays(mon, i)) }));
  // Bemerkungen Teilnehmer/in (Absätze 2–3 der Zelle)
  if (w.bem.trim()) {
    const tc = cellsOf(rowsOf(tbls[6])[1])[0], ps = kids(tc, 'p'), lines = w.bem.trim().split('\n');
    lines.forEach((l, n) => { let p = ps[1 + n]; if (!p) { p = ps[ps.length - 1].cloneNode(true); tc.appendChild(p); } fillPara(p, l); });
  }
  zip.file('word/document.xml', S.serializeToString(dx));
  return zip.generateAsync({ type: 'base64', mimeType: DOCX_MIME, compression: 'DEFLATE' });
}
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const docxName = key => { const { y, w } = isoWeek(monOfKey(key)), nr = week(key).nr || autoNr(key); return `Lerntagebuch_${nr ? 'Woche' + pad(nr) + '_' : ''}${y}_KW${pad(w)}.docx`; };

/* Dateien speichern/teilen: [{ name, data (base64), mime }] */
async function deliver(files) {
  if (native && P.Filesystem && P.Share) {
    try {
      const uris = [];
      for (const f of files) uris.push((await P.Filesystem.writeFile({ path: f.name, data: f.data, directory: 'CACHE' })).uri);
      await P.Share.share({ title: files.length === 1 ? files[0].name : 'Lerntagebuch', files: uris, dialogTitle: 'Speichern oder teilen' });
    } catch (e) { if (!/cancel/i.test(e.message || '')) toast('Teilen fehlgeschlagen: ' + (e.message || e)); }
    return;
  }
  for (const f of files) {
    const a = document.createElement('a'); a.href = `data:${f.mime};base64,${f.data}`; a.download = f.name; a.click();
    await new Promise(r => setTimeout(r, 300));
  }
}
const b64 = str => btoa(unescape(encodeURIComponent(str)));
async function exportWeeks(keys, btn) {
  const label = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span> erstelle …';
  try {
    const files = [];
    for (const k of keys) files.push({ name: docxName(k), data: await makeDocx(k), mime: DOCX_MIME });
    await deliver(files);
  } catch (e) { toast('Export fehlgeschlagen: ' + (e.message || e)); }
  btn.disabled = false; btn.innerHTML = label;
}
$('#pdfWeek').onclick = e => { saveNow(); exportWeeks([curKey], e.currentTarget); };
$('#docxTop').onclick = e => { saveNow(); exportWeeks([curKey], e.currentTarget); };
$('#pdfAll').onclick = e => {
  const keys = Object.keys(db.weeks).filter(k => !isEmpty(db.weeks[k])).sort();
  if (!keys.length) return toast('Noch keine Wochen eingetragen.');
  exportWeeks(keys, e.currentTarget);
};

/* ---------- Einstellungen ---------- */
const SET = { sName: 'name', sBeruf: 'beruf', sStart: 'start', sUE: 'ueMoDo', sUEFr: 'ueFr', sStd: 'std', sLand: 'land', sKey: 'key', sModel: 'model' };
function renderSet() { Object.entries(SET).forEach(([id, k]) => $('#' + id).value = db.settings[k] ?? ''); $('#sAuto').checked = !!db.settings.autoAi; if ($('#sRem')) { $('#sRem').checked = !!db.settings.remind; $('#sRemAt').value = db.settings.remindAt || '13:45'; $('#remCard').style.display = native ? '' : 'none'; } }
Object.entries(SET).forEach(([id, k]) => $('#' + id).addEventListener('input', e => {
  db.settings[k] = (['std', 'ueMoDo', 'ueFr'].includes(k)) ? parseFloat(e.target.value) || 0 : e.target.value;
  if (k === 'land') Object.keys(holCache).forEach(x => delete holCache[x]);
  save();
}));
$('#sAuto').addEventListener('change', e => { db.settings.autoAi = e.target.checked; save(); });
if ($('#sRem')) {
  $('#sRem').addEventListener('change', async e => {
    db.settings.remind = e.target.checked; save();
    if (e.target.checked && LN) { try { const p = await LN.requestPermissions(); if (p.display !== 'granted') { toast('Benachrichtigungen sind nicht erlaubt.'); } } catch (er) {} }
    planReminder(); if (e.target.checked) toast('Erinnerung freitags um ' + (db.settings.remindAt || '13:45') + ' Uhr aktiv (Unterrichtsende).');
  });
  $('#sRemAt').addEventListener('change', e => { db.settings.remindAt = e.target.value || '13:45'; save(); planReminder(); });
}
$('#lfHelp').innerHTML = LF.map(([k, t]) => `<div><b>${k}</b>${esc(t)}</div>`).join('');
$('#bkExp').onclick = () => {
  saveNow();
  const copy = JSON.parse(JSON.stringify(db)); copy.settings.key = '';
  deliver([{ name: `Lerntagebuch_Backup_${ymd(new Date())}.json`, data: b64(JSON.stringify(copy, null, 1)), mime: 'application/json' }]);
};
$('#bkImp').onclick = () => $('#bkFile').click();
$('#bkFile').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!d.weeks || !d.settings) throw 0;
    const key = db.settings.key;
    Object.assign(db.weeks, d.weeks); db.settings = { ...db.settings, ...d.settings, key: key || d.settings.key || '' };
    saveNow(); renderSet(); toast(`${Object.keys(d.weeks).length} Wochen importiert.`);
  } catch { toast('Datei ist kein gültiges Backup.'); }
  e.target.value = '';
};

/* ---------- Erinnerung (Android) ---------- */
const LN = P.LocalNotifications, REM_ID = 4901;
async function planReminder() {
  if (!native || !LN) return;
  try {
    await LN.cancel({ notifications: [{ id: REM_ID }] });
    if (!db.settings.remind) return;
    const [hh, mm] = (db.settings.remindAt || '13:45').split(':').map(Number);
    // nächster Freitag, dessen Woche noch nicht fertig ist
    for (let n = 0; n < 8; n++) {
      const mon = addDays(monday(new Date()), 7 * n), fri = addDays(mon, 4); fri.setHours(hh, mm, 0, 0);
      const w = db.weeks[keyOf(mon)];
      if (fri <= new Date() || (w && w.status > 0)) continue;
      const { w: kw } = isoWeek(mon);
      await LN.schedule({ notifications: [{ id: REM_ID, title: 'Lerntagebuch', body: `KW ${kw} ist noch offen – kurz eintragen und als Word-Datei speichern.`, schedule: { at: fri, allowWhileIdle: true }, isExactNotification: false }] });
      return;
    }
  } catch (e) {}
}
/* ---------- Navigation & Toast ---------- */
function show(v) {
  $$('nav button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  $('#weeknav').style.display = v === 'week' ? '' : 'none';
  if (v === 'week') renderWeek(); if (v === 'over') renderOver(); if (v === 'set') renderSet();
  window.scrollTo(0, 0);
}
$$('nav button').forEach(b => b.onclick = () => show(b.dataset.v));
let tT;
function toast(msg, html) {
  const t = $('#toast'); t.innerHTML = html || esc(msg); t.classList.add('on');
  clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), 3200);
}
function toastUndo(msg, fn) {
  toast('', `${esc(msg)} <u style="color:var(--acc);margin-left:8px;pointer-events:auto;cursor:pointer" id="undo">Rückgängig</u>`);
  $('#toast').style.pointerEvents = 'auto';
  $('#undo').onclick = () => { fn(); $('#toast').classList.remove('on'); };
  setTimeout(() => $('#toast').style.pointerEvents = 'none', 3200);
}
if (P.App && P.App.addListener) P.App.addListener('backButton', () => { if (!$('#v-week').classList.contains('on')) show('week'); else P.App.exitApp(); });

/* Erststart: Einstellungen zeigen */
planReminder();
if (!db.settings.name) { show('set'); toast('Trag kurz deine Angaben ein – dann geht’s los.'); } else show('week');
