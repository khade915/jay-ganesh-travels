/* Jay Ganesh Travels — Overview dashboard */
(function () {
  'use strict';
  const JGT = window.JGT;
  const { icon, esc, money, compactMoney, num, Store, billSubtotal, billTotal, billStatus, fmtDate, fmtDateShort, fmtTime, parseLocalDateTime, parseDateOnly } = JGT;

  function monthlySeries() {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: `${d.getFullYear()}-${JGT.pad(d.getMonth() + 1)}`, label: d.toLocaleDateString('en-IN', { month: 'short' }), year: d.getFullYear(), total: 0, count: 0 });
    }
    Store.data.bills.forEach((b) => {
      const key = String(b.invoiceDate || '').slice(0, 7);
      const m = months.find((x) => x.key === key);
      if (m) { m.total += billSubtotal(b); m.count += 1; }
    });
    return months;
  }

  function render() {
    const db = Store.data;
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    const todayLabel = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
    const months = monthlySeries();
    const current = months[months.length - 1];
    const total6 = months.reduce((s, m) => s + m.total, 0);
    const maxMonth = Math.max(1, ...months.map((m) => m.total));

    const totalBilled = db.bills.reduce((s, b) => s + billSubtotal(b), 0);
    const outstanding = db.bills.reduce((s, b) => s + billTotal(b), 0);
    const dueCount = db.bills.filter((b) => billTotal(b) > 0).length;

    const statusRank = { Ongoing: 0, Upcoming: 1 };
    const upcoming = db.bookings
      .filter((b) => statusRank[b.status] != null)
      .sort((a, b) => new Date(a.pickupAt).getTime() - new Date(b.pickupAt).getTime());
    const nextTrip = upcoming[0] || null;

    const totalPkgs = db.cars.reduce((s, c) => s + ((c.packages || []).length), 0);
    const fleetTypes = new Set(db.cars.map((c) => c.type)).size;

    const recentBills = db.bills.slice().sort((a, b) => String(b.invoiceDate || '').localeCompare(String(a.invoiceDate || '')) || String(b.number || '').localeCompare(String(a.number || ''))).slice(0, 5);
    const latestHistory = (db.history || []).slice().sort((a, b) => new Date(b.at || 0).getTime() - new Date(a.at || 0).getTime())[0] || null;

    /* Hero next-trip card */
    let routeCard;
    if (nextTrip) {
      const p = parseLocalDateTime(nextTrip.pickupAt);
      routeCard = `<div class="hero-route">
        <div class="hero-route-head"><span>Next trip on the calendar</span><span>${esc(nextTrip.code)}</span></div>
        <div class="route-track">
          <span class="route-point">${icon('map-pin', 14)}</span>
          <span class="route-line"><span class="car-dot">${icon('car', 14)}</span></span>
          <span class="route-point end">${icon('route', 14)}</span>
        </div>
        <div class="hero-route-meta">
          <div><strong>${esc(nextTrip.customerName)}</strong><small>${esc(nextTrip.route)}</small></div>
          <div class="hero-mini-date"><strong>${p ? p.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '—'}</strong><small>${esc(fmtTime(nextTrip.pickupAt))} · ${esc(nextTrip.vehicleNo)}</small></div>
        </div>
      </div>`;
    } else {
      routeCard = `<div class="hero-route">
        <div class="hero-route-head"><span>Next trip on the calendar</span></div>
        <div class="hero-route-empty">${icon('calendar-plus', 20)}<span>No upcoming trips yet. Add a booking and it will show up right here.</span></div>
      </div>`;
    }

    /* Chart columns */
    const chartCols = months.map((m, i) => {
      const pct = m.total > 0 ? Math.max(9, Math.round((m.total / maxMonth) * 100)) : 3;
      const isCurrent = i === months.length - 1;
      const tip = `${m.label} ${m.year} · ${money(m.total)} · ${m.count} invoice${m.count === 1 ? '' : 's'}`;
      return `<div class="chart-col${isCurrent ? ' is-current' : ''}">
        <div class="chart-bar-wrap">
          <div class="chart-bar" style="height:${pct}%" title="${esc(tip)}"><span class="chart-tip">${esc(money(m.total))}</span></div>
        </div>
        <div class="chart-x">${esc(m.label)}<small>${isCurrent ? 'This month' : `${m.count} inv.`}</small></div>
      </div>`;
    }).join('');

    /* Upcoming trips */
    const tripItems = upcoming.slice(0, 4).map((b) => {
      const p = parseLocalDateTime(b.pickupAt);
      const day = p ? String(p.getDate()).padStart(2, '0') : '—';
      const mon = p ? p.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase() : '';
      const cls = 'pill-' + String(b.status).toLowerCase();
      return `<a class="trip-item" href="#/bookings?highlight=${esc(b.id)}">
        <span class="trip-date"><strong>${day}</strong><span>${esc(mon)}</span></span>
        <span class="trip-main">
          <strong>${esc(b.customerName)}</strong>
          <span>${esc(b.route)}</span>
          <span class="trip-sub">${esc(fmtTime(b.pickupAt))} pickup<span class="dot-sep">·</span>${esc(b.vehicleNo)}${b.driverName ? `<span class="dot-sep">·</span>${esc(b.driverName)}` : ''}</span>
        </span>
        <span class="trip-side"><strong>${money(b.tripFare)}</strong><span class="pill ${cls}">${esc(b.status)}</span></span>
      </a>`;
    }).join('') || `<div class="empty" style="padding:26px 14px 18px"><span class="empty-icon">${icon('calendar-plus', 22)}</span><h3>No upcoming trips</h3><p>Your confirmed reservations will appear here as the trip date comes closer.</p><a class="btn btn-primary btn-sm" href="#/new-booking">${icon('plus', 15)} New booking</a></div>`;

    /* Recent invoices */
    const recentRows = recentBills.map((b) => {
      const st = billStatus(b), bal = billTotal(b);
      return `<tr>
        <td><a class="link-btn inv-no" href="#/bills?view=${esc(b.id)}">${esc(b.number)}</a></td>
        <td><span class="cell-title"><strong>${esc(b.customerName)}</strong><span>${esc(b.route || '—')}</span></span></td>
        <td style="white-space:nowrap">${esc(fmtDate(b.tripDate))}</td>
        <td class="num strong">${money(billSubtotal(b))}</td>
        <td><span class="pill pill-${st}">${JGT.INVOICE_STATUS_LABEL[st]}</span></td>
      </tr>`;
    }).join('');
    const recentBlock = recentBills.length
      ? `<div class="table-scroll"><table class="data-table">
          <thead><tr><th>Invoice</th><th>Customer</th><th>Trip date</th><th class="num">Total</th><th>Status</th></tr></thead>
          <tbody>${recentRows}</tbody>
        </table></div>`
      : `<div class="empty" style="padding:28px 14px"><span class="empty-icon">${icon('receipt', 22)}</span><h3>No invoices yet</h3><p>Create your first bill and it will show up here.</p><a class="btn btn-primary btn-sm" href="#/new-bill">${icon('plus', 15)} New bill</a></div>`;

    const html = `
      <div class="page">
        <section class="hero" aria-label="Welcome">
          <div>
            <span class="hero-eyebrow"><span class="dot"></span>${esc(todayLabel)}</span>
            <h1>${greeting}, <em>Shubham.</em></h1>
            <p>Here's how Jay Ganesh Travels is moving today — bookings, invoices and your fleet in one calm view.</p>
            <div class="hero-actions">
              <a class="btn btn-primary btn-lg" href="#/new-bill">${icon('plus', 17)} Create new bill</a>
              <a class="btn btn-outline-cream btn-lg" href="#/new-booking">${icon('calendar-plus', 17)} New booking</a>
            </div>
          </div>
          <div class="hero-side">${routeCard}</div>
        </section>

        <section class="stats-grid" aria-label="Agency snapshot">
          <article class="stat-card">
            <div class="stat-top"><span class="stat-label">Billed this month</span><span class="stat-icon orange">${icon('wallet', 18)}</span></div>
            <div class="stat-value">${money(current.total)}</div>
            <div class="stat-foot">${icon('receipt', 14)}<span><strong>${current.count}</strong> invoice${current.count === 1 ? '' : 's'} in ${esc(current.label)} ${current.year}</span></div>
          </article>
          <article class="stat-card">
            <div class="stat-top"><span class="stat-label">Outstanding dues</span><span class="stat-icon gold">${icon('clock', 18)}</span></div>
            <div class="stat-value">${money(outstanding)}</div>
            <div class="stat-foot">${icon('info', 14)}<span>Across <strong>${dueCount}</strong> bill${dueCount === 1 ? '' : 's'} awaiting balance</span></div>
          </article>
          <article class="stat-card">
            <div class="stat-top"><span class="stat-label">Upcoming trips</span><span class="stat-icon blue">${icon('calendar', 18)}</span></div>
            <div class="stat-value">${upcoming.length}</div>
            <div class="stat-foot">${icon('map-pin', 14)}<span>${nextTrip ? `Next: <strong>${esc(nextTrip.customerName)}</strong> · ${esc(fmtDateShort(nextTrip.pickupAt))}` : 'Nothing on the calendar yet'}</span></div>
          </article>
          <article class="stat-card">
            <div class="stat-top"><span class="stat-label">Cars in fleet</span><span class="stat-icon green">${icon('car', 18)}</span></div>
            <div class="stat-value">${db.cars.length}</div>
            <div class="stat-foot">${icon('ticket', 14)}<span><strong>${totalPkgs}</strong> packages across <strong>${fleetTypes}</strong> vehicle type${fleetTypes === 1 ? '' : 's'}</span></div>
          </article>
        </section>

        <div class="overview-grid">
          <section class="card chart-card" aria-label="Billing trend">
            <div class="card-head" style="margin-bottom:8px">
              <div><h2 class="card-title">Billing trend</h2><p class="card-sub">Invoices raised across the last six months.</p></div>
              <span class="chart-legend"><i></i> Monthly billing</span>
            </div>
            <div class="chart-total-row">
              <span class="chart-total">${money(total6)}</span>
              <span class="chart-total-note">billed in 6 months · average ${compactMoney(total6 / 6)} / month</span>
            </div>
            <div class="chart-wrap" role="img" aria-label="${esc('Monthly billing: ' + months.map((m) => `${m.label} ${money(m.total)}`).join(', '))}">${chartCols}</div>
          </section>

          <section class="card trips-card" aria-label="Upcoming trips">
            <div class="card-head">
              <div><h2 class="card-title">Upcoming trips</h2><p class="card-sub">The next pickups on your calendar.</p></div>
              <a class="card-link" href="#/bookings">View all ${icon('arrow-right', 14)}</a>
            </div>
            <div class="trip-list">${tripItems}</div>
          </section>
        </div>

        <div class="overview-grid second">
          <section class="card recent-card" aria-label="Recent invoices">
            <div class="card-head">
              <div><h2 class="card-title">Recent invoices</h2><p class="card-sub">Latest bills raised and where they stand on payment.</p></div>
              <a class="card-link" href="#/bills">View all ${icon('arrow-right', 14)}</a>
            </div>
            ${recentBlock}
            <div style="padding:12px 0 10px;border-top:1px solid var(--line);margin-top:4px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
              <span style="font-size:12.5px;color:var(--muted)">Total billed till date · <strong style="color:var(--ink-2);font-weight:600">${money(totalBilled)}</strong></span>
              <a class="card-link" href="#/new-bill">${icon('plus', 14)} Raise a new bill</a>
            </div>
          </section>

          <section class="card quick-card" aria-label="Quick actions">
            <div class="card-head">
              <div><h2 class="card-title">Quick actions</h2><p class="card-sub">Shortcuts for the jobs you do every day.</p></div>
            </div>
            <div class="quick-list">
              <a class="quick-item" href="#/new-bill">
                <span class="quick-icon orange">${icon('receipt', 19)}</span>
                <span class="quick-text"><strong>Create a bill</strong><span>Add trip charges, advance and print</span></span>
                <span class="quick-arrow">${icon('chevron-right', 18)}</span>
              </a>
              <a class="quick-item" href="#/new-booking">
                <span class="quick-icon green">${icon('calendar-plus', 19)}</span>
                <span class="quick-text"><strong>Add a booking</strong><span>Reserve a car, driver and package</span></span>
                <span class="quick-arrow">${icon('chevron-right', 18)}</span>
              </a>
              <a class="quick-item" href="#/add-car">
                <span class="quick-icon gold">${icon('car', 19)}</span>
                <span class="quick-text"><strong>Add a car</strong><span>Set packages, rates and exclusions</span></span>
                <span class="quick-arrow">${icon('chevron-right', 18)}</span>
              </a>
            </div>
            <div class="quick-foot">
              <a class="fleet-mini" href="#/history">
                ${icon('history', 17)}
                <span>${latestHistory ? `Latest activity: <strong>${esc(latestHistory.title)}</strong>` : 'Activity history will appear here'}</span>
                ${icon('chevron-right', 16)}
              </a>
            </div>
          </section>
        </div>
      </div>`;

    return { html, mount() {} };
  }

  JGT.registerRoute('overview', { nav: 'overview', crumb: 'Overview', title: 'Overview', render });
})();
