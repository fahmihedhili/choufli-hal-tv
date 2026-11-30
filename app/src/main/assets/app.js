// ===== Interface TV : séries → saisons → épisodes =====
const $ = s => document.querySelector(s);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
let CONFIG = { series: [] };
let screen = "home", curSerie = 0, curSeason = 0, focused = null;
const episodesCache = {};            // "serie:saison" -> [{n, id, t}]
let cbSeq = 0;

function thumb(id) { return "https://i.ytimg.com/vi/" + id + "/mqdefault.jpg"; }
function esc(t) { return String(t || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function playlistId(v) { const m = String(v || "").match(/[?&]list=([A-Za-z0-9_-]+)/); return m ? m[1] : String(v || "").trim(); }

// Appel asynchrone vers Android : Android.method(..., "nomDuCallback")
function native(method, args) {
  return new Promise(resolve => {
    const name = "__cb" + (++cbSeq);
    window[name] = txt => { delete window[name]; resolve(txt); };
    Android[method].apply(Android, args.concat([name]));
  });
}

// ---- Numéro d'épisode à partir du titre (arabe, chiffres, "Episode 12"...) ----
const UNITS = { "الأولى": 1, "الاولى": 1, "الأول": 1, "الحادية": 1, "الحادي": 1, "الواحدة": 1, "الثانية": 2, "الثاني": 2,
  "الثالثة": 3, "الثالث": 3, "الرابعة": 4, "الرابع": 4, "الخامسة": 5, "الخامس": 5, "السادسة": 6, "السادس": 6,
  "السابعة": 7, "السابع": 7, "الثامنة": 8, "الثامن": 8, "التاسعة": 9, "التاسع": 9, "العاشرة": 10, "العاشر": 10 };
const TENS = { "العشرون": 20, "العشرين": 20, "الثلاثون": 30, "الثلاثين": 30, "الأربعون": 40, "الاربعون": 40, "الأربعين": 40 };
function epNumber(t) {
  t = String(t || "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\s+/g, " ");
  let m = t.match(/(?:الحلقة|حلقة)\s*[:#.-]?\s*(\d{1,3})(?!\d)/) || t.match(/\b(?:episode|épisode|ep|e)\s*[:#.-]?\s*(\d{1,3})(?!\d)/i);
  if (m) return parseInt(m[1], 10);
  const h = t.lastIndexOf("الحلقة");
  const words = (h >= 0 ? t.slice(h) : t).split(" ");
  let tens = 0, unit = 0, teen = false;
  for (const w0 of words) {
    const w = w0.replace(/^و\s?/, "");
    if (TENS[w] != null) tens = TENS[w];
    else if (UNITS[w] != null && !unit) unit = UNITS[w];
    else if (w === "عشر" || w === "عشرة") teen = true;
  }
  if (tens) return tens + unit;
  if (unit) return teen ? 10 + unit : unit;
  m = t.match(/(?:^|\D)(\d{1,3})\s*$/);
  return m ? parseInt(m[1], 10) : null;
}
function organize(raw) {
  // raw : [{id, t}] dans l'ordre de la playlist
  const nums = raw.map(e => epNumber(e.t));
  const ok = nums.filter(n => n != null).length >= raw.length * 0.8;
  if (!ok) return raw.map((e, i) => ({ n: i + 1, id: e.id, t: e.t }));
  const byNum = new Map();
  raw.forEach((e, i) => { const n = nums[i]; if (n != null && !byNum.has(n)) byNum.set(n, { n, id: e.id, t: e.t }); });
  return [...byNum.values()].sort((a, b) => a.n - b.n);
}

// ---- Focus et navigation à la télécommande ----
function setFocus(el) {
  if (!el) return;
  if (focused) focused.classList.remove("focus");
  focused = el; el.classList.add("focus");
  el.scrollIntoView({ block: "nearest", inline: "nearest" });
}
function move(dir) {
  const cards = [...document.querySelectorAll(".card")];
  if (!focused || !document.body.contains(focused)) { setFocus(cards[0]); return; }
  const a = focused.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bestScore = Infinity;
  cards.forEach(c => {
    if (c === focused) return;
    const b = c.getBoundingClientRect(), dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay;
    let main, cross;
    if (dir === "left")  { if (dx >= -5) return; main = -dx; cross = Math.abs(dy); }
    if (dir === "right") { if (dx <= 5) return;  main = dx;  cross = Math.abs(dy); }
    if (dir === "up")    { if (dy >= -5) return; main = -dy; cross = Math.abs(dx); }
    if (dir === "down")  { if (dy <= 5) return;  main = dy;  cross = Math.abs(dx); }
    const score = main + cross * 3;
    if (score < bestScore) { bestScore = score; best = c; }
  });
  if (best) setFocus(best);
}
function card(cls, html, onclick) {
  const c = document.createElement("div"); c.className = "card " + cls; c.innerHTML = html; c.onclick = onclick; return c;
}

// ---- Écrans ----
function renderHome(focusIdx) {
  screen = "home"; $("#crumb").textContent = ""; $("#title").textContent = "مسلسلاتي";
  const list = CONFIG.series || [];
  if (list.length === 1 && focusIdx == null && !renderHome.shown) { renderHome.shown = true; return openSerie(0); }
  renderHome.shown = true;
  const v = $("#view"); v.innerHTML = "";
  if (!list.length) { v.innerHTML = '<div class="msg">لا توجد مسلسلات بعد</div>'; return; }
  const last = store.get("last", null);
  if (last && list[last.sr] && list[last.sr].seasons[last.s]) {
    const sr = list[last.sr], se = sr.seasons[last.s];
    const r = card("resume", '<span class="thumb" style="background-image:url(' + thumb(last.id) + ')"></span>' +
      '<div><div class="t1">متابعة المشاهدة</div><div class="t2">' + esc(sr.title) + '</div><div class="t1">' +
      esc(se.name) + ' – الحلقة ' + last.n + '</div></div>', () => openSeason(last.sr, last.s, last.n));
    v.appendChild(r);
  }
  const g = document.createElement("div"); g.className = "grid series";
  list.forEach((sr, i) => {
    const img = sr.image ? '<span class="thumb" style="background-image:url(' + esc(sr.image) + ')"></span>'
                         : '<span class="thumb ph">' + esc(sr.title) + '</span>';
    g.appendChild(card("serie", img + '<div class="label"><span class="name">' + esc(sr.title) + '</span></div>', () => openSerie(i)));
  });
  v.appendChild(g);
  setFocus(focusIdx != null ? g.children[focusIdx] : (v.querySelector(".resume") || g.children[0]));
}

function openSerie(i, focusS) {
  screen = "serie"; curSerie = i;
  const sr = CONFIG.series[i];
  $("#title").textContent = sr.title; $("#crumb").textContent = "";
  const v = $("#view"); v.innerHTML = ""; v.scrollTop = 0;
  const last = store.get("last", null);
  if (last && last.sr === i && focusS == null) {
    const se = sr.seasons[last.s];
    if (se) v.appendChild(card("resume", '<span class="thumb" style="background-image:url(' + thumb(last.id) + ')"></span>' +
      '<div><div class="t1">متابعة المشاهدة</div><div class="t2">' + esc(se.name) + ' – الحلقة ' + last.n + '</div></div>',
      () => openSeason(i, last.s, last.n)));
  }
  const g = document.createElement("div"); g.className = "grid seasons";
  sr.seasons.forEach((s, k) => {
    g.appendChild(card("season", '<div class="big">' + esc(s.name) + '</div>' + (s.year ? '<div class="yr">' + esc(s.year) + '</div>' : ''),
      () => openSeason(i, k)));
  });
  v.appendChild(g);
  setFocus(focusS != null ? g.children[focusS] : (v.querySelector(".resume") || g.children[0]));
}

async function getEpisodes(i, k) {
  const key = i + ":" + k;
  if (episodesCache[key]) return episodesCache[key];
  const pl = playlistId(CONFIG.series[i].seasons[k].playlist);
  let raw = [];
  try { raw = JSON.parse(await native("loadPlaylist", [pl])); } catch (e) { raw = []; }
  const eps = organize(raw);
  if (eps.length) episodesCache[key] = eps;
  return eps;
}

async function openSeason(i, k, focusN) {
  screen = "season"; curSerie = i; curSeason = k;
  const sr = CONFIG.series[i], se = sr.seasons[k];
  $("#title").textContent = sr.title; $("#crumb").textContent = se.name + (se.year ? " (" + se.year + ")" : "");
  const v = $("#view"); v.innerHTML = '<div class="msg">جاري التحميل<span class="spin"></span></div>'; v.scrollTop = 0;
  focused = null;
  const eps = await getEpisodes(i, k);
  if (screen !== "season" || curSerie !== i || curSeason !== k) return;
  if (!eps.length) { v.innerHTML = '<div class="msg">تعذّر تحميل الحلقات. تحقق من الاتصال بالإنترنت.</div>'; return; }
  const seen = store.get("seen", {});
  const last = store.get("last", null);
  if (focusN == null && last && last.sr === i && last.s === k) focusN = last.n;
  v.innerHTML = "";
  const g = document.createElement("div"); g.className = "grid eps";
  let toFocus = null;
  eps.forEach((e, idx) => {
    const c = card("", '<span class="thumb" style="background-image:url(' + thumb(e.id) + ')"></span>' +
      '<div class="label"><span class="name">الحلقة ' + e.n + '</span>' + (seen[e.id] ? '<span class="seen">✓</span>' : '') + '</div>',
      () => play(i, k, idx));
    g.appendChild(c);
    if (e.n === focusN) toFocus = c;
  });
  v.appendChild(g);
  setFocus(toFocus || g.children[0]);
}

function markSeen(i, k, idx) {
  const e = (episodesCache[i + ":" + k] || [])[idx]; if (!e) return;
  const seen = store.get("seen", {}); seen[e.id] = 1; store.set("seen", seen);
  store.set("last", { sr: i, s: k, n: e.n, id: e.id });
}

function play(i, k, idx) {
  const eps = episodesCache[i + ":" + k]; if (!eps) return;
  markSeen(i, k, idx);
  const sr = CONFIG.series[i], se = sr.seasons[k];
  const lbl = focused && focused.querySelector(".label");
  if (lbl && !lbl.querySelector(".seen")) lbl.insertAdjacentHTML("beforeend", '<span class="seen">✓</span>');
  const list = JSON.stringify(eps.map(e => ({ n: e.n, id: e.id })));
  if (window.Android) Android.play(i + ":" + k, sr.title + " – " + se.name, list, idx);
  else window.open("https://www.youtube.com/watch?v=" + eps[idx].id);
}

// Retour du lecteur : dernier épisode regardé
function watched(key, idx) {
  const [i, k] = key.split(":").map(Number);
  markSeen(i, k, idx);
  if (screen === "season" && curSerie === i && curSeason === k) openSeason(i, k, episodesCache[key][idx].n);
}

function goBack() {
  if (screen === "season") { openSerie(curSerie, curSeason); return true; }
  if (screen === "serie" && CONFIG.series.length > 1) { renderHome(curSerie); return true; }
  return false;
}

document.addEventListener("keydown", ev => {
  const k = ev.key, c = ev.keyCode;
  if (k === "ArrowLeft" || c === 37) move("left");
  else if (k === "ArrowRight" || c === 39) move("right");
  else if (k === "ArrowUp" || c === 38) move("up");
  else if (k === "ArrowDown" || c === 40) move("down");
  else if (k === "Enter" || c === 13) { if (focused) focused.click(); }
  else if (k === "Backspace" || k === "Escape") goBack();
  else return;
  ev.preventDefault();
});
document.addEventListener("click", ev => {
  const c = ev.target.closest && ev.target.closest(".card");
  if (c && c !== focused) setFocus(c);
}, true);

// ---- Démarrage ----
(async function start() {
  $("#view").innerHTML = '<div class="msg">جاري التحميل<span class="spin"></span></div>';
  try {
    const txt = window.Android ? await native("loadConfig", []) : await (await fetch("series.json")).text();
    CONFIG = JSON.parse(txt);
  } catch (e) { CONFIG = { series: [] }; }
  (CONFIG.series || []).forEach(s => { s.seasons = s.seasons || []; });
  renderHome();
})();
