/* 66-hub-ia.js — مساحات عمل موحّدة (تبويبات داخل مقصد واحد)، قائمة طلبات موحّدة للطالب،
   ونظرة عامة للمدير. تعتمد على صفحات موجودة وتنقلها داخل اللوح دون تغيير معرّفاتها،
   لذا تبقى كل الروابط القديمة (#my-requests …) صالحة. */
(function () {
  'use strict';

  /* تشغيل ذاتي: لا يحتاج الملف أي تعديل على 26-app.js */
  window.FOS_HUB_READY = true;

  const App = () => window.App;
  const byId = id => document.getElementById(id);
  const user = () => (App() && App().getCurrentUser && App().getCurrentUser()) || null;
  const role = () => (user() || {}).role || 'student';
  const isStudent = () => role() === 'student';
  const isAdmin = () => role() === 'admin';
  const isDean = () => role() === 'dean';
  const canPage = id => { try { return !!(App() && App().canPage && App().canPage(id)); } catch (_) { return false; } };

  const SS_KEY = 'fos_v2_ss_requests_v2';
  const LISTEN_KEY = 'fos_v2_listen_messages';
  const readLS = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } };
  const readSS = () => { const v = readLS(SS_KEY, []); return Array.isArray(v) ? v : []; };
  const advising = () => { try { return (App().loadStore('requests', []) || []); } catch (_) { return []; } };
  const openAdvising = () => advising().filter(r => ['executed', 'rejected', 'cancelled'].indexOf(r.status) === -1).length;
  const newServices = () => readSS().filter(r => r.status === 'new').length;
  const pendingAll = () => openAdvising() + newServices();

  const SS_STATUS = { new: 'جديد', review: 'قيد المراجعة', done: 'تم التنفيذ', rejected: 'مرفوض' };
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = iso => { try { return new Date(iso).toLocaleDateString('ar-EG-u-ca-gregory', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (_) { return ''; } };

  /* ===== تعريف مساحات العمل ===== */
  const HUBS = {
    requests: {
      title: 'الطلبات', icon: 'fa-file-lines',
      get sub() { return isStudent() ? 'كل ما تقدّمه وتتابعه من مكان واحد' : 'طلبات الإرشاد وطلبات الخدمات في قائمة واحدة'; },
      tabs: () => isStudent() ? [
        { view: 'requests-all', label: 'طلباتي', icon: 'fa-list-check' },
        { view: 'forms-list', label: 'طلب إرشاد أكاديمي', icon: 'fa-file-circle-plus' },
        { view: 'ss-new', label: 'خدمة طلابية / خريجين', icon: 'fa-id-card' },
        { view: 'ss-track', label: 'متابعة برقم طلب', icon: 'fa-magnifying-glass' }
      ] : [
        { view: 'staff-inbox', label: 'طلبات الإرشاد', icon: 'fa-inbox', count: openAdvising },
        { view: 'ss-desk', label: 'طلبات الخدمات', icon: 'fa-folder-open', count: newServices }
      ]
    },
    academic: {
      title: 'ملفي الأكاديمي', sub: 'خطتك الدراسية ومعدلك وبياناتك', icon: 'fa-graduation-cap',
      tabs: () => !isStudent() ? [] : [
        { view: 'study-plan', label: 'الخطة الدراسية', icon: 'fa-sitemap' },
        { view: 'gpa-calc', label: 'حاسبة المعدل', icon: 'fa-calculator' },
        { view: 'student-profile', label: 'بياناتي', icon: 'fa-id-card' }
      ]
    },
    support: {
      title: 'الخدمات والتواصل', sub: 'خدمات الكلية والبرامج ورسالتك للعميد', icon: 'fa-headset',
      tabs: () => !isStudent() ? [] : [
        { view: 'services', label: 'خدمات إلكترونية', icon: 'fa-globe' },
        { view: 'talent-program', label: 'برنامج الموهوبين', icon: 'fa-star' },
        { view: 'voice-dean', label: 'رسالة للعميد', icon: 'fa-paper-plane' }
      ]
    },
    people: {
      title: 'الطلاب', sub: 'بحث ومتابعة ودعم المتعثرين', icon: 'fa-users',
      tabs: () => {
        const t = [];
        if (canPage('students-mgmt')) t.push({ view: 'students-mgmt', label: 'سجل الطلاب', icon: 'fa-user-graduate' });
        t.push({ view: 'students-search', label: 'بحث شامل عن مستخدم', icon: 'fa-magnifying-glass' });
        if (canPage('support-cases')) t.push({ view: 'support-cases', label: 'دعم المتعثرين', icon: 'fa-heart-pulse' });
        return t;
      }
    },
    'academic-admin': {
      title: 'الشؤون الأكاديمية', sub: 'الفترات والإسناد والترمات وبيانات الطلاب', icon: 'fa-calendar-days',
      tabs: () => {
        const t = [];
        if (canPage('periods')) t.push({ view: 'periods', label: 'الفترات الأكاديمية', icon: 'fa-calendar-alt' });
        if (canPage('assignments')) t.push({ view: 'assignments', label: 'إسناد المرشدين', icon: 'fa-user-tie' });
        if (canPage('terms')) t.push({ view: 'terms', label: 'الترمات والأرشيف', icon: 'fa-box-archive' });
        if (canPage('imports')) t.push({ view: 'imports', label: 'رفع بيانات الطلاب', icon: 'fa-file-import' });
        if (canPage('transcripts')) t.push({ view: 'transcripts', label: 'رفع السجلات الدراسية', icon: 'fa-file-lines' });
        if (isAdmin()) t.push({ view: 'gpa-calc', label: 'الأعوام الجامعية', icon: 'fa-calendar-plus' });
        return t;
      }
    },
    programs: {
      title: 'البرامج والدعم', sub: 'الموهوبون ورسائل الطلاب للعميد', icon: 'fa-star',
      tabs: () => {
        const t = [];
        if (!isAdmin()) return t;
        if (canPage('talent-admin')) t.push({ view: 'talent-admin', label: 'إدارة الموهوبين', icon: 'fa-star' });
        if (canPage('talent-program')) t.push({ view: 'talent-program', label: 'صفحة البرنامج', icon: 'fa-graduation-cap' });
        if (canPage('voice-dean')) t.push({ view: 'voice-dean', label: 'رسائل الطلاب للعميد', icon: 'fa-ear-listen' });
        return t;
      }
    },
    system: {
      title: 'النظام', sub: 'المستخدمون والصلاحيات وهيئة التدريس والنسخ', icon: 'fa-gears',
      tabs: () => {
        const t = [];
        if (!isAdmin()) return t;
        if (canPage('users-mgmt')) t.push({ view: 'users-mgmt', label: 'المستخدمون', icon: 'fa-user-shield' });
        if (canPage('roles-mgmt')) t.push({ view: 'roles-mgmt', label: 'الأدوار والصلاحيات', icon: 'fa-key' });
        if (canPage('faculty-management')) t.push({ view: 'faculty-management', label: 'هيئة التدريس', icon: 'fa-users-gear' });
        if (canPage('local-backup')) t.push({ view: 'local-backup', label: 'النسخ والاستعادة', icon: 'fa-box-archive' });
        return t;
      }
    }
  };

  function tabsFor(key) {
    const h = HUBS[key];
    if (!h) return [];
    let list = [];
    try { list = h.tabs() || []; } catch (_) { list = []; }
    return list.filter(t => !!byId('view-' + t.view) && canPage(t.view));
  }

  function ownerOf(viewId) {
    if (!viewId || /^hub-/.test(viewId)) return null;
    const keys = Object.keys(HUBS);
    for (let i = 0; i < keys.length; i++) {
      if (tabsFor(keys[i]).some(t => t.view === viewId)) return keys[i];
    }
    return null;
  }

  /* ===== بناء الألواح ===== */
  function tabHTML(t) {
    const n = t.count ? Number(t.count() || 0) : 0;
    return '<button type="button" class="hub-tab" role="tab" aria-selected="false" data-hub-tab="' + t.view + '">' +
      '<i class="fas ' + t.icon + '"></i><span>' + t.label + '</span>' +
      (n ? '<span class="hub-tab-count">' + n + '</span>' : '') + '</button>';
  }

  function build() {
    if (!window.FOS_HUB_READY) return;
    Object.keys(HUBS).forEach(key => {
      const host = byId('view-hub-' + key);
      if (!host) return;
      const tabs = tabsFor(key);
      if (!tabs.length) { host.classList.add('hidden'); return; }
      if (host.dataset.built === '1') { refreshCounts(key); return; }
      host.dataset.built = '1';
      const h = HUBS[key];
      host.innerHTML =
        '<div class="hub-head page-header"><span class="hub-head-ico"><i class="fas ' + h.icon + '"></i></span>' +
        '<div class="hub-head-txt"><h1>' + h.title + '</h1><p>' + (h.sub || '') + '</p></div></div>' +
        (tabs.length > 1 ? '<div class="hub-tabs" role="tablist" aria-label="' + h.title + '">' + tabs.map(tabHTML).join('') + '</div>' : '') +
        '<div class="hub-panes">' + tabs.map(t => '<div class="hub-pane" data-hub-pane="' + t.view + '"></div>').join('') + '</div>';
      tabs.forEach(t => {
        const pane = host.querySelector('[data-hub-pane="' + t.view + '"]');
        const v = byId('view-' + t.view);
        if (pane && v) pane.appendChild(v);
      });
      host.querySelectorAll('.hub-tab').forEach(btn => {
        btn.addEventListener('click', () => {
          const v = btn.getAttribute('data-hub-tab');
          if (v) App().navigate(v);
        });
      });
    });
  }

  function refreshCounts(key) {
    const host = byId('view-hub-' + key);
    if (!host) return;
    tabsFor(key).forEach(t => {
      const btn = host.querySelector('[data-hub-tab="' + t.view + '"]');
      if (!btn) return;
      const n = t.count ? Number(t.count() || 0) : 0;
      let badge = btn.querySelector('.hub-tab-count');
      if (n) {
        if (!badge) { badge = document.createElement('span'); badge.className = 'hub-tab-count'; btn.appendChild(badge); }
        badge.textContent = n;
      } else if (badge) badge.remove();
    });
    refreshNavCount();
  }

  function refreshNavCount() {
    const item = document.querySelector('.nav-item[data-view="hub-requests"]');
    if (!item || isStudent()) return;
    const n = pendingAll();
    let badge = item.querySelector('.nav-count');
    if (n) {
      if (!badge) { badge = document.createElement('span'); badge.className = 'nav-count'; item.appendChild(badge); }
      badge.textContent = n;
    } else if (badge) badge.remove();
  }

  function activate(key, viewId) {
    const host = byId('view-hub-' + key);
    if (!host) return;
    const pane = host.querySelector('[data-hub-pane="' + viewId + '"]');
    const v = byId('view-' + viewId);
    if (pane && v && v.parentElement !== pane) pane.appendChild(v);
    host.querySelectorAll('.hub-tab').forEach(b => {
      const on = b.getAttribute('data-hub-tab') === viewId;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    host.querySelectorAll('.hub-pane').forEach(p => { p.hidden = p.getAttribute('data-hub-pane') !== viewId; });
  }

  function markNav(id) {
    const items = document.querySelectorAll('.nav-item');
    items.forEach(el => {
      const on = el.getAttribute('data-view') === id;
      el.classList.toggle('active', on);
      el.setAttribute('aria-current', on ? 'page' : 'false');
    });
    const active = document.querySelector('.nav-item.active');
    const group = active && active.closest ? active.closest('.nav-group') : null;
    if (group && !group.classList.contains('expanded')) {
      group.classList.add('expanded');
      const t = group.querySelector('.nav-group-toggle');
      if (t) t.setAttribute('aria-expanded', 'true');
    }
  }

  /* ===== المزامنة مع التنقّل ===== */
  function sync(viewId) {
    if (!window.FOS_HUB_READY) { markNav(viewId); return; }
    build();
    if (/^hub-/.test(viewId)) { open(viewId.slice(4)); return; }
    const key = ownerOf(viewId);
    if (!key) { markNav(viewId); if (viewId === 'admin-dashboard') renderOverview(); return; }
    const host = byId('view-hub-' + key);
    if (!host) { markNav(viewId); return; }
    host.classList.remove('hidden');
    activate(key, viewId);
    markNav('hub-' + key);
    refreshCounts(key);
    if (viewId === 'requests-all') renderUnified();
  }

  function open(key) {
    const tabs = tabsFor(key);
    if (!tabs.length) return false;
    App().navigate(tabs[0].view);
    return true;
  }

  /* ===== قائمة الطلبات الموحّدة للطالب ===== */
  function renderUnified() {
    const root = byId('unified-requests-root');
    if (!root) return;
    const u = user() || {};
    const code = String(u.code || u.username || '');
    const mine = advising().filter(r => String(r.studentCode || '') === code || String(r.studentUsername || '') === (u.username || ''));
    const svc = readSS().filter(r => (r.createdBy && r.createdBy === u.username) || (code && String(r.no || '') === code));
    const rows = [];
    mine.forEach(r => {
      const st = (App().statusInfo && App().statusInfo(r)) || {};
      rows.push({
        at: r.createdAt || 0, id: r.id || '', source: 'إرشاد أكاديمي', title: r.formTitle || 'طلب إرشاد أكاديمي',
        status: st.label || 'قيد المعالجة', tone: r.status === 'executed' ? 'ok' : r.status === 'rejected' ? 'err' : 'wait',
        view: 'my-requests', id2: r.id
      });
    });
    svc.forEach(r => {
      rows.push({
        at: r.createdAt || 0, id: r.id || '', source: 'خدمة طلابية', title: (r.services || []).join('، ') || 'طلب خدمة',
        status: SS_STATUS[r.status] || 'جديد', tone: r.status === 'done' ? 'ok' : r.status === 'rejected' ? 'err' : 'wait',
        view: 'ss-track', id2: r.id, code: r.code
      });
    });
    rows.sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));

    if (!rows.length) {
      root.innerHTML =
        '<div class="card"><div class="card-body" style="text-align:center;padding:2rem 1rem">' +
        '<div class="fw-extrabold mb-1" style="font-size:1.05rem">لا توجد طلبات بعد</div>' +
        '<p class="text-muted text-sm mb-3">اختر نوع الطلب وابدأ من هنا — سيظهر هنا كل ما قدّمته وحالته.</p>' +
        '<div class="flex gap-2 justify-center flex-wrap">' +
        '<button class="btn btn-primary" type="button" onclick="App.navigate(\'forms-list\')"><i class="fas fa-file-circle-plus"></i> طلب إرشاد أكاديمي</button>' +
        '<button class="btn btn-outline" type="button" onclick="App.navigate(\'ss-new\')"><i class="fas fa-id-card"></i> خدمة طلابية / خريجين</button>' +
        '</div></div></div>';
      return;
    }

    const open = rows.filter(r => r.tone === 'wait').length;
    const done = rows.filter(r => r.tone === 'ok').length;
    root.innerHTML =
      '<div class="adx-mini-stats mb-3"><div><b>' + rows.length + '</b><span>كل الطلبات</span></div>' +
      '<div><b>' + open + '</b><span>قيد المتابعة</span></div>' +
      '<div><b>' + done + '</b><span>مكتملة</span></div></div>' +
      '<div class="card"><div class="card-body">' +
      rows.map((r, i) => '<div class="list-item ov-latest-row" data-unified-row="' + i + '">' +
        '<div class="ov-latest-main"><b>' + esc(r.title) + '</b>' +
        '<small>' + esc(r.source) + ' · ' + esc(r.id) + ' · ' + fmtDate(r.at) + '</small></div>' +
        '<span class="badge ' + (r.tone === 'ok' ? 'badge-green' : r.tone === 'err' ? 'badge-red' : 'badge-blue') + '">' + esc(r.status) + '</span>' +
        '</div>').join('') +
      '</div></div>';
    root.querySelectorAll('[data-unified-row]').forEach(el => {
      el.addEventListener('click', () => {
        const r = rows[Number(el.getAttribute('data-unified-row'))];
        if (!r) return;
        if (r.view === 'ss-track' && window.StudentServices) window.StudentServices.openTrack(r.id2, r.code);
        else if (App().viewRequest) App().viewRequest(r.id2, 'requests-all');
      });
    });
  }

  /* ===== نظرة عامة للمدير ===== */
  function renderOverview() {
    const users = readLS('fos_v2_users', []) || [];
    const listen = readLS(LISTEN_KEY, []) || [];
    const set = (id, v) => { const el = byId(id); if (el) el.textContent = v; };
    set('ov-adv-pending', openAdvising());
    set('ov-svc-new', newServices());
    set('ov-voice-open', listen.filter(m => !m.reply).length);
    set('ov-students', users.filter(x => x.role === 'student').length);

    const actions = byId('admin-ov-actions');
    if (actions && !actions.dataset.built) {
      actions.dataset.built = '1';
      actions.innerHTML = [
        { hub: 'requests', icon: 'fa-inbox', label: 'مراجعة الطلبات' },
        { hub: 'people', icon: 'fa-users', label: 'الطلاب والإرشاد' },
        { hub: 'academic-admin', icon: 'fa-calendar-days', label: 'الشؤون الأكاديمية' },
        { hub: 'system', icon: 'fa-gears', label: 'المستخدمون والصلاحيات' }
      ].map(a => '<div class="qa-tile" onclick="FOSHub.open(\'' + a.hub + '\')"><span class="qa-icon"><i class="fas ' + a.icon + '"></i></span><span>' + a.label + '</span><i class="fas fa-arrow-left qa-arrow"></i></div>').join('');
    }

    const statCards = document.querySelectorAll('#admin-ov-stats > div');
    const statTo = ['staff-inbox', 'ss-desk', 'voice-dean', 'students-mgmt'];
    statCards.forEach((card, i) => {
      if (card.dataset.wired) return;
      card.dataset.wired = '1';
      card.style.cursor = 'pointer';
      card.addEventListener('click', () => { if (statTo[i] && canPage(statTo[i])) App().navigate(statTo[i]); });
    });

    const latest = byId('admin-ov-latest');
    if (latest) {
      const adv = advising().map(r => ({ at: r.createdAt, title: r.formTitle || 'طلب إرشاد', who: r.studentName || r.studentCode || '', id: r.id, to: 'staff-inbox' }));
      const svc = readSS().map(r => ({ at: r.createdAt, title: (r.services || []).join('، ') || 'طلب خدمة', who: r.name || '', id: r.id, to: 'ss-desk' }));
      const rows = adv.concat(svc).sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0)).slice(0, 5);
      latest.innerHTML = rows.length ? rows.map((r, i) => '<div class="ov-latest-row" data-ov-row="' + i + '">' +
        '<div class="ov-latest-main"><b>' + esc(r.title) + '</b><small>' + esc(r.who || '—') + ' · ' + esc(r.id) + ' · ' + fmtDate(r.at) + '</small></div>' +
        '<i class="fas fa-arrow-left" style="opacity:.5"></i></div>').join('') : '<div class="empty"><i class="fas fa-inbox"></i>لا توجد طلبات بعد</div>';
      latest.querySelectorAll('[data-ov-row]').forEach(el => {
        el.addEventListener('click', () => { const r = rows[Number(el.getAttribute('data-ov-row'))]; if (r) App().navigate(r.to); });
      });
    }
  }

  window.FOSHub = {
    has: key => tabsFor(key).length > 0,
    tabs: key => tabsFor(key),
    open, sync, build,
    pendingCount: pendingAll,
    renderUnified, renderOverview
  };

  /* عند استعادة الجلسة يُبنى الشريط قبل تحميل هذا الملف، لذا نعيد بناءه بعد بناء المساحات */
  function init() {
    if (!window.FOS_HUB_READY) return;
    try {
      build();
      const a = App();
      if (!a || !a.getCurrentUser || !a.getCurrentUser()) return;
      if (a.rebuildNav) a.rebuildNav();
      const cur = (a.getCurrentView && a.getCurrentView()) || (a.defaultView && a.defaultView());
      if (cur) sync(cur);
    } catch (_) { /* تجاهل */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ===== ضمان حساب الدخول التجريبي: admin / admin ===== */
  function ensureAdminAccount() {
    try {
      const KEY = 'fos_v2_users';
      const raw = localStorage.getItem(KEY);
      let users = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(users)) users = [];
      const i = users.findIndex(u => String((u && u.username) || '').toLowerCase() === 'admin');
      if (i === -1) {
        users.unshift({ username: 'admin', password: 'admin', role: 'admin', name: 'مدير النظام', is_active: true });
      } else {
        users[i].password = 'admin';
        users[i].role = 'admin';
        users[i].is_active = true;
        if (!users[i].name) users[i].name = 'مدير النظام';
      }
      const next = JSON.stringify(users);
      if (next !== raw) localStorage.setItem(KEY, next);
    } catch (_) { /* تجاهل */ }
  }

  /* ===== تشغيل ذاتي للتنقّل (بديل تعديل 26-app.js) ===== */
  const TITLES = {
    'requests-all': 'طلباتي', 'hub-requests': 'الطلبات', 'hub-academic': 'ملفي الأكاديمي',
    'hub-support': 'الخدمات والتواصل', 'hub-people': 'الطلاب', 'hub-academic-admin': 'الشؤون الأكاديمية',
    'hub-programs': 'البرامج والدعم', 'hub-system': 'النظام'
  };

  function navCatalog() {
    const r = role(), admin = r === 'admin', dean = r === 'dean', list = [];
    if (r === 'student') {
      return [
        { section: 'الرئيسية' },
        { id: 'student-dashboard', icon: 'fa-house', label: 'الرئيسية' },
        { section: 'دراستي' },
        { hub: 'requests', icon: 'fa-file-lines', label: 'طلباتي وخدماتي' },
        { hub: 'academic', icon: 'fa-graduation-cap', label: 'ملفي الأكاديمي' },
        { hub: 'support', icon: 'fa-headset', label: 'الخدمات والتواصل' }
      ];
    }
    list.push({ section: 'الرئيسية' });
    if (admin) list.push({ id: 'admin-dashboard', icon: 'fa-gauge-high', label: 'نظرة عامة' });
    if (admin || dean) list.push({ id: 'dean-dashboard', icon: 'fa-chart-pie', label: 'لوحة العميد' });
    list.push({ section: 'العمل اليومي' });
    list.push({ hub: 'requests', icon: 'fa-inbox', label: 'الطلبات' });
    list.push({ hub: 'people', icon: 'fa-users', label: 'الطلاب' });
    if (canPage('periods') || canPage('assignments') || canPage('terms') || canPage('imports')) list.push({ hub: 'academic-admin', icon: 'fa-calendar-days', label: 'الشؤون الأكاديمية' });
    if (dean && canPage('voice-dean')) list.push({ id: 'voice-dean', icon: 'fa-ear-listen', label: 'رسائل الطلاب' });
    if (admin) {
      list.push({ hub: 'programs', icon: 'fa-star', label: 'البرامج والدعم' });
      list.push({ section: 'الإدارة' });
      list.push({ hub: 'system', icon: 'fa-gears', label: 'النظام' });
    }
    return list;
  }

  function firstAllowed(key) {
    const t = tabsFor(key);
    for (let i = 0; i < t.length; i++) { if (canPage(t[i].view)) return t[i]; }
    return null;
  }

  function renderNav() {
    const nav = byId('sidebar-nav');
    if (!nav) return;
    const a = App();
    const cur = (a.getCurrentView && a.getCurrentView()) || '';
    const owner = ownerOf(cur);
    const groups = [];
    let g = null;
    navCatalog().forEach(it => {
      if (it.section) { g = { title: it.section, items: [] }; groups.push(g); return; }
      if (it.hub && !firstAllowed(it.hub)) return;
      if (!it.hub && !canPage(it.id)) return;
      if (!g) { g = { title: 'عام', items: [] }; groups.push(g); }
      g.items.push(it);
    });
    const html = groups.filter(x => x.items.length).map(x => {
      const body = x.items.map(it => it.hub
        ? '<button class="nav-item' + (owner === it.hub ? ' active' : '') + '" data-view="hub-' + it.hub + '" onclick="FOSHub.open(\'' + it.hub + '\')"><i class="fas ' + it.icon + '"></i> <span>' + it.label + '</span></button>'
        : '<button class="nav-item' + (cur === it.id ? ' active' : '') + '" data-view="' + it.id + '" onclick="App.navigate(\'' + it.id + '\')"><i class="fas ' + it.icon + '"></i> <span>' + it.label + '</span></button>').join('');
      return '<div class="nav-group expanded"><div class="nav-group-title nav-section-label">' + x.title + '</div><div class="nav-group-items">' + body + '</div></div>';
    }).join('');
    if (nav.getAttribute('data-hub-sig') === nav.innerHTML && nav.innerHTML) return;
    nav.innerHTML = html || '<div class="text-muted text-xs p-3">لا توجد صفحات متاحة لهذا الدور</div>';
    /* نخزّن بصمة ما كتبناه فعلاً في الصفحة (بعد التطبيع) حتى لا يدخل المراقب في حلقة */
    nav.setAttribute('data-hub-sig', nav.innerHTML);
    refreshNavCount();
    nav.setAttribute('data-hub-sig', nav.innerHTML);
    /* بعد بناء الشريط (مثلًا بعد تسجيل الدخول) نزامن العرض الحالي حتى تُملأ البطاقات */
    try {
      const cur = (a.getCurrentView && a.getCurrentView()) || '';
      if (cur) { sync(cur); setTitle(cur); }
    } catch (_) { /* تجاهل */ }
  }

  /* الصلاحيات: نضيف صفحات المساحات إلى أدوار المستخدمين المحفوظة */
  function allowHubPages() {
    try {
      const KEY = 'fos_v2_roles';
      const raw = localStorage.getItem(KEY);
      const roles = raw ? JSON.parse(raw) : null;
      if (!Array.isArray(roles) || !roles.length) return;
      const extra = {
        student: ['requests-all', 'study-plan', 'gpa-calc'],
        advisor: ['requests-all'], dean: ['requests-all'], manager: ['requests-all'],
        coordinator: ['requests-all'], vice: ['requests-all'], affairs: ['requests-all'],
        admin: ['requests-all', 'study-plan', 'gpa-calc', 'imports', 'transcripts']
      };
      let changed = false;
      roles.forEach(r => {
        if (!Array.isArray(r.pages)) return;
        (extra[r.id] || []).forEach(p => { if (r.pages.indexOf(p) === -1) { r.pages.push(p); changed = true; } });
      });
      if (changed) {
        localStorage.setItem(KEY, JSON.stringify(roles));
        if (App().loadRoles) App().loadRoles();
      }
    } catch (_) { /* تجاهل */ }
  }

  function setTitle(viewId) {
    const t = TITLES[viewId];
    if (!t) return;
    const el = byId('topbar-title');
    if (el) el.textContent = t;
  }

  function pruneTabs() {
    Object.keys(HUBS).forEach(k => {
      const host = byId('view-hub-' + k);
      if (!host) return;
      host.querySelectorAll('.hub-tab').forEach(b => {
        const v = b.getAttribute('data-hub-tab');
        if (v && !canPage(v)) b.style.display = 'none';
      });
    });
  }

  function bootNavigate() {
    const a = App();
    if (!a || a.__hubNav || typeof a.navigate !== 'function') return;
    const orig = a.navigate;
    a.navigate = function (viewId, push) {
      let id = viewId;
      if (id === 'my-requests' && isStudent() && canPage('requests-all')) id = 'requests-all';
      const out = orig.call(this, id, push);
      try { sync(id); setTitle(id); pruneTabs(); } catch (_) { /* تجاهل */ }
      return out;
    };
    a.__hubNav = true;
  }

  function boot() {
    ensureAdminAccount();
    const a = App();
    if (!a || !a.getCurrentUser || !a.getCurrentUser()) return;
    allowHubPages();
    bootNavigate();
    build();
    pruneTabs();
    const nav = byId('sidebar-nav');
    if (nav) {
      renderNav();
      if (nav.getAttribute('data-hub-obs') !== '1') {
        nav.setAttribute('data-hub-obs', '1');
        try {
          let renders = 0;
          const obs = new MutationObserver(() => {
            if (nav.getAttribute('data-hub-sig') === nav.innerHTML) return;
            renders++;
            if (renders > 200) { obs.disconnect(); return; }
            renderNav();
          });
          obs.observe(nav, { childList: true });
        } catch (_) { /* تجاهل */ }
      }
    }
    try {
      const cur = (a.getCurrentView && a.getCurrentView()) || '';
      if (cur) { sync(cur); setTitle(cur); }
    } catch (_) { /* تجاهل */ }
  }

  ensureAdminAccount();
  try {
    document.addEventListener('submit', function (e) {
      const f = e && e.target;
      if (f && f.id === 'login-form') ensureAdminAccount();
    }, true);
  } catch (_) { /* تجاهل */ }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  let bootTries = 0;
  const bootTimer = setInterval(() => {
    bootTries++;
    const a = App();
    const u = a && a.getCurrentUser && a.getCurrentUser();
    const nav = byId('sidebar-nav');
    if (u && nav && nav.getAttribute('data-hub-obs') === '1') { clearInterval(bootTimer); return; }
    if (bootTries > 240) { clearInterval(bootTimer); return; }
    boot();
  }, 500);
})();
