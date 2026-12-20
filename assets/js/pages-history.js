/* Jay Ganesh Travels — History / activity log */
(function () {
  'use strict';
  const JGT = window.JGT;
  const { icon, esc, Store } = JGT;

  const KIND_META = {
    bill: { label: 'Bill', pill: 'pill-brand', icon: 'receipt' },
    booking: { label: 'Booking', pill: 'pill-upcoming', icon: 'calendar-check' },
    car: { label: 'Fleet', pill: 'pill-completed', icon: 'car' },
    system: { label: 'System', pill: 'pill-neutral', icon: 'history' }
  };
  const ACTION_LABEL = { created: 'Added', updated: 'Updated', deleted: 'Deleted', status: 'Status changed', billed: 'Converted to bill', payment: 'Payment recorded' };

  function dayKey(d) {
    return `${d.getFullYear()}-${JGT.pad(d.getMonth() + 1)}-${JGT.pad(d.getDate())}`;
  }
  function dayLabel(at) {
    const d = new Date(at);
    if (isNaN(d.getTime())) return 'Earlier';
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const k = dayKey(d);
    if (k === dayKey(today)) return 'Today';
    if (k === dayKey(yest)) return 'Yesterday';
    return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  function timeLabel(at) {
    const d = new Date(at);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase();
  }

  function render() {
    const html = `
      <div class="page">
        <header class="page-head">
          <div>
            <p class="eyebrow">Records</p>
            <h1>History</h1>
            <p class="page-sub">A running log of every bill, booking, fleet update and status change — recorded automatically on this device.</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-ghost" type="button" id="exportHistory">${icon('download', 16)} Export CSV</button>
            <a class="btn btn-primary" href="#/new-bill">${icon('plus', 17)} New bill</a>
          </div>
        </header>

        <div class="mini-stats" id="historyStats"></div>

        <section class="card list-card history-card" aria-label="Activity history">
          <div class="list-toolbar">
            <div class="search-field">
              ${icon('search', 17)}
              <input class="input" id="historySearch" type="search" placeholder="Search history — invoice, customer, car…" aria-label="Search history" autocomplete="off">
            </div>
            <div class="filter-chips" id="historyFilters" role="group" aria-label="Filter history by category"></div>
          </div>
          <div class="list-count" id="historyCount"></div>
          <div id="historyListWrap"></div>
        </section>
      </div>`;

    function mount() {
      const state = { search: '', filter: 'all' };
      const statsEl = JGT.$('#historyStats');
      const filtersEl = JGT.$('#historyFilters');
      const countEl = JGT.$('#historyCount');
      const wrap = JGT.$('#historyListWrap');
      const searchEl = JGT.$('#historySearch');

      const allHistory = () => (Array.isArray(Store.data.history) ? Store.data.history.slice() : [])
        .sort((a, b) => new Date(b.at || 0).getTime() - new Date(a.at || 0).getTime());

      const filtered = () => {
        const q = state.search.trim().toLowerCase();
        return allHistory()
          .filter((h) => state.filter === 'all' || h.kind === state.filter)
          .filter((h) => {
            if (!q) return true;
            return [h.title, h.detail, ACTION_LABEL[h.action], KIND_META[h.kind] && KIND_META[h.kind].label].join(' ').toLowerCase().includes(q);
          });
      };

      function renderStats() {
        const all = allHistory();
        const bills = all.filter((h) => h.kind === 'bill').length;
        const bookings = all.filter((h) => h.kind === 'booking').length;
        const cars = all.filter((h) => h.kind === 'car').length;
        statsEl.innerHTML = `
          <div class="mini-stat"><span class="mini-stat-icon stat-icon orange">${icon('receipt', 18)}</span><div><small>Billing events</small><strong>${bills}</strong></div></div>
          <div class="mini-stat"><span class="mini-stat-icon stat-icon blue">${icon('calendar-check', 18)}</span><div><small>Booking events</small><strong>${bookings}</strong></div></div>
          <div class="mini-stat"><span class="mini-stat-icon stat-icon green">${icon('car', 18)}</span><div><small>Fleet events</small><strong>${cars}</strong></div></div>`;
      }

      function renderFilters() {
        const all = allHistory();
        const counts = { all: all.length, bill: 0, booking: 0, car: 0 };
        all.forEach((h) => { if (counts[h.kind] != null) counts[h.kind] += 1; });
        const defs = [['all', 'All'], ['bill', 'Bills'], ['booking', 'Bookings'], ['car', 'Fleet']];
        filtersEl.innerHTML = defs.map(([key, label]) => `<button type="button" class="filter-chip${state.filter === key ? ' is-active' : ''}" data-filter="${key}" aria-pressed="${state.filter === key}">${label}<span>${counts[key]}</span></button>`).join('');
      }

      function renderList() {
        const all = allHistory();
        const list = filtered();
        countEl.innerHTML = `Showing <strong>${list.length}</strong> of <strong>${all.length}</strong> histor${all.length === 1 ? 'y' : 'y'} entr${all.length === 1 ? 'y' : 'ies'}`;
        if (!all.length) {
          wrap.innerHTML = `<div class="empty list-empty"><span class="empty-icon">${icon('history', 24)}</span><h3>No history yet</h3><p>As you raise bills, confirm bookings and update cars, each change will be logged here automatically.</p><a class="btn btn-primary" href="#/new-bill">${icon('plus', 16)} Create a bill</a></div>`;
          return;
        }
        if (!list.length) {
          wrap.innerHTML = `<div class="empty list-empty"><span class="empty-icon">${icon('search', 24)}</span><h3>No history matches your filters</h3><p>Try a different search term or switch back to all categories.</p><button class="btn btn-secondary" type="button" id="clearHistoryFilters">Clear filters</button></div>`;
          const clearBtn = JGT.$('#clearHistoryFilters');
          if (clearBtn) clearBtn.addEventListener('click', () => { state.search = ''; state.filter = 'all'; searchEl.value = ''; renderFilters(); renderList(); });
          return;
        }
        // Group by day while preserving newest-first order
        const groups = [];
        list.forEach((h) => {
          const label = dayLabel(h.at);
          let g = groups.find((x) => x.label === label);
          if (!g) { g = { label, items: [] }; groups.push(g); }
          g.items.push(h);
        });
        wrap.innerHTML = `<div class="history-groups">${groups.map((g) => `
          <div class="history-day">
            <div class="history-day-head"><h3>${esc(g.label)}</h3><span>${g.items.length} event${g.items.length === 1 ? '' : 's'}</span></div>
            <div class="history-items">
              ${g.items.map((h) => {
                const km = KIND_META[h.kind] || KIND_META.system;
                const action = h.action || 'updated';
                return `<div class="history-item${action === 'deleted' ? ' is-deleted' : ''}">
                  <span class="history-icon kind-${esc(h.kind)} action-${esc(action)}">${icon(km.icon, 19)}</span>
                  <div class="history-main">
                    <div class="history-title-row"><strong>${esc(h.title)}</strong><span class="pill ${km.pill} no-dot">${km.label}</span></div>
                    ${h.detail ? `<p>${esc(h.detail)}</p>` : ''}
                    <div class="history-meta">${icon('clock', 12)}<span>${esc(timeLabel(h.at))}</span><span class="dot-sep">·</span><span>${esc(ACTION_LABEL[action] || 'Updated')}</span></div>
                  </div>
                  ${h.link ? `<a class="history-link" href="${esc(h.link)}" aria-label="Open record: ${esc(h.title)}" title="Open record">${icon('arrow-up-right', 17)}</a>` : ''}
                </div>`;
              }).join('')}
            </div>
          </div>`).join('')}</div>`;
      }

      function refresh() { renderStats(); renderFilters(); renderList(); if (JGT.updateCounts) JGT.updateCounts(); }

      filtersEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-filter]');
        if (!btn) return;
        state.filter = btn.dataset.filter;
        renderFilters();
        renderList();
      });
      searchEl.addEventListener('input', () => { state.search = searchEl.value; renderList(); });

      JGT.$('#exportHistory').addEventListener('click', () => {
        const list = filtered();
        if (!list.length) { JGT.toast('Nothing to export', 'info', 'No history entries match the current search or filter.'); return; }
        const head = ['Time', 'Category', 'Action', 'Title', 'Details'];
        const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
        const rows = list.map((h) => [
          new Date(h.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }),
          (KIND_META[h.kind] || KIND_META.system).label, ACTION_LABEL[h.action] || h.action || '', h.title, h.detail
        ].map(cell).join(','));
        const csv = '\uFEFF' + head.map(cell).join(',') + '\n' + rows.join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `jay-ganesh-history-${JGT.todayISO()}.csv`;
        document.body.appendChild(a); a.click(); a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        JGT.toast('CSV exported', 'success', `${list.length} history entr${list.length === 1 ? 'y' : 'ies'} downloaded.`);
      });

      refresh();
    }

    return { html, mount };
  }

  JGT.registerRoute('history', { nav: 'history', crumb: 'History', title: 'History', render });
})();
