/* Jay Ganesh Travels — Fleet & cars list */
(function () {
  'use strict';
  const JGT = window.JGT;
  const { icon, esc, money, num, Store } = JGT;

  function packageDetail(p) {
    const bits = [];
    if (p.includedKm != null && p.includedKm !== '') bits.push(`${p.includedKm} km`);
    if (p.includedHours != null && p.includedHours !== '') bits.push(`${p.includedHours} hrs`);
    const head = bits.length ? `Includes ${bits.join(' + ')}` : 'Limits not specified';
    const extras = [];
    if (p.extraPerKm != null && p.extraPerKm !== '') extras.push(`extra ${money(p.extraPerKm)}/km`);
    if (p.extraPerHour != null && p.extraPerHour !== '') extras.push(`${money(p.extraPerHour)}/hr`);
    return head + (extras.length ? ' · ' + extras.join(' · ') : '');
  }

  function render(route) {
    const html = `
      <div class="page">
        <header class="page-head">
          <div>
            <p class="eyebrow">Fleet</p>
            <h1>Fleet &amp; cars</h1>
            <p class="page-sub">Your vehicles, ready-made packages and included limits — everything bookings pull from.</p>
          </div>
          <div class="page-actions">
            <a class="btn btn-primary" href="#/add-car">${icon('plus', 17)} Add car</a>
          </div>
        </header>
        <div class="mini-stats" id="fleetStats"></div>
        <div id="fleetWrap"></div>
      </div>`;

    function mount() {
      const statsEl = JGT.$('#fleetStats');
      const wrap = JGT.$('#fleetWrap');

      function refresh() {
        const cars = Store.data.cars;
        const totalPkgs = cars.reduce((s, c) => s + ((c.packages || []).length), 0);
        const types = new Set(cars.map((c) => c.type)).size;
        statsEl.innerHTML = `
          <div class="mini-stat"><span class="mini-stat-icon stat-icon green">${icon('car', 18)}</span><div><small>Cars in fleet</small><strong>${cars.length}</strong></div></div>
          <div class="mini-stat"><span class="mini-stat-icon stat-icon orange">${icon('ticket', 18)}</span><div><small>Packages ready to quote</small><strong>${totalPkgs}</strong></div></div>
          <div class="mini-stat"><span class="mini-stat-icon stat-icon blue">${icon('map', 18)}</span><div><small>Vehicle types</small><strong>${types}</strong></div></div>`;

        if (!cars.length) {
          wrap.innerHTML = `<div class="card"><div class="empty"><span class="empty-icon">${icon('car', 24)}</span><h3>Your fleet is empty</h3><p>Add your first car with a package and rate so new bookings can use it.</p><a class="btn btn-primary" href="#/add-car">${icon('plus', 16)} Add your first car</a></div></div>`;
          return;
        }
        const cards = cars.map((c) => {
          const pkgs = Array.isArray(c.packages) ? c.packages : [];
          const excl = Array.isArray(c.exclusions) ? c.exclusions : [];
          const pkgRows = pkgs.length
            ? pkgs.map((p) => `<div class="fleet-pkg"><div class="fleet-pkg-main"><strong>${esc(p.name)}</strong><span>${esc(packageDetail(p))}</span></div><div class="fleet-pkg-rate"><strong>${money(p.rate)}</strong><small>package rate</small></div></div>`).join('')
            : '<div class="fleet-pkg-empty">No packages added yet — edit this car to add one.</div>';
          return `<article class="fleet-card" data-car-id="${esc(c.id)}">
            <div class="fleet-top">
              <span class="fleet-icon">${icon('car', 24)}</span>
              <div class="fleet-title">
                <h2>${esc(c.model)}</h2>
                <div class="fleet-title-meta"><span class="chip chip-forest">${esc(c.type)}</span><span class="reg-plate">${esc(c.regNo)}</span></div>
              </div>
              <div class="fleet-actions">
                <button class="icon-btn" type="button" data-action="edit-car" data-id="${esc(c.id)}" aria-label="Edit ${esc(c.model)}" title="Edit car">${icon('edit', 17)}</button>
                <button class="icon-btn icon-btn-danger" type="button" data-action="delete-car" data-id="${esc(c.id)}" aria-label="Remove ${esc(c.model)}" title="Remove car">${icon('trash', 17)}</button>
              </div>
            </div>
            <div class="fleet-packages">${pkgRows}</div>
            <div class="fleet-exclusions">${excl.length ? `<strong>Not included:</strong>${excl.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}` : '<span>All standard charges included in package rates.</span>'}</div>
            <div class="fleet-foot">
              <span class="fleet-foot-meta">${pkgs.length} package${pkgs.length === 1 ? '' : 's'} on offer</span>
              <div class="cell-actions">
                <button class="btn btn-ghost btn-sm" type="button" data-action="edit-car" data-id="${esc(c.id)}">${icon('edit', 15)} Edit car</button>
                <a class="btn btn-soft btn-sm" href="#/new-booking?car=${esc(c.id)}">${icon('calendar-plus', 15)} Book this car</a>
              </div>
            </div>
          </article>`;
        }).join('');
        wrap.innerHTML = `<div class="fleet-grid">${cards}</div>`;
      }

      function handleHighlight() {
        if (!route.query.highlight) return;
        const card = wrap.querySelector(`[data-car-id="${route.query.highlight}"]`);
        if (card) {
          card.classList.add('row-highlight');
          window.setTimeout(() => { try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { /* noop */ } }, 60);
        }
        JGT.replaceHash('#/fleet');
      }

      wrap.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const id = btn.dataset.id;
        const car = Store.data.cars.find((c) => c.id === id);
        if (!car) return;
        if (btn.dataset.action === 'edit-car') {
          JGT.navigate(`#/add-car?edit=${id}`);
        } else if (btn.dataset.action === 'delete-car') {
          const bookingCount = Store.data.bookings.filter((b) => b.carId === id).length;
          JGT.confirmDialog({
            title: 'Remove this car?', confirmLabel: 'Remove car', iconName: 'trash',
            message: `<strong>${esc(car.model)}</strong> (${esc(car.regNo)}) and its ${(car.packages || []).length} package${(car.packages || []).length === 1 ? '' : 's'} will be removed from your fleet.${bookingCount ? ` Existing bookings (${bookingCount}) and bills keep their saved trip details.` : ''}`,
            onConfirm() {
              Store.data.cars = Store.data.cars.filter((c) => c.id !== id);
              Store.addHistory({ kind: 'car', action: 'deleted', title: `${car.model} removed from fleet`, detail: `${car.regNo} · ${car.type} · ${(car.packages || []).length} package${(car.packages || []).length === 1 ? '' : 's'}`, link: '' });
              Store.save();
              refresh();
              if (JGT.updateCounts) JGT.updateCounts();
              JGT.toast('Car removed', 'success', `${car.model} is no longer in your fleet.`);
            }
          });
        }
      });

      refresh();
      handleHighlight();
    }

    return { html, mount };
  }

  JGT.registerRoute('fleet', { nav: 'fleet', crumb: 'Fleet & cars', title: 'Fleet & cars', render });
})();
