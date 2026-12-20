/* Jay Ganesh Travels — New / Edit booking */
(function () {
  'use strict';
  const JGT = window.JGT;
  const { icon, esc, money, num, uid, Store, bookingSnapshot } = JGT;
  const { fieldHtml, bindLiveErrorClear, showErrors, isValidPhone } = JGT;

  function pkgLimitsLine(pkg) {
    const bits = [];
    if (pkg.includedKm !== null && pkg.includedKm !== '' && pkg.includedKm !== undefined) bits.push(`${pkg.includedKm} km included`);
    if (pkg.includedHours !== null && pkg.includedHours !== '' && pkg.includedHours !== undefined) bits.push(`${pkg.includedHours} hrs included`);
    if (pkg.extraPerKm !== null && pkg.extraPerKm !== '' && pkg.extraPerKm !== undefined) bits.push(`extra ${money(pkg.extraPerKm)}/km`);
    if (pkg.extraPerHour !== null && pkg.extraPerHour !== '' && pkg.extraPerHour !== undefined) bits.push(`${money(pkg.extraPerHour)}/hr`);
    return bits.join(' · ');
  }

  function limitsHTML(pkg) {
    if (!pkg) {
      return `<div class="limits-empty">${icon('info', 17)}<span>Select a saved vehicle and package above to see included kilometres, hours and applicable extra charges.</span></div>`;
    }
    const v = (x, suffix) => (x !== null && x !== undefined && x !== '' ? `${esc(x)}${suffix || ''}` : 'Not specified');
    const ex = Array.isArray(pkg.exclusions) ? pkg.exclusions : [];
    return `
      <div class="limits-package-name"><strong>${esc(pkg.name)}</strong><span class="chip chip-brand">${money(pkg.rate)} package rate</span></div>
      <div class="limits-grid">
        <div class="limit-stat"><span>Included distance</span><strong>${v(pkg.includedKm, ' km')}</strong></div>
        <div class="limit-stat"><span>Included time</span><strong>${v(pkg.includedHours, ' hours')}</strong></div>
        <div class="limit-stat"><span>Extra per km</span><strong>${pkg.extraPerKm !== null && pkg.extraPerKm !== '' && pkg.extraPerKm !== undefined ? money(pkg.extraPerKm) + ' / km' : 'Not specified'}</strong></div>
        <div class="limit-stat"><span>Extra per hour</span><strong>${pkg.extraPerHour !== null && pkg.extraPerHour !== '' && pkg.extraPerHour !== undefined ? money(pkg.extraPerHour) + ' / hr' : 'Not specified'}</strong></div>
      </div>
      <div class="limits-excl">
        <span>Not included in package rates:</span>
        <div class="chips">${ex.length ? ex.map((x) => `<span class="chip">${esc(x)}</span>`).join('') : '<span class="field-hint">Everything is included — no extra charges listed.</span>'}</div>
      </div>`;
  }

  function bookingSummaryHTML(d, pkg, meta) {
    const matched = Store.findCarByReg(d.vehicleNo);
    const hasName = d.customerName.trim().length > 0;
    const duration = d.pickupAt && d.returnAt && JGT.parseLocalDateTime(d.returnAt) > JGT.parseLocalDateTime(d.pickupAt) ? JGT.durationBetween(d.pickupAt, d.returnAt) : '';
    const vehicleText = matched ? matched.model : (d.vehicleNo.trim() || 'Not assigned yet');
    const vehicleSub = matched ? matched.regNo + (matched.packages.length ? ` · ${matched.packages.length} package${matched.packages.length === 1 ? '' : 's'}` : '') : (matched ? '' : 'Enter a vehicle number');
    return `
      <div class="summary-top">
        <div class="summary-kicker"><h2>Booking preview</h2><span class="pill ${meta.isEdit ? 'pill-info' : 'pill-brand'}">${meta.isEdit ? 'Editing' : 'New'}</span></div>
        <div class="summary-meta"><span>Booking <strong>${esc(meta.code)}</strong></span><span>${meta.isEdit ? 'Keeps current status' : 'Status · Upcoming'}</span></div>
      </div>
      <div class="summary-body">
        <div class="summary-party${hasName ? '' : ' is-placeholder'}">
          <span class="summary-party-icon">${icon('user', 17)}</span>
          <div><strong>${hasName ? esc(d.customerName.trim()) : 'Customer name'}</strong><span>${d.customerPhone.trim() ? esc(d.customerPhone.trim()) : (hasName ? 'Phone not added' : 'Contact details will appear here')}</span></div>
        </div>
        <div class="booking-route-box">
          <div class="br-row">
            <div class="br-rail"><span class="br-dot">${icon('map-pin', 12)}</span><span class="br-rail-line"></span></div>
            <div class="br-text${d.pickupAddress.trim() ? '' : ' is-empty'}"><small>Pickup address</small><strong>${d.pickupAddress.trim() ? esc(d.pickupAddress.trim()) : 'Add pickup address'}</strong></div>
          </div>
          <div class="br-row">
            <div class="br-rail"><span class="br-dot end">${icon('route', 12)}</span></div>
            <div class="br-text${d.route.trim() ? '' : ' is-empty'}"><small>Route / drop</small><strong>${d.route.trim() ? esc(d.route.trim()) : 'Add route or drop point'}</strong></div>
          </div>
        </div>
        <div class="booking-meta-grid">
          <div class="booking-meta-item full">${icon('calendar', 15)}<div><small>Pickup → expected return</small><strong>${d.pickupAt ? esc(JGT.fmtDateTime(d.pickupAt)) : 'Not set'}</strong><span style="display:block;margin-top:1px;font-size:12px;color:var(--muted);line-height:1.4">Return · ${d.returnAt ? esc(JGT.fmtDateTime(d.returnAt)) : 'Not set'}${duration ? ` · ${esc(duration)}` : ''}</span></div></div>
          <div class="booking-meta-item">${icon('car', 15)}<div><small>Vehicle</small><strong>${esc(vehicleText)}</strong>${vehicleSub ? `<span style="display:block;font-size:11.5px;color:var(--muted);line-height:1.35">${esc(vehicleSub)}</span>` : ''}</div></div>
          <div class="booking-meta-item">${icon('user', 15)}<div><small>Driver</small><strong>${d.driverName.trim() ? esc(d.driverName.trim()) : 'Not assigned'}</strong>${d.driverPhone.trim() ? `<span style="display:block;font-size:11.5px;color:var(--muted);line-height:1.35">${esc(d.driverPhone.trim())}</span>` : ''}</div></div>
        </div>
        ${pkg ? `<div class="summary-trip"><div class="summary-trip-row">${icon('ticket', 16)}<span><strong style="font-weight:600;color:var(--ink)">${esc(pkg.name)}</strong><small>${money(pkg.rate)} package rate${pkgLimitsLine(pkg) ? ' · ' + esc(pkgLimitsLine(pkg)) : ''}</small></span></div></div>` : ''}
        <div class="summary-total">
          <span>Trip fare<small>${pkg ? 'Auto-filled from package — you can edit it' : 'Total for this booking'}</small></span>
          <strong>${money(d.tripFare)}</strong>
        </div>
        <p class="summary-note">${icon('info', 14)}<span>${pkg ? 'Package limits and extra charges are listed under “Package limits & extra charges” on the form.' : 'Enter a saved vehicle number to unlock packages and see their limits.'}</span></p>
      </div>`;
  }

  function render(route) {
    const db = Store.data;
    const editing = route.query.edit ? db.bookings.find((b) => b.id === route.query.edit) : null;
    const presetCar = !editing && route.query.car ? db.cars.find((c) => c.id === route.query.car) : null;
    let initial;
    if (editing) {
      initial = JGT.clone(editing);
      initial.pickupAt = String(editing.pickupAt || '').slice(0, 16);
      initial.returnAt = String(editing.returnAt || '').slice(0, 16);
      initial.tripFare = editing.tripFare == null ? '' : editing.tripFare;
    } else {
      initial = {
        customerName: '', customerPhone: '', pickupAddress: '', route: '',
        vehicleNo: presetCar ? presetCar.regNo : '',
        pickupAt: JGT.localDateTime(1, '09:00'), returnAt: JGT.localDateTime(1, '17:00'),
        driverName: '', driverPhone: '', tripFare: ''
      };
    }
    const meta = { isEdit: !!editing, code: editing ? editing.code : Store.peekCode('booking') };
    const cancelHref = '#/bookings';
    const vehicleOptions = db.cars.map((c) => `<option value="${esc(c.regNo)}">${esc(c.model)} · ${esc(c.type)}</option>`).join('');
    const banner = editing
      ? `<div class="notice-banner info">${icon('edit', 16)}<div>You are editing booking <strong>${esc(editing.code)}</strong>. Trip details, package and fare can be updated here.</div></div>`
      : (presetCar ? `<div class="notice-banner forest">${icon('car', 17)}<div>Booking for <strong>${esc(presetCar.model)}</strong> (${esc(presetCar.regNo)}). Choose a saved package below to fill the trip fare automatically.</div></div>` : '');

    const html = `
      <div class="page">
        <header class="page-head">
          <div>
            <p class="eyebrow">Reservations</p>
            <h1>${editing ? 'Edit booking' : 'New booking'}</h1>
            <p class="page-sub">${editing ? 'Keep this reservation up to date before the trip hits the road.' : 'Reserve a car and driver for an upcoming trip, with package limits and fare in one place.'}</p>
          </div>
          <div class="page-actions"><a class="btn btn-ghost" href="#/bookings">${icon('calendar-check', 17)} All bookings</a></div>
        </header>

        <div class="form-layout">
          <form class="card form-card" id="bookingForm" novalidate autocomplete="off">
            ${banner}
            <div class="form-grid">
              ${fieldHtml({ name: 'customerName', label: 'Customer name', value: initial.customerName, placeholder: 'Full name', attrs: 'maxlength="80"' })}
              ${fieldHtml({ name: 'customerPhone', label: 'Customer phone', type: 'tel', value: initial.customerPhone, placeholder: '98220 41186', inputmode: 'tel', attrs: 'maxlength="20"' })}
              ${fieldHtml({ name: 'pickupAddress', label: 'Pickup address', type: 'textarea', value: initial.pickupAddress, placeholder: 'House / flat, street, area, city', span: 2, rows: 2, attrs: 'maxlength="220"' })}
              ${fieldHtml({ name: 'route', label: 'Route / drop', value: initial.route, placeholder: 'e.g. Pune → Lonavala & return', attrs: 'maxlength="120"' })}
              ${fieldHtml({ name: 'vehicleNo', label: 'Vehicle number', value: initial.vehicleNo, placeholder: 'MH12 AB 1234', list: 'vehicleList', attrs: 'maxlength="20"', hint: 'Type or pick a saved car to unlock its packages.', hintId: 'vehicleHint' })}
              ${fieldHtml({ name: 'pickupAt', label: 'Pickup date & time', type: 'datetime-local', value: initial.pickupAt })}
              ${fieldHtml({ name: 'returnAt', label: 'Expected return', type: 'datetime-local', value: initial.returnAt })}
              ${fieldHtml({ name: 'driverName', label: 'Driver name', value: initial.driverName, placeholder: 'Assigned driver', attrs: 'maxlength="60"' })}
              ${fieldHtml({ name: 'driverPhone', label: 'Driver phone', type: 'tel', value: initial.driverPhone, placeholder: '98501 22341', inputmode: 'tel', attrs: 'maxlength="20"' })}
              <div class="field span-2 pkg-select-field" data-field="packageId">
                <label for="packageSelect">Saved package <span class="optional">(optional)</span></label>
                <div class="select-wrap"><select class="select" id="packageSelect" name="packageSelect" disabled><option value="">Enter a saved vehicle to see packages</option></select></div>
                <p class="field-hint" id="packageHint">Enter a saved vehicle number above to see its packages.</p>
                <p class="field-error" data-error="packageId" hidden></p>
              </div>
              ${fieldHtml({ name: 'tripFare', label: 'Trip fare', type: 'number', value: initial.tripFare, placeholder: '0', min: 0, step: 1, inputmode: 'decimal', prefix: '₹', hint: 'Selecting a saved package fills this automatically.' })}
            </div>

            <div class="collapsible" id="limitsBox">
              <button type="button" class="collapsible-head" id="limitsToggle" aria-expanded="false" aria-controls="limitsPanel">
                <span class="collapsible-title">${icon('info', 17)} Package limits &amp; extra charges</span>
                <span class="collapsible-chevron">${icon('chevron-down', 18)}</span>
              </button>
              <div class="collapsible-body" id="limitsPanel" hidden></div>
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary btn-lg">${icon('check', 17)} ${editing ? 'Update booking' : 'Save booking'}</button>
              <a class="btn btn-secondary btn-lg" href="${cancelHref}">Back</a>
            </div>
          </form>

          <aside class="form-aside" aria-label="Booking preview">
            <div class="card summary-card sticky" id="bookingSummary"></div>
            <div class="tip-card">
              <h3>${icon('sparkles', 16)} Good to know</h3>
              <ul>
                <li>Packages unlock automatically when the vehicle number matches a car in your fleet.</li>
                <li>Choosing a package fills the trip fare — you can still edit it for a custom quote.</li>
                <li>Once the trip is done, open Bookings and create the bill in one click.</li>
              </ul>
            </div>
          </aside>
        </div>
        <datalist id="vehicleList">${vehicleOptions}</datalist>
      </div>`;

    function mount() {
      const form = JGT.$('#bookingForm');
      const vehicleInput = form.elements.vehicleNo;
      const packageSelect = JGT.$('#packageSelect');
      const packageHint = JGT.$('#packageHint');
      const vehicleHint = JGT.$('#vehicleHint');
      const fareInput = form.elements.tripFare;
      const summaryEl = JGT.$('#bookingSummary');
      const limitsPanel = JGT.$('#limitsPanel');
      const limitsBox = JGT.$('#limitsBox');
      const limitsToggle = JGT.$('#limitsToggle');
      let fallbackSnap = editing && editing.packageSnapshot ? JGT.clone(editing.packageSnapshot) : null;
      let currentPkg = null;

      const val = (name) => { const el = form.elements[name]; return el ? String(el.value || '') : ''; };
      const collect = () => ({
        customerName: val('customerName'), customerPhone: val('customerPhone'), pickupAddress: val('pickupAddress'), route: val('route'),
        vehicleNo: val('vehicleNo'), pickupAt: val('pickupAt'), returnAt: val('returnAt'),
        driverName: val('driverName'), driverPhone: val('driverPhone'), tripFare: val('tripFare')
      });
      const renderLimits = () => { limitsPanel.innerHTML = limitsHTML(currentPkg); };
      const refresh = () => { summaryEl.innerHTML = bookingSummaryHTML(collect(), currentPkg, meta); };

      function setPackages(preferredId, fallback) {
        const c = Store.findCarByReg(vehicleInput.value);
        vehicleHint.classList.remove('is-ok', 'is-warn');
        packageHint.classList.remove('is-ok', 'is-warn');
        if (!c) {
          currentPkg = null;
          if (fallback && vehicleInput.value.trim()) {
            packageSelect.innerHTML = `<option value="__snapshot">${esc(fallback.name)} · ${money(fallback.rate)} (saved rate)</option>`;
            packageSelect.value = '__snapshot';
            packageSelect.disabled = false;
            currentPkg = fallback;
            vehicleHint.textContent = 'Saved package from this booking is kept.';
            packageHint.textContent = 'Using the package saved with this booking.';
            packageHint.classList.add('is-ok');
          } else {
            packageSelect.innerHTML = '<option value="">Enter a saved vehicle to see packages</option>';
            packageSelect.disabled = true;
            vehicleHint.textContent = vehicleInput.value.trim() ? 'No saved car matches this number.' : 'Type or pick a saved car to unlock its packages.';
            if (vehicleInput.value.trim()) vehicleHint.classList.add('is-warn');
            packageHint.textContent = 'Enter a saved vehicle number above to see its packages.';
          }
          return;
        }
        const pkgs = Array.isArray(c.packages) ? c.packages : [];
        vehicleHint.textContent = `${c.model} · ${c.type} · ${pkgs.length} package${pkgs.length === 1 ? '' : 's'} available`;
        vehicleHint.classList.add('is-ok');
        let pick = preferredId ? pkgs.find((p) => p.id === preferredId) : null;
        let options = pkgs.map((p) => `<option value="${esc(p.id)}">${esc(p.name)} — ${money(p.rate)}</option>`).join('');
        const useFallback = !pick && fallback;
        if (useFallback) options += `<option value="__snapshot">${esc(fallback.name)} · ${money(fallback.rate)} (saved rate)</option>`;
        const placeholder = pkgs.length ? 'Select a package (optional)' : 'No packages saved for this car';
        packageSelect.innerHTML = `<option value="">${placeholder}</option>` + options;
        if (pick) {
          packageSelect.value = pick.id;
          currentPkg = bookingSnapshot(c, pick);
        } else if (useFallback) {
          packageSelect.value = '__snapshot';
          currentPkg = fallback;
        } else {
          packageSelect.value = '';
          currentPkg = null;
        }
        packageSelect.disabled = !(pkgs.length || useFallback);
        if (pkgs.length) { packageHint.textContent = 'Selecting a package fills the trip fare automatically.'; packageHint.classList.add('is-ok'); }
        else if (useFallback) { packageHint.textContent = 'Using the package saved with this booking.'; packageHint.classList.add('is-ok'); }
        else packageHint.textContent = 'This car has no packages yet. Add one from Fleet & cars.';
      }

      function handlePackageChange() {
        const v = packageSelect.value;
        if (!v) {
          currentPkg = null;
        } else if (v === '__snapshot' && fallbackSnap) {
          currentPkg = fallbackSnap;
          if (num(currentPkg.rate) > 0) fareInput.value = currentPkg.rate;
        } else {
          const c = Store.findCarByReg(vehicleInput.value);
          const p = c ? (c.packages || []).find((x) => x.id === v) : null;
          currentPkg = p ? bookingSnapshot(c, p) : null;
          if (currentPkg && num(currentPkg.rate) > 0) fareInput.value = currentPkg.rate;
        }
        renderLimits();
        refresh();
      }

      limitsToggle.addEventListener('click', () => {
        const open = limitsToggle.getAttribute('aria-expanded') === 'true';
        limitsToggle.setAttribute('aria-expanded', String(!open));
        limitsPanel.hidden = open;
        limitsBox.classList.toggle('is-open', !open);
      });

      bindLiveErrorClear(form);

      setPackages(editing ? (editing.packageId || '') : '', editing ? fallbackSnap : null);
      renderLimits();
      refresh();

      form.addEventListener('input', (e) => {
        if (e.target === vehicleInput) {
          fallbackSnap = null;
          setPackages('', null);
          renderLimits();
        }
        refresh();
      });
      form.addEventListener('change', (e) => {
        if (e.target === packageSelect) handlePackageChange();
        else if (e.target === vehicleInput) {
          fallbackSnap = null;
          setPackages('', null);
          renderLimits();
          refresh();
        } else refresh();
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const d = collect();
        const errors = {};
        if (!d.customerName.trim()) errors.customerName = 'Enter the customer name.';
        if (!d.customerPhone.trim()) errors.customerPhone = 'Enter the customer phone number.';
        else if (!isValidPhone(d.customerPhone)) errors.customerPhone = 'Enter a valid 10-digit phone number.';
        if (!d.pickupAddress.trim()) errors.pickupAddress = 'Enter the pickup address.';
        if (!d.route.trim()) errors.route = 'Enter the route or drop point.';
        if (!d.vehicleNo.trim()) errors.vehicleNo = 'Enter the vehicle number.';
        if (!d.pickupAt) errors.pickupAt = 'Choose the pickup date and time.';
        if (!d.returnAt) errors.returnAt = 'Choose the expected return date and time.';
        if (d.pickupAt && d.returnAt) {
          const a = JGT.parseLocalDateTime(d.pickupAt), b = JGT.parseLocalDateTime(d.returnAt);
          if (a && b && b <= a) errors.returnAt = 'Expected return must be after the pickup time.';
        }
        if (!d.driverName.trim()) errors.driverName = 'Enter the driver name.';
        if (!d.driverPhone.trim()) errors.driverPhone = 'Enter the driver phone number.';
        else if (!isValidPhone(d.driverPhone)) errors.driverPhone = 'Enter a valid 10-digit phone number.';
        if (d.tripFare === '' || num(d.tripFare) <= 0) errors.tripFare = 'Enter a trip fare greater than ₹0.';
        if (showErrors(form, errors)) {
          JGT.toast('Please check the highlighted fields', 'error', 'A few details need your attention before saving the booking.');
          return;
        }

        const now = new Date().toISOString();
        const c = Store.findCarByReg(d.vehicleNo);
        const code = editing ? editing.code : Store.nextCode('booking');
        const booking = {
          id: editing ? editing.id : uid('booking'), code,
          customerName: d.customerName.trim(), customerPhone: d.customerPhone.trim(), pickupAddress: d.pickupAddress.trim(), route: d.route.trim(),
          vehicleNo: JGT.upperReg(d.vehicleNo), carId: c ? c.id : (editing ? (editing.carId || null) : null),
          pickupAt: d.pickupAt, returnAt: d.returnAt, driverName: d.driverName.trim(), driverPhone: d.driverPhone.trim(),
          packageId: currentPkg ? (currentPkg.packageId || null) : null, packageName: currentPkg ? currentPkg.name : '',
          packageSnapshot: currentPkg ? JGT.clone(currentPkg) : null, tripFare: num(d.tripFare),
          status: editing ? editing.status : 'Upcoming', billId: editing ? (editing.billId || null) : null,
          createdAt: editing ? editing.createdAt : now, updatedAt: now
        };
        if (editing) {
          const idx = db.bookings.findIndex((b) => b.id === editing.id);
          if (idx >= 0) db.bookings[idx] = booking; else db.bookings.unshift(booking);
        } else {
          db.bookings.unshift(booking);
        }
        Store.addHistory({
          kind: 'booking', action: editing ? 'updated' : 'created',
          title: editing ? `Booking ${code} updated` : `Booking ${code} confirmed`,
          detail: `${booking.customerName} · ${booking.route} · ${JGT.fmtDateShort(booking.pickupAt)}${currentPkg ? ' · ' + currentPkg.name : ''}`,
          at: now, link: `#/bookings?highlight=${booking.id}`
        });
        Store.save();
        JGT.navigate(`#/bookings?highlight=${booking.id}`);
        JGT.toast(editing ? 'Booking updated' : 'Booking saved', 'success', `${code} for ${booking.customerName} is in your bookings list.`);
      });
    }

    return { html, mount };
  }

  JGT.registerRoute('new-booking', {
    nav: 'new-booking',
    meta(route) { return route.query.edit ? { crumb: 'Edit booking', title: 'Edit booking' } : { crumb: 'New booking', title: 'New booking' }; },
    render
  });
})();
