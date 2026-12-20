/* Jay Ganesh Travels — core UI, icons, modal & router */
(function () {
  'use strict';
  const JGT = window.JGT;
  const { esc, uid } = JGT;

  /* ---------- Icons (stroke, 24px grid) ---------- */
  const ICONS = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m5 12.5 4.2 4.2L19 6.8"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    printer: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7" rx="1"/>',
    download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 11h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    car: '<path d="M5 17h14M3 17v-4l2-5a2 2 0 0 1 1.9-1.2h10.2A2 2 0 0 1 19 8l2 5v4h-2M7 17a2 2 0 1 0 4 0M13 17a2 2 0 1 0 4 0"/><path d="M3.5 13h17"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
    'map-pin': '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    route: '<circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="5" r="2.2"/><path d="M8.2 19H15a4 4 0 0 0 0-8H9a4 4 0 0 1 0-8h5.8"/>',
    receipt: '<path d="M5 3h14v18l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21V3Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    'file-plus': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M12 18v-6M9 15h6"/>',
    'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    'calendar-plus': '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 11h18M12 14v5M9.5 16.5h5"/>',
    'calendar-check': '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 11h18m-12.5 5 2.2 2.2 4.5-4.5"/>',
    wallet: '<path d="M20 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/><path d="M16 12h.01"/>',
    'trending-up': '<path d="m3 17 6-6 4 4 8-8M15 7h6v6"/>',
    'arrow-right': '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    'arrow-left': '<path d="M19 12H5m6 6-6-6 6-6"/>',
    'arrow-up-right': '<path d="M7 17 17 7M8 7h9v9"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-right': '<path d="m9 6 6 6-6 6"/>',
    sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    alert: '<path d="M10.3 3.6 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3.5 2"/>',
    banknote: '<rect x="2" y="6" width="20" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 12h.01M18 12h.01"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 8h1M14 8h1M9 12h1M14 12h1M9 16h1M14 16h1"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8Z"/>',
    stamp: '<circle cx="12" cy="9" r="5"/><path d="M9 14h6l1.5 5h-9L9 14ZM4 21h16"/>',
    'rotate-ccw': '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',
    phonecall: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
    'map': '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6ZM9 3v15M15 6v15"/>',
    ticket: '<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z"/><path d="M14 6v2M14 11v2M14 16v2"/>',
    whatsapp: '<path d="M20.5 3.5A11 11 0 0 0 3.7 17.6L2.5 22l4.5-1.2A11 11 0 1 0 20.5 3.5Z"/><path d="M8.6 7.4c-.3.7-.2 1.7.4 2.8.7 1.3 1.8 2.3 3.1 2.9 1 .4 1.9.4 2.4.1l.7-.9-1.9-1.1-.7.6c-1-.3-1.9-1.2-2.3-2.2l.6-.7-1.1-1.9-1.2.4Z"/>'
  };
  function icon(name, size = 18, extraClass = '') {
    return `<svg class="icon${extraClass ? ' ' + extraClass : ''}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  }

  /* ---------- DOM shortcuts ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- Toasts ---------- */
  function toast(message, tone = 'success', detail = '') {
    const stack = $('#toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast toast-${tone}`;
    const ic = tone === 'error' ? 'alert' : tone === 'info' ? 'info' : 'check';
    el.innerHTML = `<span class="toast-icon">${icon(ic, 16)}</span><div><strong>${esc(message)}</strong>${detail ? `<span>${esc(detail)}</span>` : ''}</div>`;
    stack.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    window.setTimeout(() => {
      el.classList.remove('show');
      window.setTimeout(() => el.remove(), 320);
    }, 3900);
  }

  /* ---------- Modal system ---------- */
  let activeModal = null;

  function openModal(opts) {
    const o = Object.assign({ title: '', html: '', size: 'md', headless: false, flush: false, className: '', ariaLabel: '', bodyClass: '', onMount: null, onClose: null }, opts);
    closeModal(true);
    const root = $('#modalRoot');
    const previous = document.activeElement;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const cls = ['modal', o.size === 'sm' ? 'modal-sm' : o.size === 'lg' ? 'modal-lg' : '', o.className].filter(Boolean).join(' ');
    let inner;
    if (o.headless) {
      inner = `<div class="${cls}" role="dialog" aria-modal="true" aria-label="${esc(o.ariaLabel || o.title)}" tabindex="-1">${o.html}</div>`;
    } else {
      inner = `<div class="${cls}" role="dialog" aria-modal="true" aria-labelledby="modalTitle" tabindex="-1">
        <div class="modal-head"><h2 id="modalTitle">${esc(o.title)}</h2><button class="icon-btn" type="button" data-modal-close aria-label="Close dialog">${icon('x', 20)}</button></div>
        <div class="modal-body${o.flush ? ' flush' : ''}">${o.html}</div>
      </div>`;
    }
    backdrop.innerHTML = inner;
    root.appendChild(backdrop);
    document.body.classList.add('modal-open');
    if (o.bodyClass) document.body.classList.add(o.bodyClass);
    const modalEl = backdrop.firstElementChild;
    activeModal = { backdrop, modalEl, previous, onClose: o.onClose, bodyClass: o.bodyClass };
    backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) closeModal(); });
    $$('[data-modal-close]', modalEl).forEach((b) => b.addEventListener('click', () => closeModal()));
    if (typeof o.onMount === 'function') o.onMount(modalEl, closeModal);
    window.setTimeout(() => {
      if (!activeModal || activeModal.modalEl !== modalEl) return;
      const first = modalEl.querySelector('[data-autofocus]') || modalEl.querySelector('.modal-body button, .modal-body input, .modal-body select, .modal-body textarea') || modalEl;
      if (first && typeof first.focus === 'function') first.focus({ preventScroll: true });
      else modalEl.focus({ preventScroll: true });
    }, 30);
  }

  function closeModal(immediate = false) {
    if (!activeModal) return;
    const m = activeModal;
    activeModal = null;
    if (m.backdrop && m.backdrop.parentNode) m.backdrop.remove();
    if (!document.querySelector('.modal-backdrop')) document.body.classList.remove('modal-open');
    if (m.bodyClass) document.body.classList.remove(m.bodyClass);
    if (!immediate) {
      if (m.previous && document.contains(m.previous) && typeof m.previous.focus === 'function') {
        try { m.previous.focus({ preventScroll: true }); } catch (e) { /* noop */ }
      }
      if (typeof m.onClose === 'function') m.onClose();
    }
  }

  document.addEventListener('keydown', (e) => {
    if (!activeModal) return;
    if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
    if (e.key === 'Tab') {
      const focusables = $$('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', activeModal.modalEl)
        .filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!focusables.length) { e.preventDefault(); activeModal.modalEl.focus(); return; }
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === activeModal.modalEl)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  function confirmDialog(opts) {
    const o = Object.assign({ title: 'Are you sure?', message: '', confirmLabel: 'Confirm', cancelLabel: 'Cancel', tone: 'danger', iconName: 'trash', onConfirm: null }, opts);
    const html = `
      <div class="confirm-icon${o.tone === 'brand' ? ' is-brand' : ''}">${icon(o.iconName, 22)}</div>
      <p class="modal-copy">${o.message}</p>
      <div class="modal-actions">
        <button class="btn btn-secondary" type="button" data-modal-close data-autofocus>${esc(o.cancelLabel)}</button>
        <button class="btn ${o.tone === 'brand' ? 'btn-primary' : 'btn-danger'}" type="button" id="confirmAction">${esc(o.confirmLabel)}</button>
      </div>`;
    openModal({
      title: o.title, size: 'sm', html,
      onMount(modal, close) {
        $('#confirmAction', modal).addEventListener('click', () => {
          closeModal(true);
          if (typeof o.onConfirm === 'function') o.onConfirm();
        });
      }
    });
  }

  /* ---------- Router & shell ---------- */
  const routes = {};
  let cleanups = [];
  function onCleanup(fn) { if (typeof fn === 'function') cleanups.push(fn); }
  function runCleanups() { cleanups.forEach((fn) => { try { fn(); } catch (e) { /* noop */ } }); cleanups = []; }

  function registerRoute(name, def) { routes[name] = def; }

  function parseHash() {
    let raw = window.location.hash.replace(/^#\/?/, '');
    if (!raw) raw = 'overview';
    const qi = raw.indexOf('?');
    let path = qi >= 0 ? raw.slice(0, qi) : raw;
    const qs = qi >= 0 ? raw.slice(qi + 1) : '';
    path = path.replace(/\/+$/, '');
    const query = {};
    new URLSearchParams(qs).forEach((v, k) => { query[k] = v; });
    return { name: path || 'overview', query, raw };
  }

  function navigate(hash) {
    if (!hash) return;
    if (window.location.hash === hash) renderRoute();
    else window.location.hash = hash;
  }

  function replaceHash(hash) {
    try { window.history.replaceState(null, '', hash); } catch (e) { /* file:// may refuse in some browsers */ }
  }

  function closeSidebar() {
    document.body.classList.remove('sidebar-open');
    const btn = $('#menuBtn'); if (btn) btn.setAttribute('aria-expanded', 'false');
    const scrim = $('#sidebarScrim'); if (scrim) scrim.hidden = true;
  }
  function openSidebar() {
    document.body.classList.add('sidebar-open');
    const btn = $('#menuBtn'); if (btn) btn.setAttribute('aria-expanded', 'true');
    const scrim = $('#sidebarScrim'); if (scrim) scrim.hidden = false;
    const closeBtn = $('#sidebarClose'); if (closeBtn) closeBtn.focus();
  }

  function updateCounts() {
    const db = JGT.Store.data;
    const set = (id, n) => { const el = document.getElementById(id); if (el) el.textContent = n; };
    set('count-bills', db.bills.length);
    set('count-bookings', db.bookings.length);
    set('count-cars', db.cars.length);
    set('count-history', (db.history || []).length);
  }

  function syncTableHints() {
    $$('.list-card').forEach((card) => {
      const scroller = card.querySelector('.list-table-wrap');
      const hint = card.querySelector('.table-swipe-hint');
      if (!scroller || !hint) return;
      hint.hidden = scroller.scrollWidth <= scroller.clientWidth + 4;
    });
  }

  function renderRoute() {
    closeModal(true);
    runCleanups();
    closeSidebar();
    const route = parseHash();
    const def = routes[route.name];
    const app = $('#app');
    if (!def) {
      replaceHash('#/overview');
      return renderRoute();
    }
    const view = def.render(route);
    const meta = Object.assign({ crumb: route.name, title: '' }, def.meta ? def.meta(route) : def);
    document.title = `${meta.title} · Jay Ganesh Travels`;
    const crumb = $('#crumbCurrent'); if (crumb) crumb.textContent = meta.crumb;
    const navKey = typeof def.nav === 'function' ? def.nav(route) : (def.nav || route.name);
    $$('.nav-link').forEach((a) => {
      const active = a.dataset.nav === navKey;
      a.classList.toggle('is-active', active);
      if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    updateCounts();
    app.innerHTML = view.html;
    window.scrollTo(0, 0);
    if (typeof view.mount === 'function') view.mount();
    syncTableHints();
  }

  function start() {
    JGT.Store.load();
    // Topbar date
    const dateEl = $('#topbarDate');
    if (dateEl) {
      const d = new Date();
      dateEl.textContent = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    }
    const menuBtn = $('#menuBtn'), sidebarClose = $('#sidebarClose'), scrim = $('#sidebarScrim');
    if (menuBtn) menuBtn.addEventListener('click', openSidebar);
    if (sidebarClose) sidebarClose.addEventListener('click', () => { closeSidebar(); if (menuBtn) menuBtn.focus(); });
    if (scrim) scrim.addEventListener('click', closeSidebar);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('sidebar-open') && !activeModal) { closeSidebar(); if (menuBtn) menuBtn.focus(); }
    });
    $$('.nav-link').forEach((a) => a.addEventListener('click', () => { closeSidebar(); }));
    if (!window.location.hash) replaceHash('#/overview');
    window.addEventListener('hashchange', renderRoute);
    window.addEventListener('resize', syncTableHints);
    renderRoute();
  }

  Object.assign(JGT, {
    ICONS, icon, $, $$, toast, openModal, closeModal, confirmDialog,
    registerRoute, parseHash, navigate, replaceHash, closeSidebar, updateCounts, syncTableHints, renderRoute, onCleanup, start,
    getActiveModal: () => activeModal
  });
})();
