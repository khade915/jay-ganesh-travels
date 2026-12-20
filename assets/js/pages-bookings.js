/* Jay Ganesh Travels — Bookings list */
(function () {
  'use strict';
  const JGT = window.JGT;
  const { icon, esc, money, num, Store, BOOKING_STATUSES, fmtDate, fmtDateTime, fmtTime } = JGT;

  function render(route) {
    const html = `
      <div class="page">
        <header class="page-head">
          <div>
            <p class="eyebrow">Records</p>
            <h1>Bookings</h1>
            <p class="page-sub">Upcoming trips, assigned drivers and trip fares — with one-click billing once a trip is done.</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-ghost" type="button" id="exportBookings">${icon('download', 16)} Export CSV</button>
            <a class="btn btn-primary" href="#/new-booking">${icon('plus', 17)} New booking</a>
          </div>
        </header>

        <div class="mini-stats" id="bookingStats"></div>

        <section class="card list-card" aria-label="All bookings">
          <div class="list-toolbar">
            <div class="search-field">
              ${icon('search', 17)}
              <input class="input" id="bookingSearch" type="search" placeholder="Search code, customer, route, vehicle…" aria-label="Search bookings" autocomplete="off">
            </div>
            <div class="filter-chips" id="bookingFilters" role="group" aria-label="Filter bookings by status"></div>
          </div>
          <div class="list-count" id="bookingCount"></div>
          <div id="bookingsTableWrap"></div>
        </section>
      </div>`;

    function mount() {
      const state = { search: '', filter: 'all' };
      const statsEl = JGT.$('#bookingStats');
      const filtersEl = JGT.$('#bookingFilters');
      const countEl = JGT.$('#bookingCount');
      const wrap = JGT.$('#bookingsTableWrap');
      const searchEl = JGT.$('#bookingSearch');

      const sortedBookings = () => {
        const rank = { Ongoing: 0, Upcoming: 1, Completed: 2, Cancelled: 3 };
        return Store.data.bookings.slice().sort((a, b) => {
          const r = (rank[a.status] == null ? 9 : rank[a.status]) - (rank[b.status] == null ? 9 : rank[b.status]);
          if (r !== 0) return r;
          const pa = JGT.parseLocalDateTime(a.pickupAt), pb = JGT.parseLocalDateTime(b.pickupAt);
          const ta = pa ? pa.getTime() : 0, tb = pb ? pb.getTime() : 0;
          if (rank[a.status] <= 1) return ta - tb;
          return tb - ta;
        });
      };

      const filteredBookings = () => {
        const q = state.search.trim().toLowerCase();
        return sortedBookings()
          .filter((b) => state.filter === 'all' || b.status === state.filter)
          .filter((b) => {
            if (!q) return true;
            return [b.code, b.customerName, b.customerPhone, b.route, b.vehicleNo, b.driverName, b.packageName, b.pickupAddress].join(' ').toLowerCase().includes(q);
          });
      };

      function renderStats() {
        const all = Store.data.bookings;
        const upcoming = all.filter((b) => b.status === 'Upcoming').length;
        const ongoing = all.filter((b) => b.status === 'Ongoing').length;
        const completed = all.filter((b) => b.status === 'Completed').length;
        statsEl.innerHTML = `
          <div class="mini-stat"><span class="mini-stat-icon stat-icon blue">${icon('calendar', 18)}</span><div><small>Upcoming bookings</small><strong>${upcoming}</strong></div></div>
          <div class="mini-stat"><span class="mini-stat-icon stat-icon gold">${icon('car', 18)}</span><div><small>On the road now</small><strong>${ongoing}</strong></div></div>
          <div class="mini-stat"><span class="mini-stat-icon stat-icon green">${icon('check', 18)}</span><div><small>Completed trips</small><strong>${completed}</strong></div></div>`;
      }

      function renderFilters() {
        const all = Store.data.bookings;
        const counts = { all: all.length, Upcoming: 0, Ongoing: 0, Completed: 0, Cancelled: 0 };
        all.forEach((b) => { if (counts[b.status] != null) counts[b.status] += 1; });
        const defs = [['all', 'All'], ['Upcoming', 'Upcoming'], ['Ongoing', 'Ongoing'], ['Completed', 'Completed'], ['Cancelled', 'Cancelled']];
        filtersEl.innerHTML = defs.map(([key, label]) => `<button type="button" class="filter-chip${state.filter === key ? ' is-active' : ''}" data-filter="${key}" aria-pressed="${state.filter === key}">${label}<span>${counts[key]}</span></button>`).join('');
      }

      function renderTable() {
        const all = Store.data.bookings;
        const list = filteredBookings();
        countEl.innerHTML = `Showing <strong>${list.length}</strong> of <strong>${all.length}</strong> booking${all.length === 1 ? '' : 's'}`;
        if (!all.length) {
          wrap.innerHTML = `<div class="empty list-empty"><span class="empty-icon">${icon('calendar-check', 24)}</span><h3>No bookings yet</h3><p>Reserve a car and driver for an upcoming trip — it will appear here with its status and fare.</p><a class="btn btn-primary" href="#/new-booking">${icon('plus', 16)} Create first booking</a></div>`;
          return;
        }
        if (!list.length) {
          wrap.innerHTML = `<div class="empty list-empty"><span class="empty-icon">${icon('search', 24)}</span><h3>No bookings match your filters</h3><p>Try a different search term or clear the status filter to see every reservation.</p><button class="btn btn-secondary" type="button" id="clearBookingFilters">Clear filters</button></div>`;
          const clearBtn = JGT.$('#clearBookingFilters');
          if (clearBtn) clearBtn.addEventListener('click', () => { state.search = ''; state.filter = 'all'; searchEl.value = ''; renderFilters(); renderTable(); });
          return;
        }
        const rows = list.map((b) => {
          const bill = b.billId ? Store.data.bills.find((x) => x.id === b.billId) : null;
          const stLower = String(b.status || 'Upcoming').toLowerCase();
          const statusOptions = BOOKING_STATUSES.map((s) => `<option value="${s}"${s === b.status ? ' selected' : ''}>${s}</option>`).join('');
          const billAction = bill
            ? `<button class="icon-btn" type="button" data-action="view-bill" data-bill-id="${esc(bill.id)}" aria-label="View invoice ${esc(bill.number)}" title="View invoice ${esc(bill.number)}">${icon('receipt', 17)}</button>`
            : (b.status !== 'Cancelled' ? `<button class="icon-btn" type="button" data-action="bill-booking" data-id="${esc(b.id)}" aria-label="Create bill for ${esc(b.code)}" title="Create bill">${icon('file-plus', 17)}</button>` : '');
          return `<tr data-id="${esc(b.id)}">
            <td><button class="link-btn inv-no" type="button" data-action="view-booking" data-id="${esc(b.id)}">${esc(b.code)}</button><span class="sub">${esc(fmtDate(b.createdAt))}</span></td>
            <td><span class="cell-title"><strong>${esc(b.customerName)}</strong><span>${esc(b.customerPhone || '—')}</span></span></td>
            <td><span class="cell-title"><strong>${esc(b.route || '—')}</strong><span>${esc(fmtDateTime(b.pickupAt))} → ${esc(fmtTime(b.returnAt))}</span></span></td>
            <td><span class="cell-title"><strong>${esc(b.vehicleNo || '—')}</strong><span>${esc(b.driverName || 'Driver not assigned')}</span></span></td>
            <td class="num"><span class="strong">${money(b.tripFare)}</span>${b.packageName ? `<span class="sub">${esc(b.packageName)}</span>` : ''}</td>
            <td><select class="status-select status-${esc(stLower)}" data-status-id="${esc(b.id)}" aria-label="Status for booking ${esc(b.code)}">${statusOptions}</select></td>
            <td>
              <div class="cell-actions">
                <button class="icon-btn icon-btn-wa" type="button" data-action="wa-booking" data-id="${esc(b.id)}" aria-label="Send booking ${esc(b.code)} on WhatsApp" title="Send on WhatsApp">${icon('whatsapp', 17)}</button>
                <button class="icon-btn" type="button" data-action="view-booking" data-id="${esc(b.id)}" aria-label="View booking ${esc(b.code)}" title="View booking">${icon('eye', 17)}</button>
                <button class="icon-btn" type="button" data-action="edit-booking" data-id="${esc(b.id)}" aria-label="Edit booking ${esc(b.code)}" title="Edit booking">${icon('edit', 17)}</button>
                ${billAction}
                <button class="icon-btn icon-btn-danger" type="button" data-action="delete-booking" data-id="${esc(b.id)}" aria-label="Delete booking ${esc(b.code)}" title="Delete booking">${icon('trash', 17)}</button>
              </div>
            </td>
          </tr>`;
        }).join('');
        wrap.innerHTML = `<div class="table-swipe-hint">${icon('arrow-right', 13)}<span>Swipe sideways to see fare, status &amp; actions</span></div><div class="list-table-wrap"><table class="list-table bookings-table">
          <thead><tr><th>Booking</th><th>Customer</th><th>Trip &amp; pickup</th><th>Vehicle &amp; driver</th><th class="num">Trip fare</th><th>Status</th><th style="text-align:right">Actions</th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>`;
        JGT.syncTableHints();
      }

      function refresh() { renderStats(); renderFilters(); renderTable(); if (JGT.updateCounts) JGT.updateCounts(); }

      function handleHighlight() {
        if (!route.query.highlight) return;
        const id = route.query.highlight;
        const row = wrap.querySelector(`tr[data-id="${id}"]`);
        if (row) {
          row.classList.add('row-highlight');
          window.setTimeout(() => { try { row.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { /* noop */ } }, 60);
        }
        JGT.replaceHash('#/bookings');
      }

      filtersEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-filter]');
        if (!btn) return;
        state.filter = btn.dataset.filter;
        renderFilters();
        renderTable();
      });
      searchEl.addEventListener('input', () => { state.search = searchEl.value; renderTable(); });

      wrap.addEventListener('change', (e) => {
        const sel = e.target.closest('[data-status-id]');
        if (!sel) return;
        const b = Store.data.bookings.find((x) => x.id === sel.dataset.statusId);
        if (!b) return;
        const old = b.status, next = sel.value;
        if (old === next) return;
        const now = new Date().toISOString();
        b.status = next; b.updatedAt = now;
        Store.addHistory({ kind: 'booking', action: 'status', title: `${b.code} marked ${next}`, detail: `${b.customerName} · ${b.route}`, at: now, link: `#/bookings?highlight=${b.id}` });
        Store.save();
        refresh();
        JGT.toast('Booking status updated', 'success', `${b.code} is now ${next}.`);
        const nextSel = wrap.querySelector(`[data-status-id="${b.id}"]`);
        if (nextSel) { try { nextSel.focus({ preventScroll: true }); } catch (err) { /* noop */ } }
      });

      wrap.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const action = btn.dataset.action;
        const id = btn.dataset.id;
        if (action === 'view-bill') {
          const billId = btn.dataset.billId;
          if (billId) JGT.navigate(`#/bills?view=${billId}`);
          return;
        }
        const b = Store.data.bookings.find((x) => x.id === id);
        if (!b) return;
        if (action === 'view-booking') {
          JGT.openBookingDetail(id);
        } else if (action === 'wa-booking') {
          JGT.sendWhatsApp(b.customerPhone, JGT.bookingMessage(b));
        } else if (action === 'edit-booking') {
          JGT.navigate(`#/new-booking?edit=${id}`);
        } else if (action === 'bill-booking') {
          JGT.navigate(`#/new-bill?from=${id}`);
        } else if (action === 'delete-booking') {
          JGT.confirmDialog({
            title: 'Delete this booking?', confirmLabel: 'Delete booking', iconName: 'trash',
            message: `Booking <strong>${esc(b.code)}</strong> for <strong>${esc(b.customerName)}</strong> (${esc(fmtDate(b.pickupAt))}) will be removed permanently.${b.billId ? ' The linked invoice will be kept.' : ''}`,
            onConfirm() {
              Store.data.bookings = Store.data.bookings.filter((x) => x.id !== id);
              Store.addHistory({ kind: 'booking', action: 'deleted', title: `Booking ${b.code} deleted`, detail: `${b.customerName} · ${b.route} · ${money(b.tripFare)}`, link: '' });
              Store.save();
              refresh();
              JGT.toast('Booking deleted', 'success', `${b.code} has been removed from your records.`);
            }
          });
        }
      });

      JGT.$('#exportBookings').addEventListener('click', () => {
        const list = filteredBookings();
        if (!list.length) { JGT.toast('Nothing to export', 'info', 'No bookings match the current search or filter.'); return; }
        const head = ['Booking Code', 'Status', 'Customer', 'Phone', 'Pickup Address', 'Route / Drop', 'Vehicle Number', 'Pickup Date & Time', 'Expected Return', 'Driver', 'Driver Phone', 'Saved Package', 'Trip Fare'];
        const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
        const rows = list.map((b) => [b.code, b.status, b.customerName, b.customerPhone, b.pickupAddress, b.route, b.vehicleNo, b.pickupAt, b.returnAt, b.driverName, b.driverPhone, b.packageName, num(b.tripFare)].map(cell).join(','));
        const csv = '\uFEFF' + head.map(cell).join(',') + '\n' + rows.join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `jay-ganesh-bookings-${JGT.todayISO()}.csv`;
        document.body.appendChild(a); a.click(); a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        JGT.toast('CSV exported', 'success', `${list.length} booking${list.length === 1 ? '' : 's'} downloaded.`);
      });

      refresh();
      handleHighlight();
    }

    return { html, mount };
  }

  JGT.registerRoute('bookings', { nav: 'bookings', crumb: 'Bookings', title: 'Bookings', render });
})();
