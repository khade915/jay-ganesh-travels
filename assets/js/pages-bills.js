/* Jay Ganesh Travels — Bills list */
(function () {
  'use strict';
  const JGT = window.JGT;
  const { icon, esc, money, num, Store, billSubtotal, billTotal, billStatus, fmtDate, chargeLabel } = JGT;

  function render(route) {
    const html = `
      <div class="page">
        <header class="page-head">
          <div>
            <p class="eyebrow">Records</p>
            <h1>Bills</h1>
            <p class="page-sub">Every invoice raised, with balances at a glance and print-ready PDF copies.</p>
          </div>
          <div class="page-actions">
            <button class="btn btn-ghost" type="button" id="exportBills">${icon('download', 16)} Export CSV</button>
            <a class="btn btn-primary" href="#/new-bill">${icon('plus', 17)} New bill</a>
          </div>
        </header>

        <div class="mini-stats" id="billStats"></div>

        <section class="card list-card" aria-label="All bills">
          <div class="list-toolbar">
            <div class="search-field">
              ${icon('search', 17)}
              <input class="input" id="billSearch" type="search" placeholder="Search invoice, customer, route…" aria-label="Search bills" autocomplete="off">
            </div>
            <div class="filter-chips" id="billFilters" role="group" aria-label="Filter bills by payment status"></div>
          </div>
          <div class="list-count" id="billCount"></div>
          <div id="billsTableWrap"></div>
        </section>
      </div>`;

    function mount() {
      const state = { search: '', filter: 'all' };
      const statsEl = JGT.$('#billStats');
      const filtersEl = JGT.$('#billFilters');
      const countEl = JGT.$('#billCount');
      const wrap = JGT.$('#billsTableWrap');
      const searchEl = JGT.$('#billSearch');

      const filteredBills = () => {
        const q = state.search.trim().toLowerCase();
        return Store.data.bills
          .filter((b) => state.filter === 'all' || billStatus(b) === state.filter)
          .filter((b) => {
            if (!q) return true;
            return [b.number, b.customerName, b.customerPhone, b.route, b.regNo, b.vehicleModel, b.driverName].join(' ').toLowerCase().includes(q);
          })
          .sort((a, b) => String(b.invoiceDate || '').localeCompare(String(a.invoiceDate || '')) || String(b.number || '').localeCompare(String(a.number || '')));
      };

      function renderStats() {
        const bills = Store.data.bills;
        const total = bills.reduce((s, b) => s + billSubtotal(b), 0);
        const collected = bills.reduce((s, b) => s + Math.min(num(b.advance), billSubtotal(b)), 0);
        const due = bills.reduce((s, b) => s + billTotal(b), 0);
        statsEl.innerHTML = `
          <div class="mini-stat"><span class="mini-stat-icon stat-icon orange">${icon('wallet', 18)}</span><div><small>Total billed</small><strong>${money(total)}</strong></div></div>
          <div class="mini-stat"><span class="mini-stat-icon stat-icon green">${icon('trending-up', 18)}</span><div><small>Advances collected</small><strong>${money(collected)}</strong></div></div>
          <div class="mini-stat"><span class="mini-stat-icon stat-icon gold">${icon('clock', 18)}</span><div><small>Outstanding balance</small><strong>${money(due)}</strong></div></div>`;
      }

      function renderFilters() {
        const bills = Store.data.bills;
        const counts = { all: bills.length, paid: 0, partial: 0, unpaid: 0 };
        bills.forEach((b) => { counts[billStatus(b)] += 1; });
        const defs = [['all', 'All'], ['paid', 'Paid'], ['partial', 'Partial'], ['unpaid', 'Unpaid']];
        filtersEl.innerHTML = defs.map(([key, label]) => `<button type="button" class="filter-chip${state.filter === key ? ' is-active' : ''}" data-filter="${key}" aria-pressed="${state.filter === key}">${label}<span>${counts[key]}</span></button>`).join('');
      }

      function renderTable() {
        const all = Store.data.bills;
        const list = filteredBills();
        countEl.innerHTML = `Showing <strong>${list.length}</strong> of <strong>${all.length}</strong> bill${all.length === 1 ? '' : 's'}`;
        if (!all.length) {
          wrap.innerHTML = `<div class="empty list-empty"><span class="empty-icon">${icon('receipt', 24)}</span><h3>No bills yet</h3><p>Raise your first invoice after a trip and it will show up here with its payment status.</p><a class="btn btn-primary" href="#/new-bill">${icon('plus', 16)} Create first bill</a></div>`;
          return;
        }
        if (!list.length) {
          wrap.innerHTML = `<div class="empty list-empty"><span class="empty-icon">${icon('search', 24)}</span><h3>No bills match your filters</h3><p>Try a different search term or clear the status filter to see all invoices.</p><button class="btn btn-secondary" type="button" id="clearBillFilters">Clear filters</button></div>`;
          const clearBtn = JGT.$('#clearBillFilters');
          if (clearBtn) clearBtn.addEventListener('click', () => { state.search = ''; state.filter = 'all'; searchEl.value = ''; renderFilters(); renderTable(); });
          return;
        }
        const rows = list.map((b) => {
          const subtotal = billSubtotal(b), bal = billTotal(b), st = billStatus(b);
          return `<tr data-id="${esc(b.id)}">
            <td><button class="link-btn inv-no" type="button" data-action="view-bill" data-id="${esc(b.id)}">${esc(b.number)}</button><span class="sub">${esc(fmtDate(b.invoiceDate))}</span></td>
            <td><span class="cell-title"><strong>${esc(b.customerName)}</strong><span>${esc(b.customerPhone || 'Phone not added')}</span></span></td>
            <td><span class="cell-title"><strong>${esc(b.route || '—')}</strong><span>${esc([b.vehicleModel, b.regNo].filter(Boolean).join(' · ') || '—')}</span></span></td>
            <td><span class="cell-title"><strong>${esc(fmtDate(b.tripDate))}</strong>${b.tripEndDate && String(b.tripEndDate).slice(0, 10) !== String(b.tripDate || '').slice(0, 10) ? `<span>to ${esc(fmtDate(b.tripEndDate))}</span>` : ''}</span></td>
            <td class="num"><span class="strong">${money(subtotal)}</span>${num(b.advance) > 0 ? `<span class="sub">Adv. ${money(b.advance)}</span>` : ''}</td>
            <td class="num"><span class="strong"${bal > 0 ? '' : ' style="color:var(--success)"'}>${bal > 0 ? money(bal) : 'Cleared'}</span></td>
            <td><span class="pill pill-${st}">${JGT.INVOICE_STATUS_LABEL[st]}</span></td>
            <td>
              <div class="cell-actions">
                <button class="icon-btn icon-btn-wa" type="button" data-action="wa-bill" data-id="${esc(b.id)}" aria-label="Send invoice PDF ${esc(b.number)} on WhatsApp" title="Send invoice PDF on WhatsApp">${icon('whatsapp', 17)}</button>
                <button class="icon-btn" type="button" data-action="view-bill" data-id="${esc(b.id)}" aria-label="View invoice ${esc(b.number)}" title="View invoice">${icon('eye', 17)}</button>
                <button class="icon-btn" type="button" data-action="edit-bill" data-id="${esc(b.id)}" aria-label="Edit invoice ${esc(b.number)}" title="Edit invoice">${icon('edit', 17)}</button>
                <button class="icon-btn icon-btn-danger" type="button" data-action="delete-bill" data-id="${esc(b.id)}" aria-label="Delete invoice ${esc(b.number)}" title="Delete invoice">${icon('trash', 17)}</button>
              </div>
            </td>
          </tr>`;
        }).join('');
        wrap.innerHTML = `<div class="table-swipe-hint">${icon('arrow-right', 13)}<span>Swipe sideways to see totals, status &amp; actions</span></div><div class="list-table-wrap"><table class="list-table bills-table">
          <thead><tr><th>Invoice</th><th>Customer</th><th>Trip &amp; vehicle</th><th>Trip date</th><th class="num">Total</th><th class="num">Balance</th><th>Status</th><th style="text-align:right">Actions</th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>`;
        JGT.syncTableHints();
      }

      function refresh() { renderStats(); renderFilters(); renderTable(); if (JGT.updateCounts) JGT.updateCounts(); }

      filtersEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-filter]');
        if (!btn) return;
        state.filter = btn.dataset.filter;
        renderFilters();
        renderTable();
      });
      searchEl.addEventListener('input', () => { state.search = searchEl.value; renderTable(); });

      /* Prepare the PDF as soon as a WhatsApp button is hovered, focused or touched, so sharing is quick. */
      const prewarmBill = (e) => {
        const btn = e.target && e.target.closest ? e.target.closest('[data-action="wa-bill"]') : null;
        if (!btn || !wrap.contains(btn) || !JGT.warmInvoicePDF) return;
        const bill = Store.data.bills.find((b) => b.id === btn.dataset.id);
        if (bill) JGT.warmInvoicePDF(bill);
      };
      wrap.addEventListener('pointerover', prewarmBill);
      wrap.addEventListener('focusin', prewarmBill);
      wrap.addEventListener('touchstart', prewarmBill, { passive: true });

      wrap.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const id = btn.dataset.id;
        const action = btn.dataset.action;
        const bill = Store.data.bills.find((b) => b.id === id);
        if (!bill) return;
        if (action === 'view-bill') {
          JGT.replaceHash(`#/bills?view=${id}`);
          JGT.openInvoice(id, { onClose: () => { if (JGT.parseHash().query.view) JGT.replaceHash('#/bills'); } });
        } else if (action === 'wa-bill') {
          JGT.shareInvoicePDF(bill, btn);
        } else if (action === 'edit-bill') {
          JGT.navigate(`#/new-bill?edit=${id}`);
        } else if (action === 'delete-bill') {
          JGT.confirmDialog({
            title: 'Delete this bill?', confirmLabel: 'Delete bill', iconName: 'trash',
            message: `Invoice <strong>${esc(bill.number)}</strong> for <strong>${esc(bill.customerName)}</strong> (${money(billSubtotal(bill))}) will be removed permanently.`,
            onConfirm() {
              const db = Store.data;
              db.bills = db.bills.filter((b) => b.id !== id);
              db.bookings.forEach((bk) => { if (bk.billId === id) bk.billId = null; });
              Store.addHistory({ kind: 'bill', action: 'deleted', title: `Invoice ${bill.number} deleted`, detail: `${bill.customerName} · ${bill.route} · ${money(billSubtotal(bill))}`, link: '' });
              Store.save();
              refresh();
              JGT.toast('Bill deleted', 'success', `${bill.number} has been removed from your records.`);
            }
          });
        }
      });

      JGT.$('#exportBills').addEventListener('click', () => {
        const list = filteredBills();
        if (!list.length) { JGT.toast('Nothing to export', 'info', 'No bills match the current search or filter.'); return; }
        const head = ['Invoice No', 'Invoice Date', 'Customer', 'Phone', 'Vehicle', 'Registration', 'Route / Trip', 'Trip Start Date', 'Trip End Date', 'KM Travelled', 'Duration', 'Driver', 'Charges', 'Subtotal', 'Advance', 'Balance', 'Status', 'Notes'];
        const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
        const rows = list.map((b) => [
          b.number, b.invoiceDate, b.customerName, b.customerPhone, `${b.vehicleModel} (${b.vehicleType})`, b.regNo, b.route, b.tripDate, b.tripEndDate || '', b.kmTravelled, b.duration, b.driverName,
          (b.charges || []).map((c) => `${chargeLabel(c)}: ${num(c.amount)}`).join('; '), billSubtotal(b), num(b.advance), billTotal(b), JGT.INVOICE_STATUS_LABEL[billStatus(b)], b.notes
        ].map(cell).join(','));
        const csv = '\uFEFF' + head.map(cell).join(',') + '\n' + rows.join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `jay-ganesh-bills-${JGT.todayISO()}.csv`;
        document.body.appendChild(a); a.click(); a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        JGT.toast('CSV exported', 'success', `${list.length} bill${list.length === 1 ? '' : 's'} downloaded.`);
      });

      refresh();

      /* On phones, prepare the first few invoices quietly so tapping WhatsApp opens the share sheet instantly. */
      if (JGT.canShareInvoicePDF && JGT.canShareInvoicePDF()) {
        const warm = filteredBills().slice(0, 3);
        window.setTimeout(() => {
          if (!document.body.contains(wrap)) return;
          warm.reduce((chain, b) => chain.then(() => (JGT.warmInvoicePDF ? JGT.warmInvoicePDF(b) : false)), Promise.resolve());
        }, 900);
      }

      if (route.query.view) {
        const ok = JGT.openInvoice(route.query.view, { onClose: () => { if (JGT.parseHash().query.view) JGT.replaceHash('#/bills'); } });
        if (!ok) JGT.replaceHash('#/bills');
      }
    }

    return { html, mount };
  }

  JGT.registerRoute('bills', { nav: 'bills', crumb: 'Bills', title: 'Bills', render });
})();
