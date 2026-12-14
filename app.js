/* ===================== 算法刷题 · 应用逻辑 ===================== */
(function () {
  'use strict';

  /* ---------- 数据 ---------- */
  const BANK = window.QUESTION_BANK || { meta: {}, questions: [] };
  const ALL_QUESTIONS = BANK.questions || [];
  const SUBJECTS = (BANK.meta && Array.isArray(BANK.meta.subjects) && BANK.meta.subjects.length)
    ? BANK.meta.subjects
    : [{ id: 'algo', name: '算法设计与分析', short: '算法' }];
  let QUESTIONS = [];
  let BY_ID = new Map();
  let CHAPTERS = [];
  const TYPE_META = {
    single: { label: '单选', cls: 'single' },
    multi: { label: '多选', cls: 'multi' },
    judge: { label: '判断', cls: 'judge' },
    fill: { label: '填空', cls: 'fill' },
    short: { label: '简答', cls: 'short' },
    algo: { label: '算法设计', cls: 'algo' }
  };
  const OBJECTIVE = new Set(['single', 'multi', 'judge', 'fill']);
  const DIFFS = ['简单', '中等', '困难'];
  const DIFF_CLS = { '简单': 'easy', '中等': 'medium', '困难': 'hard' };

  const subjectDef = id => SUBJECTS.find(s => s.id === id) || SUBJECTS[0];
  const currentSubject = () => subjectDef(S.ui.subject);
  function computeChapters() {
    const m = new Map();
    for (const q of QUESTIONS) {
      if (!m.has(q.chapter)) m.set(q.chapter, { num: q.chapter, name: q.chapterName, short: q.chapterShort || q.chapterName, total: 0 });
      m.get(q.chapter).total++;
    }
    return [...m.values()].sort((a, b) => a.num - b.num);
  }
  const subjectTypes = () => Object.keys(TYPE_META).filter(t => QUESTIONS.some(q => q.type === t));
  function rebuildData() {
    const sid = currentSubject().id;
    QUESTIONS = ALL_QUESTIONS.filter(q => (q.subject || 'algo') === sid);
    BY_ID = new Map(QUESTIONS.map(q => [q.id, q]));
    CHAPTERS = computeChapters();
  }
  const wrongCount = () => Object.keys(S.wrong).filter(id => BY_ID.has(id)).length;
  const favCount = () => S.favorites.filter(id => BY_ID.has(id)).length;
  const SUBJECT_COUNTS = ALL_QUESTIONS.reduce((m, q) => { const s = q.subject || 'algo'; m[s] = (m[s] || 0) + 1; return m; }, {});
  const ALL_BY_ID = new Map(ALL_QUESTIONS.map(q => [q.id, q]));

  /* ---------- 工具 ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad2 = n => String(n).padStart(2, '0');
  const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const fmtDate = ts => { const d = new Date(ts); return `${d.getMonth() + 1}月${d.getDate()}日 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
  const fmtDur = ms => { const s = Math.max(0, Math.round(ms / 1000)); const m = Math.floor(s / 60); return m > 0 ? `${m} 分 ${s % 60} 秒` : `${s} 秒`; };
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const uniq = arr => [...new Set(arr)];
  const sum = arr => arr.reduce((a, b) => a + b, 0);

  function fullToHalf(s) {
    return String(s || '')
      .replace(/[\uFF01-\uFF5E]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
      .replace(/\u3000/g, ' ');
  }
  const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
  function normAnswer(s) {
    s = fullToHalf(s).toLowerCase();
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => SUP[c] || '');
    s = s.replace(/[₀₁₂₃₄₅₆₇₈₉]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x2080 + 48));
    s = s.replace(/[×✕✖]/g, 'x').replace(/[÷]/g, '/');
    s = s.replace(/[\s\u00a0]/g, '');
    s = s.replace(/[。，,、；;：:！!？?（）()\[\]【】“”"'‘’·]/g, '');
    s = s.replace(/[（(]\s*[）)]/g, '');
    return s;
  }
  function answerVariants(s) {
    const raw = String(s == null ? '' : s);
    const out = [raw];
    const m = raw.match(/[（(]([^）)]*)[）)]/);
    if (m) {
      out.push(m[1]);
      out.push(raw.replace(/[（(][^）)]*[）)]/g, ''));
      m[1].split(/[，,、/]/).forEach(x => out.push(x));
    }
    raw.replace(/[（(][^）)]*[）)]/g, '').split(/[，,、/]/).forEach(x => { if (x.trim()) out.push(x); });
    return out.map(normAnswer).filter(Boolean);
  }
  function fillMatch(user, expected) {
    const u = normAnswer(user);
    if (!u) return false;
    return answerVariants(expected).some(v => v === u);
  }
  const isSubjective = q => q.type === 'short' || q.type === 'algo';
  const hasBlanks = q => q.type === 'fill';

  /* ---------- 持久化 ---------- */
  const KEY = 'alshuati.v1';
  const DEFAULT_STATE = {
    settings: { theme: 'auto', scale: 1, dailyGoal: 20, shuffle: false, autoNext: false, examSubjective: false },
    records: {}, wrong: {}, favorites: [], notes: {}, mastery: {},
    history: [], daily: {}, practice: null, exam: null, lastExam: null,
    ui: { subject: 'algo', search: '', chapter: 'all', type: 'all', diff: 'all', status: 'all' }
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function loadState() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return clone(DEFAULT_STATE);
      const obj = JSON.parse(raw);
      const st = Object.assign(clone(DEFAULT_STATE), obj);
      st.settings = Object.assign(clone(DEFAULT_STATE.settings), obj.settings || {});
      st.ui = Object.assign(clone(DEFAULT_STATE.ui), obj.ui || {});
      return st;
    } catch (e) { console.warn('state load failed', e); return clone(DEFAULT_STATE); }
  }
  let S = loadState();
  if (!SUBJECTS.some(s => s.id === S.ui.subject)) S.ui.subject = SUBJECTS[0].id;
  rebuildData();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn('save failed', e); } }

  /* ---------- 图标 ---------- */
  const P = {
    home: '<path d="M3 10.7 12 3l9 7.7V20a1 1 0 0 1-1 1h-5.2v-6.4H9.2V21H4a1 1 0 0 1-1-1z"/>',
    library: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17.5H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.4 2"/>',
    wrong: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    settings: '<circle cx="12" cy="12" r="3.1"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.86l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.86-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.55 1.7 1.7 0 0 0-1.86.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.86 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.55-1.1 1.7 1.7 0 0 0-.34-1.86l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.86.34H9.1A1.7 1.7 0 0 0 10.1 3.1V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.86-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.86v.1a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.4-3.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 6.5"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    flame: '<path d="M12 3s5 4.5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 1-3.5S9 11 10 11c1.6 0 2-2 2-8z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
    arrow: '<path d="m9 6 6 6-6 6"/>',
    left: '<path d="m15 6-6 6 6 6"/>',
    download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    upload: '<path d="M12 15V3m0 0 4 4m-4-4L8 7"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    trash: '<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/>',
    note: '<path d="M5 4h14v11l-4 5H5z"/><path d="M15 20v-5h4M8 8h8M8 12h5"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20"/>',
    shuffle: '<path d="M16 3h5v5M21 3l-7 7M8 21H3v-5M3 21l7-7M21 16v5h-5M3 8V3h5M3 3l7 7"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 3 2 3H5"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
    zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    inbox: '<path d="M4 4h16v16H4z"/><path d="M4 14h4l2 3h4l2-3h4"/>'
  };
  const icon = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;

  /* ---------- 小组件 ---------- */
  function toast(msg, kind = '') {
    const root = $('#toastRoot');
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(() => el.remove(), 320); }, 2100);
  }

  let modalClose = null;
  function openModal({ title = '', body = '', foot = '', size = '', onMount = null, onClose = null }) {
    const root = $('#modalRoot');
    root.innerHTML = `<div class="modal-mask"><div class="modal ${size}" role="dialog" aria-modal="true"><div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" data-act="closeModal" aria-label="关闭">${icon('close')}</button></div><div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div></div>`;
    const mask = root.firstElementChild;
    mask.addEventListener('mousedown', e => { if (e.target === mask) closeModal(); });
    modalClose = closeModal;
    if (onMount) onMount(root);
    const f = root.querySelector('input, textarea, button.primary');
    if (f) setTimeout(() => f.focus(), 40);
  }
  function closeModal() { $('#modalRoot').innerHTML = ''; modalClose = null; }
  function confirmDialog(title, text, okText = '确定', danger = false) {
    return new Promise(resolve => {
      openModal({
        title, size: 'sm', body: `<p style="margin:0">${text}</p>`,
        foot: `<button class="btn ghost" data-act="closeModal">取消</button><button class="btn ${danger ? 'danger' : 'primary'}" id="confirmOk">${okText}</button>`,
        onMount(root) {
          root.querySelector('#confirmOk').addEventListener('click', () => { closeModal(); resolve(true); });
          root.addEventListener('click', e => { if (e.target.closest('[data-act="closeModal"]')) resolve(false); });
        }
      });
    });
  }

  /* ---------- 统计辅助 ---------- */
  function attemptedCount() { return QUESTIONS.filter(q => S.records[q.id]).length; }
  function accuracy() {
    let c = 0, w = 0;
    for (const q of QUESTIONS) {
      const r = S.records[q.id]; if (!r) continue;
      c += r.correct || 0; w += r.wrong || 0;
    }
    return (c + w) ? Math.round(c / (c + w) * 100) : 0;
  }
  function todayCount() { return S.daily[dateKey()] || 0; }
  function streak() {
    let n = 0; const d = new Date();
    if (!S.daily[dateKey(d)]) d.setDate(d.getDate() - 1);
    while (S.daily[dateKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function chapterDone(num) {
    return QUESTIONS.filter(q => q.chapter === num && S.records[q.id]).length;
  }
  function chapterTotal(num) { return QUESTIONS.filter(q => q.chapter === num).length; }
  function typeStats() {
    const out = {};
    for (const t of Object.keys(TYPE_META)) out[t] = { total: 0, done: 0, correct: 0, wrong: 0 };
    for (const q of QUESTIONS) {
      const o = out[q.type]; if (!o) continue; o.total++;
      const r = S.records[q.id]; if (r) { o.done++; o.correct += r.correct || 0; o.wrong += r.wrong || 0; }
    }
    return out;
  }

  /* ---------- 路由 ---------- */
  const ROUTES = new Set(['home', 'bank', 'practice', 'exam', 'wrong', 'favorites', 'stats', 'settings']);
  let currentRoute = 'home';
  let examTimer = null;
  let searchTimer = null;

  function parseHash() {
    const raw = (location.hash || '#/home').replace(/^#\/?/, '');
    const [name, ...rest] = raw.split('/');
    return { name: ROUTES.has(name) ? name : 'home', rest };
  }
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }

  function syncSubjectChrome() {
    const cur = currentSubject();
    const sel = $('#subjectSel');
    if (sel) sel.innerHTML = SUBJECTS.map(s => `<option value="${s.id}" title="${esc(s.name)}"${s.id === cur.id ? ' selected' : ''}>${esc(s.short)} ${SUBJECT_COUNTS[s.id] || 0} 题</option>`).join('');
    const bs = $('#brandSubject');
    if (bs) bs.textContent = cur.name;
    document.title = `${cur.name} · 多科刷题`;
  }

  function switchSubject(id) {
    const cur = currentSubject();
    if (id === cur.id) return;
    if (S.exam && Array.isArray(S.exam.ids) && S.exam.ids.length) {
      toast('考试进行中，请先交卷再切换科目'); syncSubjectChrome(); return;
    }
    const activePractice = S.practice && Array.isArray(S.practice.ids) && S.practice.index < S.practice.ids.length;
    const doSwitch = () => {
      if (S.practice) S.practice = null;
      S.ui.subject = id;
      S.ui.search = ''; S.ui.chapter = 'all'; S.ui.type = 'all'; S.ui.diff = 'all'; S.ui.status = 'all';
      const gs = $('#globalSearch'); if (gs) gs.value = '';
      save(); rebuildData(); syncSubjectChrome(); route();
      toast(`已切换到「${subjectDef(id).name}」`, 'ok');
    };
    if (activePractice) {
      confirmDialog('切换科目', '切换科目会结束当前未完成的练习，确定继续？', '切换').then(ok => { if (ok) doSwitch(); else syncSubjectChrome(); });
    } else doSwitch();
  }

  function route() {
    const { name, rest } = parseHash();
    if (examTimer) { clearInterval(examTimer); examTimer = null; }
    currentRoute = name;
    document.body.classList.remove('nav-open');
    const mroot = $('#modalRoot');
    if (mroot) mroot.innerHTML = '';
    $$('#nav a, #tabbar a').forEach(a => a.classList.toggle('active', a.dataset.nav === name));
    $('#navWrongBadge').textContent = wrongCount() || '';
    const view = $('#view');
    view.scrollTop = 0;
    window.scrollTo({ top: 0 });
    try {
      if (name === 'home') viewHome(view);
      else if (name === 'bank') viewBank(view);
      else if (name === 'practice') viewPractice(view, rest);
      else if (name === 'exam') viewExam(view, rest);
      else if (name === 'wrong') viewWrong(view);
      else if (name === 'favorites') viewFavorites(view);
      else if (name === 'stats') viewStats(view);
      else if (name === 'settings') viewSettings(view);
    } catch (e) {
      console.error(e);
      view.innerHTML = `<div class="empty"><h3>页面出错了</h3><p>${esc(e.message)}</p></div>`;
    }
    renderSidebarFoot();
    renderThemeIcon();
  }

  function renderSidebarFoot() {
    const goal = S.settings.dailyGoal || 20;
    const t = todayCount();
    $('#sidebarFoot').innerHTML = `<div>今日进度 <b>${Math.min(t, goal)}/${goal}</b></div><div>连续打卡 <b>${streak()}</b> 天</div>`;
  }
  function renderThemeIcon() {
    const dark = document.documentElement.dataset.theme === 'dark';
    $('#themeBtn').innerHTML = icon(dark ? 'sun' : 'moon');
    // swap icon markup inside sidebar nav links
    $$('#nav a .nav-ico').forEach(el => {
      const name = el.parentElement.dataset.nav;
      const map = { home: 'home', bank: 'library', practice: 'play', exam: 'clock', wrong: 'wrong', favorites: 'star', stats: 'chart', settings: 'settings' };
      el.innerHTML = icon(map[name] || 'home');
    });
    $$('#tabbar a').forEach(a => {
      const map = { home: 'home', bank: 'library', wrong: 'wrong', stats: 'chart', settings: 'settings' };
      a.querySelector('span').innerHTML = icon(map[a.dataset.nav] || 'home');
    });
    $('#menuBtn').innerHTML = icon('menu');
    document.querySelector('.search-pill > span').innerHTML = icon('search');
    $('#navWrongBadge').textContent = wrongCount() || '';
  }

  function applyTheme() {
    const t = S.settings.theme;
    let theme = t;
    if (t === 'auto') theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.setProperty('--scale', S.settings.scale || 1);
    renderThemeIcon();
  }

  /* ---------- 通用渲染 ---------- */
  function typeChip(t) { const m = TYPE_META[t] || { label: t, cls: 'plain' }; return `<span class="chip ${m.cls}">${m.label}</span>`; }
  function diffChip(d) { if (!d) return ''; return `<span class="chip ${DIFF_CLS[d] || 'plain'}">${esc(d)}</span>`; }
  function stateOf(id) {
    const r = S.records[id];
    if (S.favorites.includes(id)) return 'fav';
    if (S.wrong[id]) return 'bad';
    if (r) return r.lastCorrect ? 'ok' : 'bad';
    return 'none';
  }
  function stateDot(id) {
    const st = stateOf(id);
    if (st === 'ok') return `<span class="state-dot ok" title="已掌握">${icon('check')}</span>`;
    if (st === 'bad') return `<span class="state-dot bad" title="有错误">${icon('close')}</span>`;
    if (st === 'fav') return `<span class="state-dot fav" title="已收藏">${icon('star')}</span>`;
    return `<span class="state-dot none" title="未作答">·</span>`;
  }
  function stemText(q, max) {
    let t = (q.stem || '').replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();
    return max && t.length > max ? t.slice(0, max) + '…' : t;
  }
  function optionLabel(q) { return q.type === 'judge' ? ['正确', '错误'] : null; }

  /* ---------- 首页 ---------- */
  function viewHome(view) {
    $('#topbarTitle').textContent = '首页';
    const goal = S.settings.dailyGoal || 20;
    const t = todayCount();
    const pct = clamp(Math.round(t / goal * 100), 0, 100);
    const att = attemptedCount();
    const acc = accuracy();
    const stk = streak();
    const wrongN = wrongCount();
    const favN = favCount();
    const ringR = 46, circ = 2 * Math.PI * ringR, off = circ * (1 - pct / 100);
    const hasSession = S.practice && S.practice.ids && S.practice.index < S.practice.ids.length;
    const weak = CHAPTERS.map(c => {
      const recs = QUESTIONS.filter(q => q.chapter === c.num && S.records[q.id]);
      const cw = sum(recs.map(q => (S.records[q.id].correct || 0) + (S.records[q.id].wrong || 0)));
      const cc = sum(recs.map(q => S.records[q.id].correct || 0));
      return { ...c, cnt: recs.length, acc: cw ? Math.round(cc / cw * 100) : null };
    }).sort((a, b) => (a.acc == null ? 101 : a.acc) - (b.acc == null ? 101 : b.acc));

    const history = S.history.slice(-5).reverse();
    view.innerHTML = `
      <div class="page-head">
        <div>
          <h1>${greeting()}，同学 👋</h1>
          <p>${new Date().getMonth() + 1} 月 ${new Date().getDate()} 日 · 今日已刷 ${t} 题${stk ? `，连续打卡 ${stk} 天` : ''}</p>
        </div>
        <div class="head-actions">
          <button class="btn ghost" data-act="go" data-href="#/stats">${icon('chart')}学习统计</button>
        </div>
      </div>

      <div class="dash-grid">
        <div class="hero">
          <div class="hero-copy">
            <div class="eyebrow">PRACTICE · ${esc(currentSubject().short)}</div>
            <h2>${hasSession ? '继续上次的练习' : '今天也来刷几道题'}</h2>
            <p>${hasSession ? `已进行到第 ${S.practice.index + 1} / ${S.practice.ids.length} 题，继续保持节奏。` : `题库覆盖 ${CHAPTERS.length} 个章节 · ${QUESTIONS.length} 道题目，边刷边记，稳扎稳打。`}</p>
            <div class="hero-actions">
              <button class="btn solid" data-act="${hasSession ? 'resumePractice' : 'startRandom'}">${icon('play')}${hasSession ? '继续练习' : '开始练习'}</button>
              <button class="btn" data-act="go" data-href="#/exam">${icon('clock')}模拟考试</button>
              <button class="btn" data-act="go" data-href="#/wrong">${icon('wrong')}错题本${wrongN ? ` (${wrongN})` : ''}</button>
            </div>
          </div>
          <div class="ring-wrap">
            <svg class="ring" width="118" height="118" viewBox="0 0 118 118">
              <circle class="track" cx="59" cy="59" r="${ringR}" fill="none" stroke-width="9"/>
              <circle class="bar" cx="59" cy="59" r="${ringR}" fill="none" stroke-width="9" stroke-dasharray="${circ}" stroke-dashoffset="${off}"/>
            </svg>
            <div class="ring-center"><b>${pct}%</b><span>今日目标</span></div>
          </div>
        </div>

        <div class="card pad">
          <div class="section-title">${icon('zap')} 快捷入口</div>
          <div class="quick-list">
            <a class="quick-item" href="#/bank"><span class="q-ico">${icon('library')}</span><div class="q-txt"><b>刷题库</b><span>按章节 / 题型 / 难度筛选</span></div><span class="arrow">${icon('arrow')}</span></a>
            <a class="quick-item" href="#/wrong"><span class="q-ico">${icon('wrong')}</span><div class="q-txt"><b>重练错题</b><span>${wrongN ? `还有 ${wrongN} 道错题待突破` : '暂无错题，保持住'}</span></div><span class="arrow">${icon('arrow')}</span></a>
            <a class="quick-item" href="#/favorites"><span class="q-ico">${icon('star')}</span><div class="q-txt"><b>我的收藏</b><span>${favN ? `${favN} 道收藏题目` : '收藏重点题目，随时回看'}</span></div><span class="arrow">${icon('arrow')}</span></a>
            <a class="quick-item" href="#/stats"><span class="q-ico">${icon('chart')}</span><div class="q-txt"><b>学习统计</b><span>章节正确率与刷题趋势</span></div><span class="arrow">${icon('arrow')}</span></a>
          </div>
        </div>
      </div>

      <div class="stat-row">
        <div class="stat"><div class="k">${icon('library')}题库总量</div><div class="v">${QUESTIONS.length}<small>道</small></div><div class="d">${CHAPTERS.length} 个章节 · ${['single','multi','judge','fill','short','algo'].filter(t => QUESTIONS.some(q => q.type === t)).length} 种题型</div></div>
        <div class="stat"><div class="k">${icon('target')}已练习</div><div class="v">${att}<small>道</small></div><div class="d">${Math.round(att / QUESTIONS.length * 100)}% 题库覆盖</div></div>
        <div class="stat"><div class="k">${icon('check')}总正确率</div><div class="v">${acc}<small>%</small></div><div class="d ${acc >= 80 ? 'up' : ''}">${acc >= 80 ? '状态不错，继续加油' : '稳扎稳打，及时复盘'}</div></div>
        <div class="stat"><div class="k">${icon('flame')}连续打卡</div><div class="v">${stk}<small>天</small></div><div class="d">${t >= goal ? '今日目标已达成 🎉' : `今日还差 ${Math.max(0, goal - t)} 题达标`}</div></div>
      </div>

      <div class="two-col">
        <div class="card pad">
          <div class="section-title">章节进度 <span class="sub">点击进入题库</span></div>
          <div class="chapter-list">
            ${CHAPTERS.map(c => {
              const done = chapterDone(c.num), total = chapterTotal(c.num), p = total ? Math.round(done / total * 100) : 0;
              return `<a class="chapter-item" href="#/bank?chapter=${c.num}">
                <span class="num">${pad2(c.num)}</span>
                <div class="meta"><div class="t"><span style="color:var(--text-2);font-weight:600">第${c.num}章 ${esc(c.name)}</span><span>${done}/${total}</span></div>
                <div class="progress"><i style="width:${p}%"></i></div></div>
              </a>`;
            }).join('')}
          </div>
        </div>

        <div class="card pad">
          <div class="section-title">最近记录 <span class="sub">近 5 次</span></div>
          ${history.length ? `<div class="history-list">${history.map(h => `
            <div class="history-row">
              <span class="dot" style="background:${h.mode === 'exam' ? 'var(--warning)' : 'var(--primary)'}"></span>
              <div><div class="h-mode">${h.mode === 'exam' ? '模拟考试' : '练习模式'}</div><div class="h-meta">${fmtDate(h.ts)} · ${h.total} 题 · 用时 ${fmtDur(h.duration)}</div></div>
              <div class="h-score">${h.correct}/${h.total}</div>
            </div>`).join('')}</div>` : `<div class="empty" style="padding:30px 10px"><div class="empty-ico">${icon('inbox')}</div><h3>还没有练习记录</h3><p>从练习或模拟考试开始你的第一次刷题吧。</p></div>`}
          ${weak[0] && weak[0].acc != null ? `<div style="margin-top:12px;padding:12px;border-radius:11px;background:var(--panel-2);font-size:12.5px;color:var(--muted)">
            ${icon('bulb')} 建议优先复习「第${weak[0].num}章 ${esc(weak[0].name)}」，当前正确率 ${weak[0].acc}%。
          </div>` : ''}
        </div>
      </div>
    `;
  }
  function greeting() {
    const h = new Date().getHours();
    if (h < 6) return '夜深了';
    if (h < 11) return '早上好';
    if (h < 14) return '中午好';
    if (h < 18) return '下午好';
    return '晚上好';
  }

  /* ---------- 题库 ---------- */
  function filteredQuestions() {
    const f = S.ui;
    const kw = (f.search || '').trim().toLowerCase();
    return QUESTIONS.filter(q => {
      if (f.chapter !== 'all' && String(q.chapter) !== String(f.chapter)) return false;
      if (f.type !== 'all' && q.type !== f.type) return false;
      if (f.diff !== 'all' && q.difficulty !== f.diff) return false;
      if (f.status !== 'all') {
        const st = stateOf(q.id);
        if (f.status === 'todo' && (S.records[q.id] || S.wrong[q.id])) return false;
        if (f.status === 'done' && !S.records[q.id]) return false;
        if (f.status === 'wrong' && !S.wrong[q.id]) return false;
        if (f.status === 'fav' && !S.favorites.includes(q.id)) return false;
      }
      if (kw) {
        const hay = (q.stem + ' ' + q.knowledge + ' ' + q.options.map(o => o.text).join(' ') + ' ' + (q.explanation || '')).toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  let bankPage = 1;
  function viewBank(view) {
    $('#topbarTitle').textContent = '题库';
    const f = S.ui;
    const list = filteredQuestions();
    const per = 15;
    const pages = Math.max(1, Math.ceil(list.length / per));
    bankPage = clamp(bankPage, 1, pages);
    const rows = list.slice((bankPage - 1) * per, bankPage * per);
    view.innerHTML = `
      <div class="page-head">
        <div><h1>题库</h1><p>共 ${QUESTIONS.length} 道题 · 当前筛选 ${list.length} 道</p></div>
        <div class="head-actions">
          <button class="btn ghost" data-act="startFiltered">${icon('shuffle')}随机练习</button>
          <button class="btn primary" data-act="startFilteredSeq">${icon('play')}开始练习</button>
        </div>
      </div>
      <div class="filters">
        <select class="select" data-filter="chapter">
          <option value="all">全部章节</option>
          ${CHAPTERS.map(c => `<option value="${c.num}" ${String(f.chapter) === String(c.num) ? 'selected' : ''}>第${c.num}章 ${esc(c.name)}</option>`).join('')}
        </select>
        <select class="select" data-filter="type">
          <option value="all">全部题型</option>
          ${subjectTypes().map(k => `<option value="${k}" ${f.type === k ? 'selected' : ''}>${TYPE_META[k].label}题</option>`).join('')}
        </select>
        <select class="select" data-filter="diff">
          <option value="all">全部难度</option>
          ${DIFFS.map(d => `<option value="${d}" ${f.diff === d ? 'selected' : ''}>${d}</option>`).join('')}
        </select>
        <select class="select" data-filter="status">
          <option value="all">全部状态</option>
          <option value="todo" ${f.status === 'todo' ? 'selected' : ''}>未作答</option>
          <option value="wrong" ${f.status === 'wrong' ? 'selected' : ''}>错题</option>
          <option value="fav" ${f.status === 'fav' ? 'selected' : ''}>已收藏</option>
          <option value="done" ${f.status === 'done' ? 'selected' : ''}>已作答</option>
        </select>
        <span class="spacer"></span>
        <span class="count">${list.length} 道</span>
        <button class="btn sm ghost" data-act="resetFilters">重置</button>
      </div>
      <div class="q-list">
        ${rows.length ? rows.map(q => `
          <div class="q-row" data-act="openQuestion" data-id="${q.id}">
            <div class="q-main">
              <div class="q-top">
                <span class="q-id">${q.id.toUpperCase()}</span>
                ${typeChip(q.type)} ${diffChip(q.difficulty)}
                ${S.favorites.includes(q.id) ? `<span class="chip ai">${icon('star')}收藏</span>` : ''}
              </div>
              <div class="q-stem">${esc(stemText(q, 110))}</div>
              <div class="q-bottom">
                <span>第${q.chapter}章 ${esc(q.chapterShort || q.chapterName)}</span>
                ${q.knowledge ? `<span class="kp">${icon('bulb')}${esc(q.knowledge)}</span>` : ''}
              </div>
            </div>
            <div class="q-state">${stateDot(q.id)}</div>
          </div>`).join('') : emptyBlock('没有符合条件的题目', '换个筛选条件试试，或点击「重置」。')}
      </div>
      ${pages > 1 ? pager(bankPage, pages, list.length) : ''}
    `;
    view.querySelectorAll('[data-filter]').forEach(sel => sel.addEventListener('change', () => {
      S.ui[sel.dataset.filter] = sel.value; bankPage = 1; save(); viewBank(view);
    }));
  }
  function pager(page, pages, total) {
    const btn = (p, label = p, cls = '') => `<button class="${cls} ${p === page ? 'active' : ''}" data-act="page" data-page="${p}" ${p < 1 || p > pages ? 'disabled' : ''}>${label}</button>`;
    const items = [];
    items.push(btn(page - 1, icon('left'), 'nav'));
    const set = new Set([1, pages, page - 1, page, page + 1]);
    const nums = [...set].filter(p => p >= 1 && p <= pages).sort((a, b) => a - b);
    let prev = 0;
    for (const p of nums) { if (p - prev > 1) items.push('<span class="ellipsis">…</span>'); items.push(btn(p)); prev = p; }
    items.push(btn(page + 1, icon('arrow'), 'nav'));
    return `<div class="pager" data-total="${total}">${items.join('')}</div>`;
  }
  function emptyBlock(title, text, ico = 'inbox') {
    return `<div class="empty"><div class="empty-ico">${icon(ico)}</div><h3>${esc(title)}</h3><p>${esc(text)}</p></div>`;
  }

  function openQuestionModal(id) {
    const q = BY_ID.get(id); if (!q) return;
    const fav = S.favorites.includes(q.id);
    const note = S.notes[q.id] || '';
    const st = stateOf(q.id);
    openModal({
      title: `${q.id.toUpperCase()} · 第${q.chapter}章 ${q.chapterShort || ''}`,
      body: `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${typeChip(q.type)} ${diffChip(q.difficulty)} ${q.knowledge ? `<span class="chip plain">${icon('bulb')}${esc(q.knowledge)}</span>` : ''} ${st === 'bad' ? '<span class="chip hard">错题</span>' : ''}</div>
        <div class="detail-stem">${renderStem(q)}</div>
        ${renderOptionsStatic(q)}
        ${renderAnswer(q, true)}
        ${note ? `<div style="margin-top:12px;font-size:12.5px;color:var(--muted)">${icon('note')} 笔记：${esc(note)}</div>` : ''}
      `,
      foot: `
        <button class="btn ghost" data-act="toggleFav" data-id="${q.id}">${icon('star')}${fav ? '取消收藏' : '收藏'}</button>
        <button class="btn ghost" data-act="editNote" data-id="${q.id}">${icon('edit')}笔记</button>
        <button class="btn primary" data-act="practiceOne" data-id="${q.id}">${icon('play')}练这道题</button>
      `
    });
  }

  function renderStem(q) {
    let text = q.stem || '';
    if (q.type === 'algo') {
      let html = `<p style="margin:0 0 10px">${esc(text)}</p>`;
      const block = (label, val) => val ? `<div style="margin-top:10px"><div class="lbl" style="font-size:12px;color:var(--muted);margin-bottom:3px">${label}</div><div style="white-space:pre-wrap">${esc(val)}</div></div>` : '';
      html += block('输入格式', q.inputFormat);
      html += block('输出格式', q.outputFormat);
      if (q.samples && q.samples.length) {
        html += `<div style="margin-top:12px"><div class="lbl" style="font-size:12px;color:var(--muted);margin-bottom:5px">样例</div>${q.samples.map(s => `
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
            <div class="code-block" style="margin:0"><div style="font-size:10.5px;color:#8b95ad;margin-bottom:4px">输入 ${s.idx || ''}</div>${esc(s.input || '')}</div>
            <div class="code-block" style="margin:0"><div style="font-size:10.5px;color:#8b95ad;margin-bottom:4px">输出 ${s.idx || ''}</div>${esc(s.output || '')}</div>
          </div>${s.note ? `<div style="font-size:12px;color:var(--muted);margin-bottom:8px">说明：${esc(s.note)}</div>` : ''}`).join('')}</div>`;
      }
      if (!q.inputFormat && !q.outputFormat && !(q.samples && q.samples.length)) {
        html += `<div style="margin-top:12px;font-size:12.5px;color:var(--muted);display:flex;gap:6px;align-items:flex-start;line-height:1.55"><span style="flex:0 0 auto;margin-top:1px">${icon('bulb')}</span><span>本题原始题库未提供输入 / 输出格式与样例，参考答案按题意编写，接口参数以题目描述为准。</span></div>`;
      }
      return html;
    }
    if (q.code) {
      return `<p style="margin:0 0 10px">${esc(text)}</p>
        <div class="code-head"><span class="t">${icon('book')} 程序代码</span><button class="code-copy" data-act="copyCode">复制代码</button></div>
        <pre class="code-block" data-code>${esc(q.code)}</pre>`;
    }
    const codey = hasBlanks(q) && /【\d+】/.test(text) && /[;{}]/.test(text);
    if (codey) {
      return `<div class="code-block" style="white-space:pre">${esc(text).replace(/【(\d+)】/g, '<span style="color:#fbbf24;font-weight:700">【$1】</span>')}</div>`;
    }
    return `<div style="white-space:pre-wrap">${esc(text).replace(/【(\d+)】/g, '<b style="color:var(--primary)">【$1】</b>')}</div>`;
  }
  function renderOptionsStatic(q) {
    if (!q.options || !q.options.length) return q.type === 'judge' ? `<div style="margin-top:12px;color:var(--muted);font-size:13px">判断题：正确 / 错误</div>` : '';
    return `<div style="margin-top:14px;display:flex;flex-direction:column;gap:8px">${q.options.map(o => `
      <div style="display:flex;gap:10px;font-size:14px;color:var(--text-2)">
        <b style="flex:0 0 22px;color:var(--muted)">${o.key}</b><span style="white-space:pre-wrap">${esc(o.text)}</span>
      </div>`).join('')}</div>`;
  }
  function renderAnswer(q, inline = false) {
    if (!q.answer && q.type !== 'algo') return `<div class="answer-block"><div class="ab-head">参考答案</div><div class="ab-body" style="color:var(--muted)">暂无参考答案</div></div>`;
    if (q.type === 'algo') {
      return `<div style="margin-top:16px">
        ${q.idea ? `<div class="answer-block"><div class="ab-head">${icon('bulb')} 解题思路 ${q.answerSource === 'ai' ? '<span class="chip ai" style="margin-left:auto">AI 参考答案</span>' : ''}</div><div class="ab-body">${esc(q.idea)}</div></div>` : ''}
        ${q.answer ? `<div class="code-head"><span class="t">${icon('book')} 参考代码 <span class="chip ${q.answerSource === 'ai' ? 'ai' : 'plain'}">${q.answerSource === 'ai' ? 'AI 生成 · 仅供参考' : '官方答案'}</span></span><button class="code-copy" data-act="copyCode">复制代码</button></div><pre class="code-block" data-code>${esc(q.answer)}</pre>` : ''}
        ${q.complexity ? `<div style="font-size:12.5px;color:var(--muted)">${icon('clock')} 复杂度：${esc(q.complexity)}</div>` : ''}
        ${q.explanation ? `<div style="margin-top:10px;font-size:13.5px;line-height:1.7;color:var(--text-2)">${esc(q.explanation)}</div>` : ''}
      </div>`;
    }
    let ans = q.answer;
    if (q.type === 'fill' && q.blanks && q.blanks.length) ans = q.blanks.map((b, i) => `第${i + 1}空：${b}`).join('\n');
    if (q.type === 'judge') ans = q.answer;
    return `<div class="answer-block"><div class="ab-head">参考答案 <span class="spacer"></span></div><div class="ab-body"><b>${esc(ans)}</b>${q.explanation ? `<div style="margin-top:8px;font-size:13px;color:var(--text-2)"><span style="color:var(--muted)">解析：</span>${esc(q.explanation)}</div>` : ''}</div></div>`;
  }

  /* ---------- 练习 ---------- */
  function startPractice(ids, mode = 'seq', title = '练习') {
    if (S.exam && S.exam.active) { toast('考试进行中，请先交卷再练习'); return; }
    if (!ids.length) { toast('没有可练习的题目'); return; }
    S.practice = { ids, index: 0, mode, title, answers: {}, startedAt: Date.now(), order: mode, subject: currentSubject().id };
    save();
    go('#/practice');
  }

  function practiceQ() {
    const p = S.practice;
    if (!p) return null;
    return BY_ID.get(p.ids[p.index]) || null;
  }
  function practiceState(qid) {
    const p = S.practice; if (!p) return {};
    if (!p.answers[qid]) p.answers[qid] = { pending: null, value: null, graded: false, correct: null, revealed: false, rated: null };
    return p.answers[qid];
  }

  function viewPractice(view, rest) {
    let p = S.practice;
    if (!p || !p.ids || !p.ids.length) { practiceStarter(view); return; }
    if (p.index >= p.ids.length) { practiceDone(view); return; }
    $('#topbarTitle').textContent = p.mode === 'wrong' ? '错题重练' : p.mode === 'fav' ? '收藏练习' : '练习';
    const q = practiceQ(); if (!q) { S.practice = null; save(); practiceStarter(view); return; }
    const st = practiceState(q.id);
    const fav = S.favorites.includes(q.id);
    const answered = st.graded;
    const typing = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
    const isSub = isSubjective(q);

    view.innerHTML = `
      <div class="practice-wrap">
        <div class="practice-top">
          <a class="btn sm ghost" href="#/home">${icon('left')}返回</a>
          <div class="p-title">${esc(p.title || '练习')}</div>
          <div class="p-progress"><div class="progress"><i style="width:${Math.round((p.index) / p.ids.length * 100)}%"></i></div><span>${p.index + 1}/${p.ids.length}</span></div>
          <div class="p-tools">
            <button class="p-tool ${fav ? 'on' : ''}" data-act="toggleFav" data-id="${q.id}" title="收藏">${icon('star')}</button>
            <button class="p-tool" data-act="editNote" data-id="${q.id}" title="笔记">${icon('note')}</button>
            <button class="p-tool" data-act="quitPractice" title="结束本轮">${icon('close')}</button>
          </div>
        </div>

        <div class="q-card">
          <div class="q-card-head">
            <span class="q-no">${q.id.toUpperCase()}</span>
            ${typeChip(q.type)} ${diffChip(q.difficulty)}
            <span class="chip plain">第${q.chapter}章 ${esc(q.chapterShort || '')}</span>
            ${q.knowledge ? `<span class="chip plain">${icon('bulb')}${esc(q.knowledge)}</span>` : ''}
            ${q.answerSource === 'ai' ? '<span class="chip ai">AI 参考答案</span>' : ''}
          </div>
          <div class="q-card-body">
            <div class="q-stem">${renderStem(q)}</div>
            ${renderInputs(q, st)}
            ${(answered || st.revealed) ? renderFeedback(q, st) : ''}
          </div>
        </div>

        <div class="practice-foot">
          <button class="btn ghost" data-act="prevQ" ${p.index === 0 ? 'disabled' : ''}>${icon('left')}上一题</button>
          ${qaFooter(q, st)}
          <span class="spacer"></span>
          <span class="kbd-hint">
            ${q.type === 'single' || q.type === 'multi' ? '<span>按 <b class="kbd">A</b>-<b class="kbd">D</b> 选择</span>' : ''}
            <span><b class="kbd">Enter</b> ${answered ? '下一题' : '提交'}</span>
            <span><b class="kbd">←</b> <b class="kbd">→</b> 切题</span>
          </span>
        </div>
      </div>
    `;
    bindPractice(q, st);
  }

  function qaFooter(q, st) {
    if (isSubjective(q)) {
      return st.revealed
        ? `<button class="btn primary" data-act="nextQ">${icon('arrow')}下一题</button>`
        : `<button class="btn primary" data-act="revealAnswer">${icon('bulb')}查看参考答案</button>`;
    }
    return st.graded
      ? `<button class="btn primary" data-act="nextQ">${icon('arrow')}${S.practice.index === S.practice.ids.length - 1 ? '完成本轮' : '下一题'}</button>`
      : `<button class="btn primary" data-act="submitAnswer" id="submitAnswer">${icon('check')}提交答案</button>`;
  }

  function renderInputs(q, st) {
    const disabled = st.graded ? 'disabled' : '';
    if (q.type === 'single') {
      return `<div class="options">${q.options.map(o => {
        const sel = st.pending === o.key || st.value === o.key;
        let cls = '';
        if (st.graded) {
          if (o.key === q.answer) cls = 'correct';
          else if ((st.value === o.key) && !st.correct) cls = 'wrong';
        } else if (sel) cls = 'selected';
        return `<button class="option ${cls} ${st.graded ? 'disabled' : ''}" data-act="pickOpt" data-key="${o.key}">
          <span class="ok-key">${o.key}</span><span class="opt-text">${esc(o.text)}</span>
          ${st.graded && o.key === q.answer ? '<span class="opt-mark">正确答案</span>' : ''}
        </button>`;
      }).join('')}</div>`;
    }
    if (q.type === 'multi') {
      const sel = (st.pending || st.value || '').split('');
      return `<div class="options">${q.options.map(o => {
        const on = sel.includes(o.key);
        let cls = on ? 'selected' : '';
        if (st.graded) {
          const right = q.answer.includes(o.key);
          if (right) cls = 'correct';
          else if (on) cls = 'wrong';
        }
        return `<button class="option ${cls} ${st.graded ? 'disabled' : ''}" data-act="pickOpt" data-key="${o.key}">
          <span class="ok-key">${o.key}</span><span class="opt-text">${esc(o.text)}</span>
          ${st.graded && q.answer.includes(o.key) ? '<span class="opt-mark">正确</span>' : ''}
        </button>`;
      }).join('')}</div>`;
    }
    if (q.type === 'judge') {
      return `<div class="judge-row">
        ${['正确', '错误'].map(v => {
          let cls = st.pending === v || st.value === v ? 'selected' : '';
          if (st.graded) { if (v === q.answer) cls = 'correct'; else if (st.value === v && !st.correct) cls = 'wrong'; }
          return `<button class="option ${cls} ${st.graded ? 'disabled' : ''}" data-act="pickOpt" data-key="${v}" style="justify-content:center;font-size:16px;font-weight:600">
            <span class="ok-key" style="flex-basis:28px;width:28px">${icon(v === '正确' ? 'check' : 'close')}</span>${v}
          </button>`;
        }).join('')}
      </div>`;
    }
    if (q.type === 'fill') {
      const n = Math.max((q.blanks || []).length, q.blankCount || 0) || 1;
      const vals = Array.isArray(st.value) ? st.value : (st.value ? [st.value] : []);
      return `<div class="fill-row">${Array.from({ length: n }, (_, i) => {
        const v = vals[i] || '';
        let cls = '';
        if (st.graded) cls = st.detail && st.detail[i] ? 'ok' : 'bad';
        return `<div class="fill-item ${cls}"><span class="idx">空${i + 1}</span><input data-fill="${i}" value="${esc(v)}" placeholder="请输入答案" ${st.graded ? 'disabled' : ''} autocomplete="off"><span class="mark ${st.graded ? (st.detail[i] ? 'ok' : 'bad') : ''}">${st.graded ? (st.detail[i] ? '✓' : '✗') : ''}</span></div>`;
      }).join('')}</div>`;
    }
    if (isSubjective(q)) {
      return `<div class="subj-area"><label>先自己想一想，写下思路（可选）</label><textarea id="subjInput" placeholder="在这里写下你的解题思路…">${esc(st.draft || '')}</textarea></div>`;
    }
    return '';
  }

  function renderFeedback(q, st) {
    if (isSubjective(q)) {
      return `<div class="feedback neutral">
        <div class="fb-head">${icon('bulb')} 参考解答</div>
        ${renderAnswer(q)}
        <div class="rate-row">
          <span class="lbl">自评掌握程度：</span>
          <button class="btn sm ${st.rated === 'know' ? 'soft active' : 'ghost'}" data-act="rate" data-val="know">掌握</button>
          <button class="btn sm ${st.rated === 'vague' ? 'soft active' : 'ghost'}" data-act="rate" data-val="vague">模糊</button>
          <button class="btn sm ${st.rated === 'no' ? 'soft active' : 'ghost'}" data-act="rate" data-val="no">不会</button>
        </div>
      </div>`;
    }
    const ok = !!st.correct;
    const correctText = q.type === 'fill'
      ? (q.blanks || []).map((b, i) => `第${i + 1}空：${b}`).join('　')
      : (q.type === 'multi' ? q.answer.split('').join('') : q.answer);
    return `<div class="feedback ${ok ? 'ok' : 'bad'}">
      <div class="fb-head">${ok ? icon('check') + ' 回答正确' : icon('close') + ' 回答错误'}</div>
      <div class="fb-ans">正确答案：<b>${esc(correctText)}</b>${!ok && st.value ? `　你的答案：<b>${esc(Array.isArray(st.value) ? st.value.join(' / ') : st.value)}</b>` : ''}</div>
      <div class="fb-expl ${q.explanation ? '' : 'no-expl'}">${q.explanation ? esc(q.explanation) : '暂无解析，可参考上方知识点与教材。'}</div>
    </div>`;
  }

  function bindPractice(q, st) {
    const view = $('#view');
    // fill inputs live save
    view.querySelectorAll('[data-fill]').forEach(inp => {
      inp.addEventListener('input', () => {
        const idx = +inp.dataset.fill;
        if (!Array.isArray(st.pending)) st.pending = [];
        st.pending[idx] = inp.value;
        save();
      });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submitPractice(q, st); } });
    });
    const subj = view.querySelector('#subjInput');
    if (subj) subj.addEventListener('input', () => { st.draft = subj.value; save(); });
  }

  function submitPractice(q, st) {
    const p = S.practice; if (!p || st.graded) return;
    let value = st.pending, correct = false, detail = null;
    if (q.type === 'single' || q.type === 'judge') {
      if (!value) { toast('请选择一个答案'); return; }
      correct = String(value) === String(q.answer);
    } else if (q.type === 'multi') {
      const letters = String(st.pending || '').split('').sort().join('');
      if (!letters) { toast('请至少选择一个选项'); return; }
      correct = letters === q.answer.split('').sort().join('');
      value = letters;
    } else if (q.type === 'fill') {
      const n = Math.max((q.blanks || []).length, q.blankCount || 0) || 1;
      value = Array.from({ length: n }, (_, i) => (st.pending && st.pending[i]) || '');
      if (!value.some(v => String(v).trim())) { toast('请填写答案'); return; }
      detail = value.map((v, i) => fillMatch(v, (q.blanks || [])[i] || ''));
      correct = detail.every(Boolean);
    } else if (isSubjective(q)) {
      return;
    }
    st.value = value; st.correct = correct; st.graded = true; st.detail = detail; st.answeredAt = Date.now();
    if (!correct && q.type === 'fill') st.value = value;
    recordAnswer(q, correct);
    save();
    if (S.settings.autoNext && correct) setTimeout(() => nextPractice(), 650);
    route();
  }

  function revealPractice(q, st) {
    st.revealed = true; save(); route();
  }

  function recordAnswer(q, correct) {
    const r = S.records[q.id] || (S.records[q.id] = { seen: 0, correct: 0, wrong: 0, last: 0, lastCorrect: false });
    r.seen = (r.seen || 0) + 1;
    if (correct) r.correct = (r.correct || 0) + 1; else r.wrong = (r.wrong || 0) + 1;
    r.last = Date.now(); r.lastCorrect = correct;
    if (correct) { delete S.wrong[q.id]; }
    else {
      const w = S.wrong[q.id] || { count: 0, last: 0 };
      w.count++; w.last = Date.now(); S.wrong[q.id] = w;
    }
    S.daily[dateKey()] = (S.daily[dateKey()] || 0) + 1;
    const p = S.practice;
    if (p && p.ids.includes(q.id) && correct) {
      // remove from wrong practice automatically through recordAnswer delete above
    }
    save();
  }

  function nextPractice() {
    const p = S.practice; if (!p) return;
    if (p.index >= p.ids.length - 1) {
      S.practice.index = p.ids.length;
      closePracticeSession(true);
      return;
    }
    p.index++; save(); route();
  }
  function prevPractice() { const p = S.practice; if (!p || p.index === 0) return; p.index--; save(); route(); }

  function closePracticeSession(finished) {
    const p = S.practice;
    if (!p) return;
    let correct = 0, answered = 0;
    for (const qid of p.ids) {
      const a = p.answers[qid];
      if (a && a.graded) { answered++; if (a.correct) correct++; }
      else if (a && a.rated) { answered++; if (a.rated === 'know') correct++; }
    }
    if (answered > 0) {
      S.history.push({ ts: Date.now(), mode: 'practice', total: answered, correct, duration: Date.now() - p.startedAt, title: p.title, subject: p.subject || currentSubject().id });
      if (S.history.length > 200) S.history = S.history.slice(-200);
    }
    S.practice = null; save();
    if (finished) showPracticeSummary(answered, correct);
    else go('#/home');
  }

  function showPracticeSummary(total, correct) {
    const pct = total ? Math.round(correct / total * 100) : 0;
    go('#/practice');
    setTimeout(() => {
      openModal({
        title: '本轮练习完成',
        body: `<div style="text-align:center;padding:8px 0 14px">
          <div style="font-size:44px;font-weight:800;letter-spacing:-2px;color:${pct >= 80 ? 'var(--success)' : pct >= 60 ? 'var(--warning)' : 'var(--danger)'}">${pct}%</div>
          <div style="color:var(--muted);font-size:13px">正确率 · 作答 ${total} 题，答对 ${correct} 题</div>
        </div>`,
        foot: `<button class="btn ghost" data-act="go" data-href="#/wrong">${icon('wrong')}查看错题</button><button class="btn ghost" data-act="closeModal">返回首页</button><button class="btn primary" data-act="startRandom">${icon('play')}再练一轮</button>`
      });
    }, 60);
  }

  function practiceStarter(view) {
    $('#topbarTitle').textContent = '练习';
    view.innerHTML = `
      <div class="page-head"><div><h1>开始练习</h1><p>选择范围与题量，开启一轮刷题</p></div></div>
      <div class="exam-setup">
        <div class="card pad">
          <div class="section-title">${icon('play')} 练习设置</div>
          <div class="setup-grid">
            <div class="field">
              <label>章节范围</label>
              <select class="select" id="psChapter">
                <option value="all">全部章节</option>
                ${CHAPTERS.map(c => `<option value="${c.num}">第${c.num}章 ${esc(c.name)}（${c.total}）</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>题型</label>
              <select class="select" id="psType">
                <option value="all">全部题型</option>
                ${subjectTypes().map(k => `<option value="${k}">${TYPE_META[k].label}题</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>题量</label>
              <div class="seg" id="psCount">
                ${[10, 20, 30, 50].map((n, i) => `<button data-n="${n}" class="${i === 1 ? 'on' : ''}">${n} 题</button>`).join('')}
                <button data-n="0" >全部</button>
              </div>
            </div>
            <div class="field">
              <label>顺序</label>
              <div class="seg" id="psOrder">
                <button data-v="seq" class="on">顺序</button>
                <button data-v="random">随机</button>
              </div>
            </div>
          </div>
          <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">
            <button class="btn primary lg" data-act="startCustomPractice">${icon('play')}开始练习</button>
            <button class="btn ghost lg" data-act="startRandom">${icon('shuffle')}快速随机 20 题</button>
          </div>
        </div>
        <div class="card pad" style="margin-top:16px">
          <div class="section-title">${icon('bulb')} 练习说明</div>
          <div class="about-list">
            · 单选题、判断题点击选项后「提交答案」立即判分；多选题选择全部答案后提交。<br>
            · 填空题按空分别填写，系统忽略空格、大小写与全角半角差异。<br>
            · 简答题与算法设计题可先写思路，再查看参考答案并做「掌握 / 模糊 / 不会」自评。<br>
            · 错题会自动进入错题本；在错题本中答对即可移除。
          </div>
        </div>
      </div>
    `;
  }

  /* ---------- 考试 ---------- */
  function viewExam(view, rest) {
    $('#topbarTitle').textContent = '模拟考试';
    if (rest[0] === 'result') { examResult(view, rest[1]); return; }
    if (S.exam && S.exam.active) { examRunning(view); return; }
    examSetup(view);
  }

  function examSetup(view) {
    view.innerHTML = `
      <div class="page-head"><div><h1>模拟考试</h1><p>限时作答，交卷后统一判分并生成成绩报告</p></div></div>
      <div class="exam-setup">
        <div class="card pad">
          <div class="section-title">${icon('clock')} 考试设置</div>
          <div class="setup-grid">
            <div class="field">
              <label>考试范围</label>
              <select class="select" id="exChapter">
                <option value="all">全部章节</option>
                ${CHAPTERS.map(c => `<option value="${c.num}">第${c.num}章 ${esc(c.name)}（${c.total}）</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>题目数量</label>
              <div class="seg" id="exCount">
                ${[10, 20, 30, 50].map((n, i) => `<button data-n="${n}" class="${i === 1 ? 'on' : ''}">${n} 题</button>`).join('')}
              </div>
            </div>
            <div class="field">
              <label>考试时长</label>
              <div class="seg" id="exTime">
                ${[[10, '10 分钟'], [20, '20 分钟'], [30, '30 分钟'], [60, '60 分钟']].map(([n, l], i) => `<button data-n="${n}" class="${i === 2 ? 'on' : ''}">${l}</button>`).join('')}
              </div>
            </div>
            <div class="field">
              <label>包含题型</label>
              <div class="check-row">
                ${subjectTypes().map((k, i) => `<label class="check"><input type="checkbox" data-type="${k}" ${i < 4 ? 'checked' : ''}>${TYPE_META[k].label}题</label>`).join('')}
              </div>
              <span class="hint">默认为客观题；勾选简答 / 算法设计题后，交卷时需自评。</span>
            </div>
          </div>
          <div style="display:flex;gap:10px;margin-top:20px;flex-wrap:wrap">
            <button class="btn primary lg" data-act="startExam">${icon('play')}开始考试</button>
            <button class="btn ghost lg" data-act="go" data-href="#/exam/result">${icon('chart')}查看上次成绩</button>
          </div>
        </div>
        ${S.lastExam ? `<div class="card pad" style="margin-top:16px"><div class="section-title">上次考试 <span class="sub">${fmtDate(S.lastExam.ts)}</span></div>
          <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap">
            <div style="font-size:36px;font-weight:800;letter-spacing:-1.5px">${S.lastExam.score}<small style="font-size:14px;color:var(--muted)"> 分</small></div>
            <div style="color:var(--muted);font-size:13px">${S.lastExam.correct}/${S.lastExam.total} 题正确 · 用时 ${fmtDur(S.lastExam.duration)}</div>
            <a class="btn ghost sm" href="#/exam/result" style="margin-left:auto">查看报告</a>
          </div></div>` : ''}
      </div>
    `;
  }

  function startExam() {
    const chapter = $('#exChapter').value;
    const count = +($('#exCount .on')?.dataset.n || 20);
    const mins = +($('#exTime .on')?.dataset.n || 30);
    const types = $$('[data-type]').filter(c => c.checked).map(c => c.dataset.type);
    if (!types.length) { toast('请至少选择一种题型'); return; }
    let pool = QUESTIONS.filter(q => types.includes(q.type));
    if (chapter !== 'all') pool = pool.filter(q => String(q.chapter) === chapter);
    if (!pool.length) { toast('该范围下没有题目'); return; }
    const ids = shuffle(pool).slice(0, Math.min(count, pool.length)).map(q => q.id);
    const build = () => {
      if (S.practice) S.practice = null;
      S.exam = { ids, index: 0, answers: {}, flags: {}, startedAt: Date.now(), duration: mins * 60 * 1000, active: true, chapter, mins, subject: currentSubject().id };
      save();
      go('#/exam');
    };
    if (S.practice && Array.isArray(S.practice.ids) && S.practice.index < S.practice.ids.length) {
      confirmDialog('开始考试？', '开始考试会结束当前未完成的练习，确定继续？', '开始').then(ok => { if (ok) build(); });
    } else build();
  }

  function examRemaining() {
    const e = S.exam; if (!e) return 0;
    return Math.max(0, e.startedAt + e.duration - Date.now());
  }

  function examRunning(view) {
    const e = S.exam; if (!e) { examSetup(view); return; }
    if (examRemaining() <= 0 && e.active) { submitExam(true); return; }
    const q = BY_ID.get(e.ids[e.index]);
    const cur = e.answers[q.id] || { pending: null };
    const remain = examRemaining();
    view.innerHTML = `
      <div class="exam-layout">
        <div>
          <div class="exam-timer" id="examTimer">
            ${icon('clock')} <span id="timerText">${fmtClock(remain)}</span>
            <span style="font-size:11.5px;color:var(--muted);font-family:var(--font);font-weight:450">剩余时间</span>
            <span class="spacer"></span>
            <span style="font-size:12px;color:var(--muted);font-family:var(--font);font-weight:450">${e.index + 1} / ${e.ids.length}</span>
          </div>
          <div class="q-card">
            <div class="q-card-head">
              <span class="q-no">${q.id.toUpperCase()}</span>
              ${typeChip(q.type)} ${diffChip(q.difficulty)}
              <span class="chip plain">第${q.chapter}章 ${esc(q.chapterShort || '')}</span>
              <button class="p-tool ${e.flags[q.id] ? 'on' : ''}" style="margin-left:auto" data-act="flagQ" data-id="${q.id}" title="标记">${icon('flag')}</button>
            </div>
            <div class="q-card-body">
              <div class="q-stem">${renderStem(q)}</div>
              ${renderExamInputs(q, cur)}
            </div>
          </div>
          <div class="practice-foot">
            <button class="btn ghost" data-act="examPrev" ${e.index === 0 ? 'disabled' : ''}>${icon('left')}上一题</button>
            <button class="btn ghost" data-act="examNext" ${e.index === e.ids.length - 1 ? 'disabled' : ''}>下一题${icon('arrow')}</button>
            <span class="spacer"></span>
            <button class="btn danger" data-act="submitExam">${icon('check')}交卷</button>
          </div>
        </div>
        <div class="card sheet">
          <h4>答题卡 <span>已答 ${Object.keys(e.answers).filter(id => hasExamAnswer(e.answers[id])).length}/${e.ids.length}</span></h4>
          <div class="sheet-grid">
            ${e.ids.map((id, i) => {
              const a = e.answers[id];
              return `<button class="sheet-cell ${hasExamAnswer(a) ? 'answered' : ''} ${i === e.index ? 'current' : ''} ${e.flags[id] ? 'flagged' : ''}" data-act="examJump" data-i="${i}">${i + 1}</button>`;
            }).join('')}
          </div>
          <div class="sheet-legend">
            <span><i style="background:var(--primary-soft);border:1px solid var(--primary)"></i>已作答</span>
            <span><i style="background:var(--panel-2);border:1px solid var(--line)"></i>未作答</span>
            <span><i style="background:#eab308"></i>已标记</span>
          </div>
          <button class="btn primary block" data-act="submitExam">交卷并查看成绩</button>
        </div>
      </div>
    `;
    bindExam(q, cur);
    startExamTimer();
  }

  function hasExamAnswer(a) {
    if (!a) return false;
    if (Array.isArray(a.value)) return a.value.some(v => String(v || '').trim());
    return !!a.value;
  }
  function fmtClock(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); const m = Math.floor(s / 60); return `${pad2(m)}:${pad2(s % 60)}`; }

  function startExamTimer() {
    if (examTimer) clearInterval(examTimer);
    let warned = false;
    examTimer = setInterval(() => {
      const remain = examRemaining();
      const el = $('#timerText');
      if (el) el.textContent = fmtClock(remain);
      const box = $('#examTimer');
      if (box) box.classList.toggle('warn', remain < 60000);
      if (remain <= 0) { clearInterval(examTimer); examTimer = null; submitExam(true); return; }
      if (remain < 60000 && !warned) { warned = true; toast('剩余时间不足 1 分钟', 'bad'); }
    }, 500);
  }

  function renderExamInputs(q, a) {
    if (q.type === 'single') {
      return `<div class="options">${q.options.map(o => `<button class="option ${a.value === o.key ? 'selected' : ''}" data-act="examPick" data-key="${o.key}"><span class="ok-key">${o.key}</span><span class="opt-text">${esc(o.text)}</span></button>`).join('')}</div>`;
    }
    if (q.type === 'multi') {
      const sel = String(a.value || '').split('');
      return `<div class="options">${q.options.map(o => `<button class="option ${sel.includes(o.key) ? 'selected' : ''}" data-act="examPick" data-key="${o.key}"><span class="ok-key">${o.key}</span><span class="opt-text">${esc(o.text)}</span></button>`).join('')}</div>`;
    }
    if (q.type === 'judge') {
      return `<div class="judge-row">${['正确', '错误'].map(v => `<button class="option ${a.value === v ? 'selected' : ''}" data-act="examPick" data-key="${v}" style="justify-content:center;font-size:16px;font-weight:600"><span class="ok-key" style="flex-basis:28px;width:28px">${icon(v === '正确' ? 'check' : 'close')}</span>${v}</button>`).join('')}</div>`;
    }
    if (q.type === 'fill') {
      const n = Math.max((q.blanks || []).length, q.blankCount || 0) || 1;
      const vals = Array.isArray(a.value) ? a.value : [];
      return `<div class="fill-row">${Array.from({ length: n }, (_, i) => `<div class="fill-item"><span class="idx">空${i + 1}</span><input data-fill="${i}" value="${esc(vals[i] || '')}" placeholder="请输入答案" autocomplete="off"></div>`).join('')}</div>`;
    }
    if (isSubjective(q)) {
      return `<div class="subj-area"><label>作答区（交卷后自评）</label><textarea id="examSubj" placeholder="写下你的解答…">${esc(a.draft || '')}</textarea></div>`;
    }
    return '';
  }

  function bindExam(q, cur) {
    const e = S.exam;
    const view = $('#view');
    view.querySelectorAll('[data-fill]').forEach(inp => {
      inp.addEventListener('input', () => {
        const idx = +inp.dataset.fill;
        if (!Array.isArray(cur.value)) cur.value = [];
        cur.value[idx] = inp.value;
        e.answers[q.id] = cur; save();
      });
    });
    const subj = view.querySelector('#examSubj');
    if (subj) subj.addEventListener('input', () => { cur.draft = subj.value; e.answers[q.id] = cur; save(); });
  }

  function examPick(key) {
    const e = S.exam; if (!e) return;
    const q = BY_ID.get(e.ids[e.index]);
    const cur = e.answers[q.id] || { value: null };
    if (q.type === 'multi') {
      const set = new Set(String(cur.value || '').split('').filter(Boolean));
      if (set.has(key)) set.delete(key); else set.add(key);
      cur.value = [...set].sort().join('');
    } else { cur.value = key; }
    e.answers[q.id] = cur; save();
    route();
  }

  function submitExam(auto) {
    const e = S.exam; if (!e || !e.active) return;
    const unanswered = e.ids.filter(id => !hasExamAnswer(e.answers[id])).length;
    const doIt = () => {
      e.active = false;
      const answers = {};
      let correct = 0, total = 0, subjective = 0;
      const t = Date.now();
      for (const id of e.ids) {
        const q = BY_ID.get(id); const a = e.answers[id];
        if (isSubjective(q)) { subjective++; answers[id] = { value: a ? a.value : null, correct: null, subjective: true, rated: null }; continue; }
        total++;
        let ok = false, detail = null;
        if (!a || !hasExamAnswer(a)) ok = false;
        else if (q.type === 'fill') {
          const val = Array.isArray(a.value) ? a.value : [];
          detail = val.map((v, i) => fillMatch(v, (q.blanks || [])[i] || ''));
          ok = detail.every(Boolean);
        } else if (q.type === 'multi') ok = String(a.value).split('').sort().join('') === q.answer.split('').sort().join('');
        else ok = String(a.value) === String(q.answer);
        answers[id] = { value: a ? a.value : null, correct: ok, detail };
        if (ok) correct++;
        if (hasExamAnswer(a)) recordAnswer(q, ok);
      }
      const score = total ? Math.round(correct / total * 100) : 0;
      const result = {
        ts: t, ids: e.ids.slice(), answers, total, correct, score, subjective,
        duration: Date.now() - e.startedAt, beginAt: e.startedAt,
        title: `${e.subject ? subjectDef(e.subject).short + ' · ' : ''}${e.chapter === 'all' ? '模拟考试 · 全部章节' : `模拟考试 · 第${e.chapter}章`}`
      };
      S.lastExam = result;
      S.history.push({ ts: t, mode: 'exam', total, correct, duration: result.duration, title: result.title, score, subject: e.subject || currentSubject().id });
      if (S.history.length > 200) S.history = S.history.slice(-200);
      S.exam = null; save();
      go('#/exam/result');
    };
    if (auto) { doIt(); return; }
    confirmDialog('确认交卷？', `还有 <b>${unanswered}</b> 道题未作答，交卷后将无法修改答案。`, '交卷').then(ok => { if (ok) doIt(); });
  }

  function examResult(view, which) {
    $('#topbarTitle').textContent = '考试成绩';
    const r = S.lastExam;
    if (!r) { view.innerHTML = `<div class="page-head"><div><h1>考试成绩</h1><p>还没有考试记录</p></div></div><div class="card pad">${emptyBlock('暂无成绩', '先完成一场模拟考试吧。')}</div>`; return; }
    const pct = r.score;
    const verdict = pct >= 90 ? '优秀，继续保持！' : pct >= 75 ? '不错，查漏补缺再提升' : pct >= 60 ? '及格线以上，仍需巩固' : '基础需要加强，建议系统复习';
    const answered = r.ids.filter(id => hasExamAnswer(r.answers[id]) || (r.answers[id] && r.answers[id].value)).length;
    view.innerHTML = `
      <div class="page-head">
        <div><h1>考试成绩</h1><p>${fmtDate(r.ts)} · ${esc(r.title || '模拟考试')} · 用时 ${fmtDur(r.duration)}</p></div>
        <div class="head-actions">
          <button class="btn ghost" data-act="go" data-href="#/exam">${icon('play')}再考一次</button>
          <button class="btn primary" data-act="go" data-href="#/wrong">${icon('wrong')}复习错题</button>
        </div>
      </div>
      <div class="card pad" style="margin-bottom:16px">
        <div class="result-hero">
          <div class="score-big">${pct}<small> 分</small></div>
          <div class="verdict">${verdict}</div>
        </div>
        <div class="result-grid">
          <div class="result-item"><b style="color:var(--success)">${r.correct}</b><span>答对</span></div>
          <div class="result-item"><b style="color:var(--danger)">${r.total - r.correct}</b><span>答错</span></div>
          <div class="result-item"><b>${r.total}</b><span>客观题</span></div>
          ${r.subjective ? `<div class="result-item"><b>${r.subjective}</b><span>主观题（自评）</span></div>` : `<div class="result-item"><b>${Math.round((r.total - r.correct) / Math.max(1, r.total) * 100)}%</b><span>错误率</span></div>`}
        </div>
        <div class="progress" style="height:10px"><i style="width:${pct}%"></i></div>
      </div>
      <div class="card pad">
        <div class="section-title">答题回顾 <span class="sub">点击查看详情</span></div>
        <div class="review-list">
          ${r.ids.map((id, i) => {
            const q = ALL_BY_ID.get(id); if (!q) return '';
            const a = r.answers[id] || {};
            const sub = isSubjective(q);
            const ok = sub ? a.rated === 'know' : a.correct;
            return `<div class="review-row" data-act="reviewExam" data-id="${id}">
              <span class="r-id">${String(i + 1).padStart(2, '0')}</span>
              ${typeChip(q.type)}
              <span class="r-stem">${esc(stemText(q, 70))}</span>
              <span class="r-tag chip ${sub ? (a.rated ? 'ai' : 'plain') : (ok ? 'fill' : 'hard')}">${sub ? (a.rated === 'know' ? '掌握' : a.rated === 'no' ? '不会' : a.rated === 'vague' ? '模糊' : '待自评') : (ok ? '正确' : '错误')}</span>
            </div>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  function reviewExam(id) {
    const r = S.lastExam; if (!r) return;
    const q = ALL_BY_ID.get(id); if (!q) return;
    const a = r.answers[id] || {};
    const sub = isSubjective(q);
    let mine = a.value;
    if (Array.isArray(mine)) mine = mine.join(' / ');
    let correctText = q.type === 'fill' ? (q.blanks || []).map((b, i) => `第${i + 1}空：${b}`).join('　') : q.answer;
    openModal({
      title: `${q.id.toUpperCase()} · 答题详情`,
      body: `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${typeChip(q.type)} ${diffChip(q.difficulty)}</div>
        <div class="detail-stem">${renderStem(q)}</div>
        ${renderOptionsStatic(q)}
        <div class="answer-block"><div class="ab-head">你的答案 <span class="spacer"></span></div><div class="ab-body">${mine ? esc(mine) : '<span style="color:var(--muted)">未作答</span>'}</div></div>
        ${renderAnswer(q)}
        ${sub && !a.rated ? `<div class="rate-row"><span class="lbl">自评：</span><button class="btn sm ghost" data-act="rateExam" data-id="${q.id}" data-val="know">掌握</button><button class="btn sm ghost" data-act="rateExam" data-id="${q.id}" data-val="vague">模糊</button><button class="btn sm ghost" data-act="rateExam" data-id="${q.id}" data-val="no">不会</button></div>` : ''}
      `
    });
  }

  /* ---------- 错题本 / 收藏 ---------- */
  function viewWrong(view) {
    $('#topbarTitle').textContent = '错题本';
    const ids = Object.keys(S.wrong).filter(id => BY_ID.has(id));
    const chFilter = S.ui.wrongChapter || 'all';
    const rows = ids.map(id => BY_ID.get(id)).filter(q => chFilter === 'all' || String(q.chapter) === chFilter)
      .sort((a, b) => (S.wrong[b.id].count || 0) - (S.wrong[a.id].count || 0));
    view.innerHTML = `
      <div class="page-head">
        <div><h1>错题本</h1><p>共 ${ids.length} 道错题 · 答对后自动移出</p></div>
        <div class="head-actions">
          <select class="select" id="wrongChapter">
            <option value="all">全部章节</option>
            ${CHAPTERS.map(c => `<option value="${c.num}" ${String(chFilter) === String(c.num) ? 'selected' : ''}>第${c.num}章 ${esc(c.name)}</option>`).join('')}
          </select>
          <button class="btn ghost" data-act="practiceWrong" ${rows.length ? '' : 'disabled'}>${icon('play')}重练${rows.length ? ` (${rows.length})` : ''}</button>
        </div>
      </div>
      <div class="q-list">
        ${rows.length ? rows.map(q => `
          <div class="q-row" data-act="openQuestion" data-id="${q.id}">
            <div class="q-main">
              <div class="q-top"><span class="q-id">${q.id.toUpperCase()}</span>${typeChip(q.type)} ${diffChip(q.difficulty)}
                <span class="chip hard">错 ${S.wrong[q.id].count || 1} 次</span></div>
              <div class="q-stem">${esc(stemText(q, 110))}</div>
              <div class="q-bottom"><span>第${q.chapter}章 ${esc(q.chapterShort || '')}</span>${q.knowledge ? `<span class="kp">${icon('bulb')}${esc(q.knowledge)}</span>` : ''}</div>
            </div>
            <div class="q-state">
              <button class="icon-btn" data-act="removeWrong" data-id="${q.id}" title="移出错题本" style="width:30px;height:30px">${icon('close')}</button>
            </div>
          </div>`).join('') : `<div class="card pad">${emptyBlock('错题本是空的', '答错的题目会自动收录到这里；也可以从题库中点开题目练习。', 'check')}</div>`}
      </div>
    `;
    const sel = view.querySelector('#wrongChapter');
    if (sel) sel.addEventListener('change', () => { S.ui.wrongChapter = sel.value; save(); viewWrong(view); });
  }

  function viewFavorites(view) {
    $('#topbarTitle').textContent = '收藏';
    const ids = S.favorites.filter(id => BY_ID.has(id));
    const rows = ids.map(id => BY_ID.get(id));
    view.innerHTML = `
      <div class="page-head">
        <div><h1>我的收藏</h1><p>共 ${ids.length} 道收藏题目</p></div>
        <div class="head-actions">
          <button class="btn ghost" data-act="practiceFav" ${rows.length ? '' : 'disabled'}>${icon('play')}练习收藏</button>
        </div>
      </div>
      <div class="q-list">
        ${rows.length ? rows.map(q => `
          <div class="q-row" data-act="openQuestion" data-id="${q.id}">
            <div class="q-main">
              <div class="q-top"><span class="q-id">${q.id.toUpperCase()}</span>${typeChip(q.type)} ${diffChip(q.difficulty)}</div>
              <div class="q-stem">${esc(stemText(q, 110))}</div>
              <div class="q-bottom"><span>第${q.chapter}章 ${esc(q.chapterShort || '')}</span>${q.knowledge ? `<span class="kp">${icon('bulb')}${esc(q.knowledge)}</span>` : ''}</div>
            </div>
            <div class="q-state">
              <button class="icon-btn" data-act="toggleFav" data-id="${q.id}" title="取消收藏" style="width:30px;height:30px;color:#eab308">${icon('star')}</button>
            </div>
          </div>`).join('') : `<div class="card pad">${emptyBlock('还没有收藏', '在做题时点击星标即可收藏重点题目。', 'star')}</div>`}
      </div>
    `;
  }

  /* ---------- 统计 ---------- */
  function viewStats(view) {
    $('#topbarTitle').textContent = '学习统计';
    const att = attemptedCount();
    const acc = accuracy();
    const stk = streak();
    const days = 7;
    const daily = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const k = dateKey(d);
      daily.push({ k, label: `${d.getMonth() + 1}/${d.getDate()}`, v: S.daily[k] || 0, today: i === 0 });
    }
    const maxV = Math.max(1, ...daily.map(d => d.v));
    const tstats = typeStats();
    const chapterAcc = CHAPTERS.map(c => {
      const qs = QUESTIONS.filter(q => q.chapter === c.num);
      const recs = qs.filter(q => S.records[q.id]);
      const cw = sum(recs.map(q => (S.records[q.id].correct || 0) + (S.records[q.id].wrong || 0)));
      const cc = sum(recs.map(q => S.records[q.id].correct || 0));
      return { ...c, done: recs.length, total: qs.length, acc: cw ? Math.round(cc / cw * 100) : null };
    });
    const hist = S.history.slice().reverse().filter(h => (h.subject || 'algo') === currentSubject().id);
    view.innerHTML = `
      <div class="page-head"><div><h1>学习统计</h1><p>${esc(currentSubject().name)} · 用数据复盘学习情况</p></div></div>
      <div class="stat-cards">
        <div class="big-stat"><div class="k">累计作答</div><div class="v">${att}<small> 题</small></div><div class="d">题库覆盖率 ${Math.round(att / QUESTIONS.length * 100)}%</div></div>
        <div class="big-stat"><div class="k">总正确率</div><div class="v">${acc}<small>%</small></div><div class="d">${acc >= 80 ? '优秀水平' : acc >= 60 ? '基础扎实' : '继续努力'}</div></div>
        <div class="big-stat"><div class="k">连续打卡</div><div class="v">${stk}<small> 天</small></div><div class="d">今日 ${todayCount()} 题</div></div>
        <div class="big-stat"><div class="k">错题 / 收藏</div><div class="v">${wrongCount()}<small> / ${favCount()}</small></div><div class="d">错题需及时复盘</div></div>
      </div>

      <div class="two-col">
        <div class="card chart-card">
          <div class="section-title">近 7 天刷题量 <span class="sub">全部科目 · 共 ${sum(daily.map(d => d.v))} 题</span></div>
          <div class="bars">
            ${daily.map(d => `<div class="bar-col"><span class="bv">${d.v || ''}</span><div class="bar ${d.today ? 'today' : ''}" style="height:${Math.max(3, d.v / maxV * 100)}%"></div><span class="bl">${d.label}</span></div>`).join('')}
          </div>
        </div>
        <div class="card chart-card">
          <div class="section-title">章节正确率 <span class="sub">按错题数统计</span></div>
          ${chapterAcc.map(c => `
            <div class="acc-row">
              <span style="font-size:12.5px;color:var(--text-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">第${c.num}章 ${esc(c.name)}</span>
              <div class="acc-bar"><i style="width:${c.acc == null ? 0 : c.acc}%;background:${c.acc == null ? 'var(--line)' : c.acc >= 80 ? 'var(--success)' : c.acc >= 60 ? 'var(--warning)' : 'var(--danger)'}"></i></div>
              <span class="acc-val">${c.acc == null ? '—' : c.acc + '%'}</span>
            </div>`).join('')}
        </div>
      </div>

      <div class="two-col">
        <div class="card pad">
          <div class="section-title">分题型统计</div>
          <table class="table">
            <thead><tr><th>题型</th><th>题量</th><th>已练</th><th>答对</th><th>正确率</th></tr></thead>
            <tbody>
              ${Object.entries(tstats).filter(([k]) => tstats[k].total > 0).map(([k, v]) => {
                const t = v.correct + v.wrong;
                return `<tr><td>${typeChip(k)}</td><td class="num">${v.total}</td><td class="num">${v.done}</td><td class="num">${v.correct}</td><td class="num">${t ? Math.round(v.correct / t * 100) + '%' : '—'}</td></tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
        <div class="card pad">
          <div class="section-title">历史记录 <span class="sub">最近 8 次</span></div>
          ${hist.length ? `<div class="history-list">${hist.slice(0, 8).map(h => `
            <div class="history-row"><span class="dot" style="background:${h.mode === 'exam' ? 'var(--warning)' : 'var(--primary)'}"></span>
              <div><div class="h-mode">${h.mode === 'exam' ? '模拟考试' : '练习模式'}</div><div class="h-meta">${fmtDate(h.ts)} · ${h.total} 题 · ${fmtDur(h.duration)}</div></div>
              <div class="h-score">${h.correct}/${h.total}</div></div>`).join('')}</div>` : emptyBlock('暂无记录', '开始练习后，这里会显示学习轨迹。')}
        </div>
      </div>
    `;
  }

  /* ---------- 设置 ---------- */
  function viewSettings(view) {
    $('#topbarTitle').textContent = '设置';
    const s = S.settings;
    view.innerHTML = `
      <div class="page-head"><div><h1>设置</h1><p>偏好与数据管理</p></div></div>
      <div class="settings-grid">
        <div>
          <div class="card pad">
            <div class="section-title">${icon('settings')} 外观与偏好</div>
            <div class="set-row">
              <div class="st"><b>主题</b><span>切换浅色 / 深色，或跟随系统</span></div>
              <div class="seg" id="setTheme">
                ${[['auto', '跟随系统'], ['light', '浅色'], ['dark', '深色']].map(([v, l]) => `<button data-v="${v}" class="${s.theme === v ? 'on' : ''}">${l}</button>`).join('')}
              </div>
            </div>
            <div class="set-row">
              <div class="st"><b>字号</b><span>调整正文显示大小</span></div>
              <div class="seg" id="setScale">
                ${[[0.92, '小'], [1, '标准'], [1.08, '大'], [1.16, '特大']].map(([v, l]) => `<button data-v="${v}" class="${Number(s.scale) === v ? 'on' : ''}">${l}</button>`).join('')}
              </div>
            </div>
            <div class="set-row">
              <div class="st"><b>每日目标</b><span>用于首页今日进度统计</span></div>
              <div class="seg" id="setGoal">
                ${[10, 20, 30, 50].map(v => `<button data-v="${v}" class="${s.dailyGoal === v ? 'on' : ''}">${v} 题</button>`).join('')}
              </div>
            </div>
            <div class="set-row">
              <div class="st"><b>答对自动下一题</b><span>练习模式中答对后自动跳转</span></div>
              <label class="switch"><input type="checkbox" id="setAutoNext" ${s.autoNext ? 'checked' : ''}><i></i></label>
            </div>
            <div class="set-row">
              <div class="st"><b>题目乱序</b><span>练习时打乱题目顺序</span></div>
              <label class="switch"><input type="checkbox" id="setShuffle" ${s.shuffle ? 'checked' : ''}><i></i></label>
            </div>
          </div>

          <div class="card pad" style="margin-top:16px">
            <div class="section-title">${icon('download')} 数据管理</div>
            <div class="set-row">
              <div class="st"><b>导出学习数据</b><span>导出进度、错题、收藏、笔记为 JSON 文件</span></div>
              <button class="btn ghost sm" data-act="exportData">${icon('download')}导出</button>
            </div>
            <div class="set-row">
              <div class="st"><b>导入学习数据</b><span>从导出的 JSON 文件恢复</span></div>
              <label class="btn ghost sm" style="cursor:pointer">${icon('upload')}导入<input type="file" id="importFile" accept="application/json,.json" hidden></label>
            </div>
            <div class="danger-zone">
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                <div style="flex:1;min-width:200px"><b style="font-size:13.5px">重置学习数据</b><div style="font-size:12px;color:var(--muted)">清空进度、错题、收藏、笔记与历史记录，题库不受影响</div></div>
                <button class="btn danger sm" data-act="resetData">${icon('trash')}重置</button>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div class="card pad">
            <div class="section-title">${icon('book')} 关于题库</div>
            <div class="about-list">
              <div><b>题库来源：</b>${esc(currentSubject().source || currentSubject().name)}</div>
              <div><b>题目数量：</b>${QUESTIONS.length} 道（全部科目共 ${ALL_QUESTIONS.length} 道）</div>
              <div><b>章节覆盖：</b>${CHAPTERS.length} 个章节</div>
              <div><b>题型：</b>${['single','multi','judge','fill','short','algo'].map(t => ({t, n: QUESTIONS.filter(q => q.type === t).length})).filter(x => x.n).map(x => `${TYPE_META[x.t].label} ${x.n}`).join(' · ')}</div>
              <div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--line)">${currentSubject().id === 'algo' ? '部分算法设计题在原始题库中没有参考答案，其解题思路与参考代码由 AI 生成，仅供学习参考。' : currentSubject().id === 'co' ? '本题库为扫描件整理，仅收录题号旁手写打 √ 的题目，参考答案由 AI 生成。' : currentSubject().id === 'dm' ? '原始试卷未附答案，参考答案由 AI 生成，仅供复习参考。' : '本题库答案来自原始试卷，可直接用于自测。'}</div>
            </div>
          </div>
          <div class="card pad" style="margin-top:16px">
            <div class="section-title">${icon('zap')} 使用技巧</div>
            <div class="about-list">
              <div>· 练习页支持键盘操作：<b>A–D</b> 选项，<b>Enter</b> 提交 / 下一题，<b>← →</b> 切题。</div>
              <div>· 错题本中的题目答对后会自动移出。</div>
              <div>· 收藏和笔记会随学习数据一起导出备份。</div>
              <div>· 所有数据保存在本机浏览器，不会上传服务器。</div>
            </div>
          </div>
        </div>
      </div>
    `;
    view.querySelectorAll('#setTheme button').forEach(b => b.addEventListener('click', () => { S.settings.theme = b.dataset.v; save(); applyTheme(); viewSettings(view); }));
    view.querySelectorAll('#setScale button').forEach(b => b.addEventListener('click', () => { S.settings.scale = Number(b.dataset.v); save(); applyTheme(); viewSettings(view); }));
    view.querySelectorAll('#setGoal button').forEach(b => b.addEventListener('click', () => { S.settings.dailyGoal = Number(b.dataset.v); save(); renderSidebarFoot(); viewSettings(view); }));
    const an = view.querySelector('#setAutoNext'); if (an) an.addEventListener('change', () => { S.settings.autoNext = an.checked; save(); });
    const sh = view.querySelector('#setShuffle'); if (sh) sh.addEventListener('change', () => { S.settings.shuffle = sh.checked; save(); });
    const imp = view.querySelector('#importFile'); if (imp) imp.addEventListener('change', () => importData(imp.files[0]));
  }

  function importData(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const obj = JSON.parse(reader.result);
        if (!obj || typeof obj !== 'object' || !obj.records || !obj.settings) throw new Error('文件格式不正确');
        S = Object.assign(clone(DEFAULT_STATE), obj);
        S.settings = Object.assign(clone(DEFAULT_STATE.settings), obj.settings || {});
        S.ui = Object.assign(clone(DEFAULT_STATE.ui), obj.ui || {});
        if (!SUBJECTS.some(s => s.id === S.ui.subject)) S.ui.subject = SUBJECTS[0].id;
        S.practice = null; S.exam = null;
        rebuildData(); syncSubjectChrome();
        const gs = $('#globalSearch'); if (gs) gs.value = S.ui.search || '';
        save(); applyTheme(); toast('数据已导入', 'ok'); go('#/home');
      } catch (e) { toast('导入失败：' + e.message, 'bad'); }
    };
    reader.readAsText(file, 'utf-8');
  }

  function exportData() {
    const data = JSON.stringify(S, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `多科刷题-学习数据-${dateKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('已导出学习数据', 'ok');
  }

  /* ---------- 事件 ---------- */
  const actions = {
    go(el) { closeModal(); go(el.dataset.href); },
    closeModal() { closeModal(); },
    openQuestion(el) { openQuestionModal(el.dataset.id); },
    page(el) { bankPage = +el.dataset.page; viewBank($('#view')); },
    resetFilters() { S.ui = { subject: S.ui.subject, search: '', chapter: 'all', type: 'all', diff: 'all', status: 'all' }; bankPage = 1; save(); viewBank($('#view')); },
    startFiltered() { const list = filteredQuestions(); startPractice((S.settings.shuffle ? shuffle(list) : list).map(q => q.id), 'seq', '题库练习 · 随机'); },
    startFilteredSeq() { const list = filteredQuestions(); const ids = S.settings.shuffle ? shuffle(list.map(q => q.id)) : list.map(q => q.id); startPractice(ids, 'seq', '题库练习'); },
    startRandom() {
      closeModal();
      const ids = shuffle(QUESTIONS).slice(0, 20).map(q => q.id);
      startPractice(ids, 'random', '随机练习 · 20 题');
    },
    resumePractice() { go('#/practice'); },
    startCustomPractice() {
      const chapter = $('#psChapter')?.value || 'all';
      const type = $('#psType')?.value || 'all';
      const count = +($('#psCount .on')?.dataset.n || 20);
      const order = $('#psOrder .on')?.dataset.v || 'seq';
      let pool = QUESTIONS.filter(q => (chapter === 'all' || String(q.chapter) === chapter) && (type === 'all' || q.type === type));
      if (!pool.length) { toast('该范围下没有题目'); return; }
      let ids = order === 'random' ? shuffle(pool).map(q => q.id) : pool.map(q => q.id);
      if (count > 0) ids = ids.slice(0, count);
      startPractice(ids, order, `${chapter === 'all' ? '全部章节' : '第' + chapter + '章'} · ${type === 'all' ? '全部题型' : TYPE_META[type].label}`);
    },
    pickOpt(el) {
      const p = S.practice; if (!p) return;
      const q = practiceQ(); const st = practiceState(q.id);
      if (st.graded) return;
      const key = el.dataset.key;
      if (q.type === 'multi') {
        const set = new Set(String(st.pending || '').split('').filter(Boolean));
        if (set.has(key)) set.delete(key); else set.add(key);
        st.pending = [...set].sort().join('');
      } else st.pending = key;
      save(); route();
    },
    submitAnswer() { const q = practiceQ(); if (q) submitPractice(q, practiceState(q.id)); },
    nextQ() { nextPractice(); },
    prevQ() { prevPractice(); },
    revealAnswer() { const q = practiceQ(); if (q) { practiceState(q.id).revealed = true; save(); route(); } },
    rate(el) {
      const p = S.practice; if (!p) return;
      const q = practiceQ(); const st = practiceState(q.id);
      st.rated = el.dataset.val; st.graded = true;
      const r = S.records[q.id] || (S.records[q.id] = { seen: 0, correct: 0, wrong: 0 });
      r.seen++; r.last = Date.now();
      if (el.dataset.val === 'know') { r.correct++; r.lastCorrect = true; delete S.wrong[q.id]; }
      else if (el.dataset.val === 'no') { r.wrong++; r.lastCorrect = false; S.wrong[q.id] = { count: (S.wrong[q.id]?.count || 0) + 1, last: Date.now() }; }
      S.mastery[q.id] = el.dataset.val;
      S.daily[dateKey()] = (S.daily[dateKey()] || 0) + 1;
      save(); toast('已记录自评'); route();
    },
    toggleFav(el) {
      const id = el.dataset.id;
      const i = S.favorites.indexOf(id);
      if (i >= 0) { S.favorites.splice(i, 1); toast('已取消收藏'); }
      else { S.favorites.push(id); toast('已收藏', 'ok'); }
      save(); route();
    },
    editNote(el) {
      const id = el.dataset.id; const q = BY_ID.get(id);
      openModal({
        title: '笔记 · ' + id.toUpperCase(),
        body: `<textarea id="noteInput" placeholder="记录这道题的思路、易错点…">${esc(S.notes[id] || '')}</textarea>`,
        foot: `<button class="btn ghost" data-act="closeModal">取消</button><button class="btn primary" id="saveNote">保存笔记</button>`,
        onMount(root) {
          root.querySelector('#saveNote').addEventListener('click', () => {
            const v = root.querySelector('#noteInput').value.trim();
            if (v) S.notes[id] = v; else delete S.notes[id];
            save(); closeModal(); toast('笔记已保存', 'ok'); route();
          });
        }
      });
    },
    practiceOne(el) { closeModal(); startPractice([el.dataset.id], 'seq', '单题练习'); },
    quitPractice() {
      confirmDialog('结束本轮练习？', '已作答的题目会保存进度与统计。', '结束').then(ok => { if (ok) closePracticeSession(false); });
    },
    copyCode(el) {
      const block = el.closest('.q-card, .modal')?.querySelector('[data-code]');
      const text = block ? block.textContent : '';
      navigator.clipboard?.writeText(text).then(() => toast('代码已复制', 'ok'), () => toast('复制失败', 'bad'));
    },
    startExam() { startExam(); },
    examPick(el) { examPick(el.dataset.key); },
    examJump(el) { S.exam.index = +el.dataset.i; save(); route(); },
    examPrev() { if (S.exam.index > 0) { S.exam.index--; save(); route(); } },
    examNext() { if (S.exam.index < S.exam.ids.length - 1) { S.exam.index++; save(); route(); } },
    flagQ(el) { const id = el.dataset.id; if (S.exam.flags[id]) delete S.exam.flags[id]; else S.exam.flags[id] = 1; save(); route(); },
    submitExam() { submitExam(false); },
    reviewExam(el) { reviewExam(el.dataset.id); },
    practiceWrong() { const ids = Object.keys(S.wrong).filter(id => BY_ID.has(id)); startPractice(shuffle(ids), 'wrong', '错题重练'); },
    removeWrong(el) { delete S.wrong[el.dataset.id]; save(); renderSidebarFoot(); toast('已移出错题本'); route(); },
    practiceFav() { startPractice(shuffle(S.favorites.filter(id => BY_ID.has(id))), 'fav', '收藏练习'); },
    exportData() { exportData(); },
    resetData() {
      confirmDialog('确认重置学习数据？', '将清空所有答题记录、错题、收藏与笔记，此操作不可恢复。', '确认重置', true).then(ok => {
        if (!ok) return;
        S = clone(DEFAULT_STATE); save(); applyTheme(); toast('已重置', 'ok'); go('#/home'); route();
      });
    }
  };

  document.addEventListener('click', e => {
    const segBtn = e.target.closest('.seg button');
    if (segBtn && !segBtn.hasAttribute('data-act')) {
      [...segBtn.parentElement.children].forEach(b => b.classList.toggle('on', b === segBtn));
    }
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = actions[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el, e); }
  });

  document.addEventListener('change', e => {
    if (e.target.id === 'wrongChapter') return;
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); return; }
    if (currentRoute !== 'practice') return;
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    const p = S.practice; if (!p) return;
    const q = practiceQ(); if (!q) return;
    const st = practiceState(q.id);
    if (e.key === 'ArrowLeft') { e.preventDefault(); prevPractice(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); nextPractice(); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!st.graded && !isSubjective(q)) submitPractice(q, st);
      else if (st.graded || st.revealed || isSubjective(q)) { if (isSubjective(q) && !st.revealed) { st.revealed = true; save(); route(); } else nextPractice(); }
      return;
    }
    if (st.graded) return;
    const k = e.key.toUpperCase();
    const letters = q.options ? q.options.map(o => o.key) : [];
    if (q.type === 'single' || q.type === 'multi') {
      if (letters.includes(k) || /^[1-9]$/.test(k)) {
        const key = letters.includes(k) ? k : letters[+k - 1];
        if (key) { st.pending = q.type === 'multi' ? [...new Set((st.pending || '').split('').concat(key))].sort().join('') : key; save(); route(); }
      }
    } else if (q.type === 'judge') {
      if (k === '1' || k === 'T') { st.pending = '正确'; save(); route(); }
      if (k === '2' || k === 'F') { st.pending = '错误'; save(); route(); }
    }
  });

  /* ---------- 顶栏交互 ---------- */
  $('#menuBtn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
  $('#themeBtn').addEventListener('click', () => {
    const cur = document.documentElement.dataset.theme;
    S.settings.theme = cur === 'dark' ? 'light' : 'dark';
    save(); applyTheme();
  });
  const globalSearch = $('#globalSearch');
  globalSearch.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      S.ui.search = globalSearch.value.trim(); save();
      if (currentRoute === 'bank') { bankPage = 1; viewBank($('#view')); }
      else if (S.ui.search) { go('#/bank'); bankPage = 1; }
    }, 250);
  });
  globalSearch.addEventListener('keydown', e => {
    if (e.key === 'Enter') { S.ui.search = globalSearch.value.trim(); save(); bankPage = 1; go('#/bank'); }
  });

  window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if (S.settings.theme === 'auto') applyTheme(); });

  /* ---------- 启动 ---------- */
  applyTheme();
  renderThemeIcon();
  syncSubjectChrome();
  const subjectSel = $('#subjectSel');
  if (subjectSel) subjectSel.addEventListener('change', e => switchSubject(e.target.value));
  route();
  window.addEventListener('hashchange', route);

  // expose for debugging / testing
  window.__APP__ = { get state() { return S; }, save, go, startPractice, get QUESTIONS() { return QUESTIONS; }, get BY_ID() { return BY_ID; }, get ALL() { return ALL_QUESTIONS; }, switchSubject, syncSubjectChrome };
})();
