/* প্রশ্নভান্ডার v2 – static MCQ site (GitHub Pages ready) */
const $app = document.getElementById('app');
const K_RES = 'pb_results_v1', K_WRONG = 'pb_wrong_v1', K_PREF = 'pb_pref_v1';
const LABELS = ['ক', 'খ', 'গ', 'ঘ'];
let INDEX = null, timerId = null;
const openCols = {};
/* শেয়ার-লিংক মোড: #/share/<সেট-id> লিংক খুললে শুধু ওই একটা পরীক্ষাই দেখা যায় (ট্যাব বন্ধ করা পর্যন্ত) */
const K_SHARE = 'pb_share_v1';
let SHARE = null;
try { SHARE = sessionStorage.getItem(K_SHARE) || null; } catch {}
const setShare = id => { SHARE = id || null; try { id ? sessionStorage.setItem(K_SHARE, id) : sessionStorage.removeItem(K_SHARE); } catch {} document.body.classList.toggle('share-mode', !!SHARE); };
const shareUrl = id => location.href.split('#')[0] + '#/share/' + id;

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const fmt = n => bn((Math.round(n * 100) / 100).toString());
const mmss = s => `${bn(String(Math.floor(s / 60)).padStart(2, '0'))}:${bn(String(s % 60).padStart(2, '0'))}`;
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const getResults = () => lsGet(K_RES, []);
const saveResult = r => lsSet(K_RES, [r, ...getResults()].slice(0, 300));
const bestOf = id => getResults().filter(r => r.setId === id && r.mode === 'exam').reduce((m, r) => Math.max(m, r.score), -Infinity);
const attemptsOf = id => getResults().filter(r => r.setId === id).length;

/* ভুল প্রশ্নের খাতা: { "setId#idx": {setId, idx, times, at} } */
const getWrong = () => lsGet(K_WRONG, {});
const wrongCount = () => Object.keys(getWrong()).length;
const wrongOfSet = id => Object.values(getWrong()).filter(w => w.setId === id);
const prefs = () => ({ viewMode: 'list', fs: 16, shuffle: false, ...lsGet(K_PREF, {}) });
const setPref = (k, v) => lsSet(K_PREF, { ...prefs(), [k]: v });

/* ---------- data loading (data/*.js → memory) ---------- */
const WARN = [];
const letterIdx = x => {
  const t = String(x).trim().toLowerCase().replace(/[()\s.]/g, '');
  const m = { 'ক': 0, 'খ': 1, 'গ': 2, 'ঘ': 3, 'ঙ': 4, a: 0, b: 1, c: 2, d: 3, e: 4, 1: 0, 2: 1, 3: 2, 4: 3, '১': 0, '২': 1, '৩': 2, '৪': 3 };
  return t in m ? m[t] : -1;
};
const loadScript = src => new Promise(res => {
  const el = document.createElement('script');
  el.src = src + '?t=' + Date.now();
  el.onload = () => res(true); el.onerror = () => res(false);
  document.head.appendChild(el);
});
function normQ(q, where) {
  let o = q.o || q.options;
  if (o && !Array.isArray(o)) o = ['a', 'b', 'c', 'd', 'e'].filter(k => k in o).map(k => o[k]);
  let a = q.a ?? q.ans;
  if (typeof a === 'string') a = letterIdx(a);
  if (!q.q || !o || o.length < 2 || !Number.isInteger(a) || a < 0 || a >= o.length) {
    WARN.push(`${where}: প্রশ্ন/অপশন/উত্তর ঠিক নেই`); return null;
  }
  return { q: String(q.q).trim(), o: o.map(x => String(x).trim()), a, e: String(q.e || q.explain || '').trim() };
}
/* সাধারণ লেখা (পেস্ট করা MCQ) → প্রশ্নের তালিকা */
function parseText(text, where) {
  const out = []; let cur = null, mode = 'q', seq = 0;
  const reQ = /^\s*([0-9০-৯]+)\s*[.)।:\-–]\s*(.*)$/;
  const reO = /^\s*\(?([কখগঘঙ]|[a-eA-E])\s*[).।:]\s*(.*)$/;
  const reA = /^\s*(?:উত্তর|উঃ|সঠিক\s*উত্তর|সঠিক|ans(?:wer)?)\s*[:：\-–=]\s*\(?\s*([কখগঘঙ]|[a-eA-E]|[1-4১-৪])\s*\)?(?![ঀ-৿\w])/i;
  const reE = /^\s*(?:ব্যাখ্যা|exp(?:lanation)?|note)\s*[:：\-–]\s*(.*)$/i;
  const flush = () => {
    if (!cur) return;
    if (!cur.q.trim() || cur.o.length < 2) WARN.push(`${where}: প্রশ্ন ${bn(cur.n)} — অপশন কম বা প্রশ্ন ফাঁকা`);
    else if (cur.a < 0 || cur.a >= cur.o.length) WARN.push(`${where}: প্রশ্ন ${bn(cur.n)} — "উত্তর:" পাওয়া যায়নি বা ভুল`);
    else out.push({ q: cur.q.trim(), o: cur.o, a: cur.a, e: cur.e.trim() });
    cur = null;
  };
  const start = q => { flush(); cur = { n: ++seq, q, o: [], a: -1, e: '' }; mode = 'q'; };
  String(text).split(/\r?\n/).forEach(raw => {
    const line = raw.trim(); if (!line) return;
    let m;
    if ((m = line.match(reA))) { if (cur) { cur.a = letterIdx(m[1]); mode = 'a'; } return; }
    if ((m = line.match(reE))) { if (cur) { cur.e = m[1]; mode = 'e'; } return; }
    if ((m = line.match(reQ))) { start(m[2]); return; }
    if (cur && mode !== 'e' && mode !== 'a' && (m = line.match(reO))) { cur.o.push(m[2]); mode = 'o'; return; }
    if (!cur || mode === 'a') { start(line); return; }          // নম্বর ছাড়া নতুন প্রশ্ন
    if (mode === 'q') cur.q += ' ' + line;
    else if (mode === 'o') cur.o[cur.o.length - 1] += ' ' + line;
    else if (mode === 'e') cur.e += ' ' + line;
  });
  flush();
  return out;
}
/* ---------- ডেটা ফাইল রেজিস্ট্রি ----------
 * data/ ফোল্ডারের যেকোনো ফাইল নিজেকে নিজে রেজিস্টার করে (পুরনো ফাইল ছুঁতে হয় না):
 *   PB.add({ collection: {id,icon,title,desc}, sub: {id,title}, id, title, negative, duration, text })
 *   PB.sets("bcs", { "prelim": [ {…} ] })   ← পুরনো ফরম্যাট, এখনো চলে (এখন একাধিক ফাইল জোড়া লাগে)
 */
function setupPB() {
  PB._reg = [];
  const fileName = () => { try { return ((document.currentScript && document.currentScript.src) || '').split('?')[0].split('/').pop(); } catch { return ''; } };
  PB.sets = (cid, obj) => { PB._reg.push({ file: fileName(), cid, obj }); };
  PB.add = (...items) => { const f = fileName(); items.flat().forEach(it => PB._reg.push({ file: f, add: it })); };
}
window.addEventListener('error', e => {
  const m = String(e.filename || '').match(/\/data\/([^/?]+\.js)/);
  if (m && m[1] !== 'index.js') WARN.push(`${m[1]}: লাইন ${bn(e.lineno || '?')} এর কাছে কোডে ভুল (ব্যাকটিক ( ` + "`" + ` ), কমা বা } ঠিক আছে?) — ${e.message}`);
});
const byFile = (a, b) => (a.legacy === b.legacy ? 0 : a.legacy ? -1 : 1) || a.file.localeCompare(b.file, 'en', { numeric: true });

function normalize() {
  const reg = (PB._reg || []).map(x => ({ ...x, legacy: !!x.cid }));
  Object.keys(PB._sets || {}).forEach(cid => reg.push({ file: '', cid, obj: PB._sets[cid], legacy: true })); // প্রি-লোডেড পুরনো ধরন
  reg.sort(byFile);

  const cols = PB.collections.map(c => ({ ...c, subs: (c.subs || []).map(s => ({ ...s })) }));
  const bucket = {};
  const put = (c, s, r, file) => (bucket[c.id + '\u0000' + s.id] = bucket[c.id + '\u0000' + s.id] || []).push({ r, file });
  const getCol = (def, file) => {
    const d = typeof def === 'string' ? { id: def } : def || {};
    if (!d.id) { WARN.push(`${file}: collection এর id দেওয়া হয়নি`); return null; }
    let c = cols.find(x => x.id === d.id);
    if (!c) {
      if (typeof def === 'string') { WARN.push(`${file}: "${d.id}" নামে কালেকশন নেই — collection: { id, icon, title, desc } দিয়ে নতুন বানান`); return null; }
      c = { id: d.id, icon: d.icon || '📁', title: d.title || d.id, desc: d.desc || '', subs: [] }; cols.push(c);
    } else ['icon', 'title', 'desc'].forEach(k => { if (!c[k] && d[k]) c[k] = d[k]; });
    return c;
  };
  const getSub = (c, def, file) => {
    const d = typeof def === 'string' ? { id: def } : def || {};
    if (!d.id) { WARN.push(`${file}: sub এর id দেওয়া হয়নি`); return null; }
    let s = c.subs.find(x => x.id === d.id);
    if (!s) s = c.subs[c.subs.push({ id: d.id, title: d.title || d.id, icon: d.icon, desc: d.desc }) - 1];
    else ['icon', 'title', 'desc'].forEach(k => { if (!s[k] && d[k]) s[k] = d[k]; });
    return s;
  };

  reg.forEach(x => {
    const file = x.file || 'data';
    if (x.legacy) {
      const c = cols.find(y => y.id === x.cid);
      if (!c) { WARN.push(`${file}: "${x.cid}" নামে কালেকশন index.js এ নেই`); return; }
      Object.keys(x.obj || {}).forEach(sid => {
        const s = c.subs.find(y => y.id === sid);
        if (!s) { WARN.push(`${c.title}: "${sid}" নামে সাবসেকশন index.js এ নেই`); return; }
        (x.obj[sid] || []).forEach(r => put(c, s, r, file));
      });
    } else {
      const { collection, sub, ...r } = x.add || {};
      const c = getCol(collection, file); if (!c) return;
      const s = getSub(c, sub, file); if (!s) return;
      put(c, s, r, file);
    }
  });

  const out = cols.map(c => ({
    id: c.id, icon: c.icon, title: c.title, desc: c.desc,
    subsections: c.subs.map(sub => {
      const seen = new Set(), list = [];
      (bucket[c.id + '\u0000' + sub.id] || []).forEach(({ r, file }, i) => {
        const lid = String(r.id || ('s' + (i + 1)));
        const where = `${c.title} › ${sub.title} › ${r.title || lid}`;
        if (seen.has(lid)) WARN.push(`${where} (${file}): id "${lid}" একই সাবসেকশনে দুইবার আছে`);
        seen.add(lid);
        let qs = (r.questions || []).map((q, j) => normQ(q, `${where} প্রশ্ন ${bn(j + 1)}`)).filter(Boolean);
        if (r.text) qs = qs.concat(parseText(r.text, where));
        if (!qs.length) { WARN.push(`${where}: কোনো প্রশ্ন পাওয়া যায়নি`); return; }
        const title = r.title || lid, negative = r.negative ?? 0.5, duration = r.duration ?? 0;
        list.push({ id: `${c.id}.${sub.id}.${lid}`, title, questions: qs.length, duration, negative,
          data: { title, negative, duration, questions: qs } });
      });
      return { id: sub.id, title: sub.title, icon: sub.icon, desc: sub.desc, sets: list };
    })
  }));
  return { siteTitle: PB.site?.title, tagline: PB.site?.tagline, collections: out };
}

/* data/ ফোল্ডারে কোন কোন ফাইল আছে — GitHub API দিয়ে নিজে খুঁজে নেয় (২ মিনিট ক্যাশ, ব্যর্থ হলে পুরনো ক্যাশ) */
async function listDataFiles() {
  const K = 'pb_filelist_v1', cached = lsGet(K, null);
  if (cached && Date.now() - cached.t < 120000) return cached.files;
  let o = null, r = null;
  if (PB.repo && PB.repo.includes('/')) [o, r] = PB.repo.split('/');
  else if (/\.github\.io$/i.test(location.hostname)) {
    o = location.hostname.split('.')[0];
    const first = location.pathname.split('/').filter(Boolean)[0];
    r = first && !/\.html?$/i.test(first) ? first : location.hostname;
  }
  if (!o || !r) return cached ? cached.files : [];
  try {
    const res = await fetch(`https://api.github.com/repos/${o}/${r}/contents/data`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const files = (await res.json()).filter(f => f.type === 'file' && /\.js$/i.test(f.name) && f.name !== 'index.js').map(f => 'data/' + f.name);
    lsSet(K, { t: Date.now(), files });
    return files;
  } catch (e) {
    console.warn('ফাইল তালিকা আনা যায়নি, ক্যাশ/ডিফল্ট ব্যবহার হচ্ছে:', e);
    return cached ? cached.files : [];
  }
}
async function loadAll() {
  if (!window.__PB_PRELOADED) {
    await loadScript('data/index.js');
    if (!window.PB || !PB.collections) throw new Error('data/index.js লোড হয়নি');
    setupPB();                                   // নতুন রেজিস্ট্রি (index.js যাই করুক)
    const files = new Set(PB.collections.map(c => 'data/' + c.id + '.js'));
    (PB.files || []).forEach(f => files.add(f.startsWith('data/') ? f : 'data/' + f));
    (await listDataFiles()).forEach(f => files.add(f));
    await Promise.all([...files].map(loadScript));
  }
  return normalize();
}
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const FIXED = /উপরের|সবগুলো|কোনোটিই|কোনটিই|none of|all of the above|both/i;
function shuffleQ(q) {
  if (q.o.some(x => FIXED.test(x))) return q;
  const order = shuf(q.o.map((_, i) => i));
  return { ...q, o: order.map(i => q.o[i]), a: order.indexOf(q.a) };
}
const crumbs = parts => `<div class="crumbs">${parts.map(p => p.h ? `<a href="${p.h}">${esc(p.t)}</a>` : esc(p.t)).join(' › ')}</div>`;
const countSets = c => c.subsections.reduce((n, s) => n + s.sets.length, 0);
function findSet(id) {
  for (const c of INDEX.collections) for (const s of c.subsections) for (const st of s.sets)
    if (st.id === id) return { c, s, st };
  return null;
}
function nextSet(id) {
  for (const c of INDEX.collections) for (const s of c.subsections) {
    const i = s.sets.findIndex(x => x.id === id);
    if (i >= 0) return s.sets[i + 1] || null;
  }
  return null;
}
function updateWrongBadge() {
  const b = document.getElementById('wrongBadge');
  if (!b) return;
  const n = wrongCount();
  b.textContent = bn(n); b.hidden = !n;
}

/* ---------- theme ---------- */
(function () {
  try { const t = localStorage.getItem('pb_theme'); if (t) document.documentElement.dataset.theme = t; } catch {}
  document.getElementById('themeBtn').onclick = () => {
    const n = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = n;
    try { localStorage.setItem('pb_theme', n); } catch {}
  };
})();

/* ---------- router ---------- */
async function route() {
  clearInterval(timerId);
  if (window.__cleanup) { window.__cleanup(); window.__cleanup = null; }
  document.getElementById('modal').hidden = true;
  window.scrollTo(0, 0);
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?');
  const seg = path.split('/').filter(Boolean);
  const P = new URLSearchParams(qs || '');
  try {
    if (seg[0] === 'unshare') { setShare(null); location.replace('#/'); return; }
    if (seg[0] === 'share' && seg[1]) setShare(decodeURIComponent(seg[1]));
    else document.body.classList.toggle('share-mode', !!SHARE);
    if (SHARE && !(seg[0] === 'share' && seg[1] === SHARE) && !(seg[0] === 'exam' && seg[1] === SHARE)) {
      location.replace('#/share/' + SHARE); return;   // অন্য কোনো পাতায় যাওয়া আটকানো
    }
    if (!INDEX) INDEX = await loadAll();
    updateWrongBadge();
    if (seg[0] === 'share' && seg[1]) return await viewShare(SHARE);
    if (!seg.length) return await viewHome();
    if (seg[0] === 'c' && seg[1] && !seg[2]) return await viewCollection(seg[1]);
    if (seg[0] === 'c' && seg[2] === 's' && seg[3]) return await viewSubsection(seg[1], seg[3]);
    if (seg[0] === 'exam' && seg[1]) {
      const only = P.get('only') === 'wrong';
      return await viewExam(seg[1], P.get('mode') || (only ? 'exam' : 'revision'), only);
    }
    if (seg[0] === 'mix' && seg[1]) return await viewExam('mix', P.get('mode') || 'exam', false, { paper: buildMix(seg[1], seg[2] || null, +P.get('n') || 20) });
    if (seg[0] === 'retake') return await viewExam('retake', P.get('mode') || 'exam', true);
    if (seg[0] === 'wrong') return await viewWrong();
    if (seg[0] === 'history') return await viewHistory();
    viewHome();
  } catch (e) {
    $app.innerHTML = `<div class="empty">⚠️ ${esc(e.message)}<br><br><a class="btn" href="#/">হোমে ফিরুন</a></div>`;
  }
}
window.addEventListener('hashchange', route);
route();

/* ---------- শেয়ার করা একটি পরীক্ষার পাতা ---------- */
function viewShare(id) {
  const f = findSet(id);
  if (!f) { $app.innerHTML = '<div class="empty">⚠️ এই পরীক্ষাটি পাওয়া যায়নি বা সরিয়ে ফেলা হয়েছে।</div>'; return; }
  const { st } = f, best = bestOf(id), n = attemptsOf(id), w = wrongOfSet(id).length;
  document.title = st.title + ' – ' + (INDEX.siteTitle || 'প্রশ্নভান্ডার');
  $app.innerHTML = `
    <div class="hero share-hero">
      <h2>${esc(st.title)}</h2>
      <p>${bn(st.questions || '?')} টি প্রশ্ন · ${bn(st.duration || 0)} মিনিট · নেগেটিভ ${fmt(st.negative ?? 0.5)}</p>
      ${n ? `<p class="hstat">${bn(n)} বার দিয়েছেন · সর্বোচ্চ ${best > -Infinity ? fmt(best) : '–'}</p>` : ''}
    </div>
    <div class="btns" style="justify-content:center;gap:12px;margin:18px 0">
      <a class="btn" href="#/exam/${id}">📖 রিভিশন (উত্তরসহ)</a>
      <a class="btn ghost" href="#/exam/${id}?mode=exam">⚡ পরীক্ষা দিন</a>
      ${w ? `<a class="btn warn" href="#/exam/${id}?only=wrong">❌ ভুলগুলো আবার (${bn(w)})</a>` : ''}
    </div>
    <label class="chk" style="justify-content:center"><input type="checkbox" id="shufChk" ${prefs().shuffle ? 'checked' : ''}> 🔀 প্রশ্ন ও অপশন এলোমেলো (শাফল) করে দিন</label>`;
  document.getElementById('shufChk').onchange = e => setPref('shuffle', e.target.checked);
}
/* লিংক কপি বাটন (হোমের প্রতিটি সেট কার্ডে) */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-share]'); if (!b) return;
  const url = shareUrl(b.dataset.share), old = b.textContent;
  const done = () => { b.textContent = '✔ কপি হয়েছে'; setTimeout(() => b.textContent = old, 1500); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(done, () => prompt('লিংকটি কপি করুন:', url));
  else prompt('লিংকটি কপি করুন:', url);
});

/* ---------- home (accordion) ---------- */
function setCard(c, s, st) {
  const best = bestOf(st.id), n = attemptsOf(st.id), w = wrongOfSet(st.id).length;
  return `
    <div class="xcard">
      <h4>${esc(st.title)}</h4>
      <div class="meta">${bn(st.questions || '?')} প্রশ্ন · ${bn(st.duration || 0)} মিনিট · নেগেটিভ ${fmt(st.negative ?? 0.5)}</div>
      <div>
        ${n ? `<span class="badge done">${bn(n)} বার · সর্বোচ্চ ${best > -Infinity ? fmt(best) : '–'}</span>` : '<span class="badge">নতুন</span>'}
        ${w ? `<span class="badge bad">❌ ${bn(w)} ভুল</span>` : ''}
      </div>
      <div class="btns">
        <a class="btn sm" href="#/exam/${st.id}">📖 রিভিশন</a>
        <a class="btn ghost sm" href="#/exam/${st.id}?mode=exam">⚡ পরীক্ষা</a>
        ${w ? `<a class="btn warn sm" href="#/exam/${st.id}?only=wrong">ভুলগুলো আবার</a>` : ''}
        <button class="btn ghost sm" data-share="${st.id}" title="শুধু এই পরীক্ষার লিংক কপি করুন">🔗 লিংক</button>
      </div>
    </div>`;
}

function viewHome() {
  const wc = wrongCount();
  $app.innerHTML = `
    <div class="hero">
      <h2>${esc(INDEX.siteTitle || 'প্রশ্নভান্ডার')}</h2>
      <p>${esc(INDEX.tagline || '')}</p>
      <p class="hstat">মোট ${bn(INDEX.collections.reduce((n, c) => n + countSets(c), 0))} টি সেট · ${bn(INDEX.collections.reduce((n, c) => n + c.subsections.reduce((m, s) => m + s.sets.reduce((k, t) => k + t.questions, 0), 0), 0))} টি প্রশ্ন</p>
    </div>
    ${WARN.length ? `<details class="warnbox"><summary>⚠️ ডেটা ফাইলে ${bn(WARN.length)} টি সমস্যা পাওয়া গেছে (দেখুন)</summary><ul>${WARN.map(w => `<li>${esc(w)}</li>`).join('')}</ul></details>` : ''}
    ${wc ? `
    <div class="wrongbanner">
      <div><b>❌ আপনার ${bn(wc)} টি প্রশ্ন ভুল হয়েছে</b><br><span class="muted">সঠিক উত্তর দিলে তালিকা থেকে নিজে থেকেই বাদ যাবে।</span></div>
      <div class="btns"><a class="btn warn" href="#/retake">সব ভুল আবার দিন</a><a class="btn ghost" href="#/wrong">ভুলের খাতা</a></div>
    </div>` : ''}
    <input class="search" id="q" placeholder="🔍 সেট বা বিষয় খুঁজুন…">
    <label class="chk"><input type="checkbox" id="shufChk" ${prefs().shuffle ? 'checked' : ''}> 🔀 প্রশ্ন ও অপশন এলোমেলো (শাফল) করে দিন</label>
    <div id="acc" class="acc">
      ${INDEX.collections.map(c => `
        <section class="acc-item ${openCols[c.id] ? 'open' : ''}" data-id="${c.id}">
          <button class="acc-head" type="button">
            <span class="ico">${c.icon || '📁'}</span>
            <span class="tx"><b>${esc(c.title)}</b><small>${esc(c.desc || '')}</small></span>
            <span class="badge">${bn(countSets(c))} টি সেট</span>
            <span class="arrow">▼</span>
          </button>
          <div class="acc-body"><div class="acc-inner">
            ${countSets(c) ? `<div class="mixbar">🎲 পুরো কালেকশন থেকে র‍্যান্ডম মিক্স: ${[10, 20, 50].map(n => `<a class="mixlink" href="#/mix/${c.id}?n=${n}">${bn(n)} প্রশ্ন</a>`).join('')}</div>` : ''}
            ${c.subsections.map(s => `
              <div class="sub">
                <h3>${s.icon || '🗂️'} ${esc(s.title)} <small>${esc(s.desc || '')}</small>
                  ${s.sets.length ? `<a class="mixlink" href="#/mix/${c.id}/${s.id}?n=20">🎲 মিক্স ${bn(20)}</a>` : ''}</h3>
                ${s.sets.length ? `<div class="xgrid">${s.sets.map(st => setCard(c, s, st)).join('')}</div>` : '<p class="muted small">এখনো কোনো সেট নেই</p>'}
              </div>`).join('')}
          </div></div>
        </section>`).join('')}
    </div>
    <div id="sr"></div>`;

  document.querySelectorAll('.acc-head').forEach(h => h.onclick = () => {
    const it = h.parentElement, id = it.dataset.id;
    openCols[id] = !openCols[id];
    it.classList.toggle('open', openCols[id]);
  });
  document.getElementById('shufChk').onchange = e => setPref('shuffle', e.target.checked);
  const q = document.getElementById('q'), sr = document.getElementById('sr'), acc = document.getElementById('acc');
  q.oninput = () => {
    const t = q.value.trim().toLowerCase();
    sr.innerHTML = ''; acc.hidden = !!t;
    if (!t) return;
    const hits = [];
    INDEX.collections.forEach(c => c.subsections.forEach(s => s.sets.forEach(st => {
      if ((st.title + s.title + c.title).toLowerCase().includes(t)) hits.push(setCard(c, s, st));
    })));
    sr.innerHTML = hits.length ? `<div class="xgrid" style="margin-top:14px">${hits.join('')}</div>` : '<div class="empty">কিছু পাওয়া যায়নি</div>';
  };
}

function viewCollection(cid) {
  openCols[cid] = true; location.replace('#/');
}
function viewSubsection(cid) {
  openCols[cid] = true; location.replace('#/');
}

/* ---------- ভুলের খাতা ---------- */
async function viewWrong() {
  const W = getWrong(), bySet = {};
  Object.values(W).forEach(w => (bySet[w.setId] ||= []).push(w));
  const ids = Object.keys(bySet);
  if (!ids.length) {
    $app.innerHTML = `${crumbs([{ t: 'হোম', h: '#/' }, { t: 'ভুলের খাতা' }])}<div class="empty">🎉 কোনো ভুল প্রশ্ন জমা নেই!<br><br><a class="btn" href="#/">হোমে ফিরুন</a></div>`;
    return;
  }
  $app.innerHTML = `${crumbs([{ t: 'হোম', h: '#/' }, { t: 'ভুলের খাতা' }])}<p class="muted">লোড হচ্ছে…</p>`;
  let html = `${crumbs([{ t: 'হোম', h: '#/' }, { t: 'ভুলের খাতা' }])}
    <h2 class="title">❌ ভুলের খাতা (${bn(wrongCount())} টি)</h2>
    <div class="btns" style="margin:10px 0 4px">
      <a class="btn warn" href="#/retake">সব ভুল একসাথে দিন</a>
      <button class="btn gray sm" id="clrW">খাতা খালি করুন</button>
    </div>`;
  for (const id of ids) {
    const meta = findSet(id);
    if (!meta) continue;
    const data = meta.st.data;
    html += `<div class="setrow" style="display:block"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center">
        <h3>${esc(meta.st.title)} <span class="badge bad">${bn(bySet[id].length)} ভুল</span></h3>
        <a class="btn warn sm" href="#/exam/${id}?only=wrong">এই সেটের ভুলগুলো দিন</a></div>
      ${bySet[id].sort((a, b) => a.idx - b.idx).map(w => {
        const q = data.questions[w.idx]; if (!q) return '';
        return `<div class="wq"><div><b>${bn(w.idx + 1)}.</b> ${esc(q.q)}</div>
          <div class="ca">✅ ${LABELS[q.a]}) ${esc(q.o[q.a])} <span class="muted small">· ${bn(w.times)} বার ভুল</span></div>
          ${q.e ? `<div class="expl">💡 ${esc(q.e)}</div>` : ''}</div>`;
      }).join('')}
    </div>`;
  }
  $app.innerHTML = html;
  document.getElementById('clrW').onclick = () => {
    if (confirm('ভুলের খাতা পুরোপুরি খালি করবেন?')) { lsSet(K_WRONG, {}); updateWrongBadge(); viewWrong(); }
  };
}

function viewHistory() {
  const rs = getResults();
  $app.innerHTML = `
    ${crumbs([{ t: 'হোম', h: '#/' }, { t: 'আমার ফলাফল' }])}
    <h2 class="title">আমার ফলাফল</h2>
    <div class="btns" style="margin:10px 0">
      <button class="btn ghost sm" id="bk">⬇ ব্যাকআপ নামান</button>
      <label class="btn ghost sm" style="cursor:pointer">⬆ ব্যাকআপ ফেরত দিন<input type="file" id="rs" accept=".json" hidden></label>
    </div>
    <p class="muted small">ফলাফল ও ভুলের খাতা শুধু এই ব্রাউজারে থাকে। ফোন/পিসি বদলালে ব্যাকআপ ফাইল দিয়ে ফেরত আনুন।</p>
    ${rs.length ? `
    <div class="tw"><table class="t"><thead><tr><th>তারিখ</th><th>সেট</th><th>ধরন</th><th>সঠিক</th><th>ভুল</th><th>স্কোর</th></tr></thead><tbody>
      ${rs.map(r => `<tr>
        <td>${bn(new Date(r.at).toLocaleString('bn-BD'))}</td>
        <td>${esc(r.title)}</td><td>${r.mode === 'exam' ? 'পরীক্ষা' : 'প্র্যাকটিস'}</td>
        <td>${bn(r.correct)}</td><td>${bn(r.wrong)}</td>
        <td><b>${fmt(r.score)}</b> / ${bn(r.full)}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="btns" style="margin-top:14px"><button class="btn gray sm" id="clr">সব ফলাফল মুছুন</button></div>`
      : '<div class="empty">এখনো কোনো পরীক্ষা দেননি।</div>'}`;
  document.getElementById('bk').onclick = () => {
    const blob = new Blob([JSON.stringify({ v: 1, results: getResults(), wrong: getWrong() })], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'proshnobhandar-backup-' + new Date().toISOString().slice(0, 10) + '.json'; a.click();
  };
  document.getElementById('rs').onchange = async e => {
    try {
      const d = JSON.parse(await e.target.files[0].text());
      const seen = new Set(getResults().map(r => r.at));
      lsSet(K_RES, [...getResults(), ...(d.results || []).filter(r => !seen.has(r.at))].sort((a, b) => b.at - a.at).slice(0, 300));
      const W = getWrong();
      Object.entries(d.wrong || {}).forEach(([k, v]) => { if (!W[k] || W[k].times < v.times) W[k] = v; });
      lsSet(K_WRONG, W); updateWrongBadge(); alert('ব্যাকআপ ফেরত এসেছে ✔'); viewHistory();
    } catch { alert('ফাইলটি পড়া যায়নি'); }
  };
  const b = document.getElementById('clr');
  if (b) b.onclick = () => { if (confirm('সব ফলাফল মুছে ফেলবেন?')) { lsSet(K_RES, []); viewHistory(); } };
}

/* ---------- paper builder ---------- */
async function buildPaper(setId, onlyWrong) {
  if (setId === 'retake') {
    const bySet = {};
    Object.values(getWrong()).forEach(w => (bySet[w.setId] ||= []).push(w));
    const qs = [];
    for (const id of Object.keys(bySet)) {
      const meta = findSet(id); if (!meta) continue;
      const data = meta.st.data;
      bySet[id].sort((a, b) => a.idx - b.idx).forEach(w => data.questions[w.idx] &&
        qs.push({ ...data.questions[w.idx], setId: id, idx: w.idx }));
    }
    if (!qs.length) throw new Error('ভুল প্রশ্নের তালিকা খালি – সবগুলো ঠিক হয়ে গেছে 🎉');
    const fin = prefs().shuffle ? shuf(qs).map(shuffleQ) : qs;
    return { saveId: 'retake', title: 'ভুল প্রশ্নের পুনরায় পরীক্ষা', neg: 0.5, duration: 0, qs: fin, trail: [{ t: 'ভুলের খাতা', h: '#/wrong' }, { t: 'পুনরায় পরীক্ষা' }], meta: null };
  }
  const meta = findSet(setId);
  if (!meta) throw new Error('সেট পাওয়া যায়নি');
  const data = meta.st.data;
  let qs = data.questions.map((q, idx) => ({ ...q, setId, idx }));
  const total = qs.length;
  if (onlyWrong) {
    const bad = new Set(wrongOfSet(setId).map(w => w.idx));
    qs = qs.filter(q => bad.has(q.idx));
    if (!qs.length) throw new Error('এই সেটে কোনো ভুল প্রশ্ন জমা নেই 🎉');
  }
  if (prefs().shuffle) qs = shuf(qs).map(shuffleQ);
  const dur = (data.duration ?? meta.st.duration ?? 0);
  return {
    saveId: onlyWrong ? setId + ':wrong' : setId,
    title: (data.title || meta.st.title) + (onlyWrong ? ' – ভুলগুলো' : ''),
    neg: data.negative ?? meta.st.negative ?? 0.5,
    duration: onlyWrong ? 0 : dur * 60,
    qs, meta,
    trail: [{ t: meta.c.title, h: '#/' }, { t: meta.s.title, h: '#/' }, { t: meta.st.title }]
  };
}

async function buildMix(cid, sid, n) {
  const c = INDEX.collections.find(x => x.id === cid);
  if (!c) throw new Error('কালেকশন পাওয়া যায়নি');
  const subs = sid ? c.subsections.filter(x => x.id === sid) : c.subsections;
  const pool = [];
  subs.forEach(sb => sb.sets.forEach(st => st.data.questions.forEach((q, idx) => pool.push({ ...q, setId: st.id, idx }))));
  if (!pool.length) throw new Error('এখানে এখনো কোনো প্রশ্ন যোগ হয়নি');
  let qs = shuf(pool).slice(0, n);
  if (prefs().shuffle) qs = qs.map(shuffleQ);
  return {
    saveId: 'mix:' + cid + (sid ? '.' + sid : ''), neg: 0.5, duration: qs.length * 40, qs, meta: null,
    title: `🎲 র‍্যান্ডম মিক্স – ${c.title}${sid && subs[0] ? ' › ' + subs[0].title : ''}`,
    trail: [{ t: c.title, h: '#/' }, { t: 'র‍্যান্ডম মিক্স' }]
  };
}

/* ---------- exam: রিভিশন মোড + পরীক্ষা মোড (এক পাতায় দুই মোড) ---------- */
const BRAND = () => (window.PB && PB.site && PB.site.brand) || "REZA'S JOB CARE";
const OPT = ['a', 'b', 'c', 'd', 'e'];            // অপশনের লেবেল: a) b) c) d)
async function viewExam(setId, mode, onlyWrong, opts = {}) {
  const paper = await (opts.paper || buildPaper(setId, onlyWrong));
  const Q = paper.qs, total = Q.length, neg = paper.neg, full = total;
  const durSec = paper.duration || 0;
  let cur = mode === 'exam' ? 'exam' : 'revision';
  let examBuilt = false, finished = false, left = durSec;
  const ans = {};
  const $ = id => document.getElementById(id);

  $app.innerHTML = `
    ${SHARE ? '' : crumbs([{ t: 'হোম', h: '#/' }, ...paper.trail])}
    <div class="xm-container">
      <div class="xm-mode-nav">
        <button id="xmBtnRev" class="xm-mode-btn" type="button">📖 রিভিশন মোড (উত্তরসহ)</button>
        <button id="xmBtnExam" class="xm-mode-btn" type="button">⚡ পরীক্ষা মোড (মক টেস্ট)</button>
      </div>
      <div class="xm-header">
        <h1>${esc(BRAND())}</h1>
        <div class="xm-meta">
          <span>${esc(paper.title)}</span><span>|</span>
          <span>পূর্ণমান: ${bn(full)}</span>
          ${durSec ? `<span>|</span><span>সময়: ${bn(Math.round(durSec / 60))} মিনিট</span>` : ''}
          <span id="xmNeg">| নেগেটিভ মার্কিং: ${fmt(neg)}</span>
        </div>
      </div>
      <div id="xmProg" class="xm-progress"><div id="xmBar"></div></div>
      <div class="xm-body">
        <div id="xmRev"></div>
        <div id="xmExam" class="xm-hide">
          <div id="xmQs"></div>
          <div class="xm-palette">
            <div class="xm-ptitle">প্রশ্ন গ্রিড (১ - ${bn(total)})</div>
            <div id="xmGrid" class="xm-pgrid"></div>
          </div>
          <div class="xm-submit"><button type="button" class="xm-btn-submit" id="xmSubmit">পরীক্ষা সাবমিট করুন</button></div>
        </div>
      </div>
    </div>
    <div id="xmTimer" class="xm-timer xm-hide"></div>
    <div id="xmModal" class="xm-overlay"><div class="xm-modal" id="xmModalBox"></div></div>`;

  /* ---- রিভিশন ---- */
  $('xmRev').innerHTML = Q.map((q, i) => `
    <div class="xm-card xm-rev">
      <div class="xm-qt">${bn(i + 1)}. ${esc(q.q)}</div>
      <ul class="xm-opts">
        ${q.o.map((o, k) => `<li><label class="${k === q.a ? 'xm-ok' : ''}">${OPT[k]}) ${esc(o)}</label></li>`).join('')}
      </ul>
      <div class="xm-ansbox">✓ সঠিক উত্তর: ${OPT[q.a]}) ${esc(q.o[q.a])}</div>
      ${q.e ? `<div class="xm-expl">💡 ${esc(q.e)}</div>` : ''}
    </div>`).join('');

  /* ---- পরীক্ষা (প্রথমবার ঢুকলে বানানো হয়) ---- */
  function buildExam() {
    examBuilt = true;
    $('xmQs').innerHTML = Q.map((q, i) => `
      <div class="xm-card" id="xc${i}">
        <div class="xm-qt">${bn(i + 1)}. ${esc(q.q)}</div>
        <ul class="xm-opts">
          ${q.o.map((o, k) => `<li><label id="xl${i}_${k}"><input type="radio" name="xq${i}" value="${k}">${OPT[k]}) ${esc(o)}</label></li>`).join('')}
        </ul>
        <div class="xm-expl xm-hide" id="xe${i}"></div>
      </div>`).join('');
    $('xmGrid').innerHTML = Q.map((_, i) => `<button type="button" class="xm-pbtn" id="xp${i}" data-g="${i}">${bn(i + 1)}</button>`).join('');
    document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
      const el = $('xc' + b.dataset.g); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    if (durSec) startTimer();
  }

  function answer(i, k) {
    if (finished || ans[i] !== undefined) return;
    ans[i] = k;
    const c = Q[i].a, lab = $(`xl${i}_${k}`), cor = $(`xl${i}_${c}`), pb = $('xp' + i);
    document.querySelectorAll(`input[name="xq${i}"]`).forEach(r => r.disabled = true);
    if (k === c) { lab.classList.add('xm-ok'); pb.classList.add('xm-p-ok'); }
    else {
      lab.classList.add('xm-bad'); pb.classList.add('xm-p-bad');
      setTimeout(() => { lab.classList.remove('xm-bad'); pb.classList.remove('xm-p-bad'); pb.classList.add('xm-p-wrong'); }, 500);
      cor.classList.add('xm-ok');
    }
    if (Q[i].e) { const e = $('xe' + i); e.textContent = '💡 ' + Q[i].e; e.classList.remove('xm-hide'); }
    $('xmBar').style.width = (Object.keys(ans).length / total * 100) + '%';
  }
  const onChange = e => { if (e.target.matches('input[type=radio][name^="xq"]')) answer(+e.target.name.slice(2), +e.target.value); };
  $app.addEventListener('change', onChange);
  window.__cleanup = () => $app.removeEventListener('change', onChange);

  /* ---- টাইমার ---- */
  function startTimer() {
    const t = $('xmTimer'); t.classList.remove('xm-hide');
    const draw = () => { t.textContent = '⏱ ' + mmss(Math.max(left, 0)); t.classList.toggle('low', left <= 60); };
    draw();
    timerId = setInterval(() => {
      left--; draw();
      if (left <= 0) { clearInterval(timerId); alert('সময় শেষ! পরীক্ষা জমা হচ্ছে।'); finish(); }
    }, 1000);
  }

  /* ---- মোড বদল ---- */
  function switchMode(m) {
    cur = m;
    const ex = m === 'exam';
    $('xmBtnRev').classList.toggle('active', !ex);
    $('xmBtnExam').classList.toggle('active', ex);
    $('xmRev').classList.toggle('xm-hide', ex);
    $('xmExam').classList.toggle('xm-hide', !ex);
    $('xmProg').classList.toggle('xm-hide', !ex);
    $('xmNeg').classList.toggle('xm-hide', !ex);
    if (ex && !examBuilt) buildExam();
    const t = $('xmTimer'); if (t) t.classList.toggle('xm-hide', !(ex && durSec && examBuilt && !finished));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $('xmBtnRev').onclick = () => switchMode('revision');
  $('xmBtnExam').onclick = () => switchMode('exam');

  /* ---- সাবমিট + ফলাফল ---- */
  $('xmSubmit').onclick = () => {
    if (finished) { showResult(); return; }
    const un = total - Object.keys(ans).length;
    if (un && !confirm(`${bn(un)} টি প্রশ্নের উত্তর দেওয়া হয়নি। সাবমিট করবেন?`)) return;
    finish();
  };
  let lastHtml = '';
  function finish() {
    if (finished) return;
    finished = true; clearInterval(timerId);
    let correct = 0, wrong = 0, fixed = 0, newWrong = 0;
    const W = getWrong();
    Q.forEach((q, i) => {
      if (ans[i] === undefined) return;
      const key = q.setId + '#' + q.idx;
      if (ans[i] === q.a) { correct++; if (W[key]) { delete W[key]; fixed++; } }
      else {
        wrong++;
        if (W[key]) { W[key].times++; W[key].at = Date.now(); }
        else { W[key] = { setId: q.setId, idx: q.idx, times: 1, at: Date.now() }; newWrong++; }
      }
    });
    lsSet(K_WRONG, W); updateWrongBadge();
    const negMarks = wrong * neg, score = Math.max(0, correct - negMarks), unans = total - correct - wrong;
    saveResult({ setId: paper.saveId, title: paper.title, mode: 'exam', at: Date.now(), correct, wrong, unans, score, full });
    // যেগুলো উত্তর দেওয়া হয়নি, সেগুলোর সঠিক উত্তর দেখিয়ে দিন
    Q.forEach((q, i) => {
      document.querySelectorAll(`input[name="xq${i}"]`).forEach(r => r.disabled = true);
      if (ans[i] === undefined) {
        $(`xl${i}_${q.a}`).classList.add('xm-ok');
        $('xp' + i).classList.add('xm-p-skip');
        if (q.e) { const e = $('xe' + i); e.textContent = '💡 ' + q.e; e.classList.remove('xm-hide'); }
      }
    });
    $('xmTimer').classList.add('xm-hide');
    $('xmSubmit').textContent = 'ফলাফল আবার দেখুন';
    const pct = Math.max(0, score / full * 100);
    const grade = pct >= 80 ? '🏆 চমৎকার!' : pct >= 60 ? '👍 ভালো হয়েছে' : pct >= 40 ? '🙂 আরও অনুশীলন দরকার' : '📚 আবার চেষ্টা করুন';
    const nx = paper.meta && !SHARE ? nextSet(setId) : null;
    const wl = paper.meta ? wrongOfSet(setId).length : wrongCount();
    const retry = paper.meta ? `#/exam/${setId}?only=wrong` : '#/retake';
    lastHtml = `
      <div class="xm-mtitle">পরীক্ষার ফলাফল</div>
      <div class="xm-score">${fmt(score)} / ${bn(full)}</div>
      <p style="text-align:center;margin-bottom:6px">${grade} (${bn(Math.round(pct))}%)</p>
      <div class="xm-stats">
        <div class="xm-si"><span>উত্তর প্রদান করেছেন:</span><strong>${bn(correct + wrong)} টি</strong></div>
        <div class="xm-si"><span>সঠিক উত্তর:</span><strong style="color:#10b981">${bn(correct)} টি (+${fmt(correct)})</strong></div>
        <div class="xm-si"><span>ভুল উত্তর:</span><strong style="color:#ef4444">${bn(wrong)} টি</strong></div>
        <div class="xm-si"><span>উত্তরহীন:</span><strong>${bn(unans)} টি</strong></div>
        <div class="xm-si"><span>কাটা যাওয়া নম্বর:</span><strong style="color:#ef4444">-${fmt(negMarks)}</strong></div>
      </div>
      ${fixed ? `<p class="xm-note ok">🎉 ${bn(fixed)} টি আগের ভুল এবার ঠিক হয়েছে — ভুলের খাতা থেকে বাদ গেছে।</p>` : ''}
      ${newWrong ? `<p class="xm-note bad">📝 ${bn(newWrong)} টি নতুন ভুল ভুলের খাতায় জমা হয়েছে।</p>` : ''}
      <div class="xm-mbtns">
        ${wl ? `<a class="btn warn sm" href="${retry}">❌ ভুলগুলো আবার (${bn(wl)})</a>` : ''}
        ${paper.meta && !onlyWrong ? `<button class="btn ghost sm" type="button" id="xmAgain">আবার দিন</button>` : ''}
        ${nx ? `<a class="btn sm" href="#/exam/${nx.id}">পরের সেট →</a>` : SHARE ? `<a class="btn sm" href="#/share/${SHARE}">শুরুর পাতা</a>` : `<a class="btn sm" href="#/">হোম</a>`}
        <button class="xm-btn-close" type="button" id="xmClose">বন্ধ করুন</button>
      </div>`;
    showResult();
  }
  function showResult() {
    $('xmModalBox').innerHTML = lastHtml;
    $('xmModal').style.display = 'flex';
    $('xmClose').onclick = () => { $('xmModal').style.display = 'none'; };
    const ag = $('xmAgain'); if (ag) ag.onclick = () => { clearInterval(timerId); viewExam(setId, 'exam', onlyWrong, opts); window.scrollTo(0, 0); };
    $('xmModal').onclick = e => { if (e.target === $('xmModal')) $('xmModal').style.display = 'none'; };
  }

  switchMode(cur);
  window.scrollTo(0, 0);
}
