/* Jay Ganesh Travels — New / Edit bill */
(function () {
  'use strict';
  const JGT = window.JGT;
  const { icon, esc, money, num, uid, Store, VEHICLE_TYPES, SERVICE_TYPES } = JGT;
  const { fieldHtml, bindLiveErrorClear, showErrors, clearFieldError, isValidPhone } = JGT;

  function chargeRowHTML(c, disableRemove) {
    const options = SERVICE_TYPES.map((s) => `<option value="${esc(s)}"${s === c.service ? ' selected' : ''}>${esc(s)}</option>`).join('');
    const isOther = c.service === 'Other';
    return `<div class="charge-row" data-charge-id="${c.id}">
      <div class="field"><label for="svc-${c.id}">Trip / service</label><div class="select-wrap"><select class="select" id="svc-${c.id}" data-charge-field="service">${options}</select></div></div>
      <div class="field"><label for="amt-${c.id}">Charge (₹)</label><div class="input-prefix"><span>₹</span><input class="input" id="amt-${c.id}" data-charge-field="amount" type="number" min="0" step="1" inputmode="decimal" placeholder="0" value="${esc(c.amount == null ? '' : c.amount)}"></div></div>
      <button type="button" class="icon-btn icon-btn-danger charge-remove" data-remove-charge="${c.id}" aria-label="Remove charge" title="Remove charge"${disableRemove ? ' disabled' : ''}>${icon('trash', 17)}</button>
      <div class="field charge-custom" data-custom-wrap${isOther ? '' : ' hidden'}>
        <label for="custom-${c.id}">Describe the charge</label>
        <input class="input" id="custom-${c.id}" data-charge-field="custom" type="text" maxlength="60" placeholder="e.g. Airport waiting, sightseeing entry" value="${esc(c.custom || '')}">
        <p class="field-error" data-custom-error hidden></p>
      </div>
    </div>`;
  }

  function billSummaryHTML(d, meta) {
    const lines = d.charges.filter((c) => num(c.amount) > 0);
    const subtotal = lines.reduce((s, c) => s + num(c.amount), 0);
    const advance = Math.max(0, num(d.advance));
    const total = Math.max(0, subtotal - advance);
    const over = advance > subtotal && subtotal >= 0 && advance > 0;
    const hasName = d.customerName.trim().length > 0;
    return `
      <div class="summary-top">
        <div class="summary-kicker">
          <h2>Bill summary</h2>
          <span class="pill ${meta.isEdit ? 'pill-info' : 'pill-brand'}">${meta.isEdit ? 'Editing' : 'New draft'}</span>
        </div>
        <div class="summary-meta"><span>Invoice <strong>${esc(meta.invoiceNo)}</strong></span><span>${d.invoiceDate ? esc(JGT.fmtDate(d.invoiceDate)) : 'Date not set'}</span></div>
      </div>
      <div class="summary-body">
        <div class="summary-party${hasName ? '' : ' is-placeholder'}">
          <span class="summary-party-icon">${icon('user', 17)}</span>
          <div><strong>${hasName ? esc(d.customerName.trim()) : 'Customer name'}</strong><span>${d.customerPhone.trim() ? esc(d.customerPhone.trim()) : (hasName ? 'Phone not added' : 'Bill-to details will appear here')}</span></div>
        </div>
        <div class="summary-trip">
          <div class="summary-trip-row">${icon('route', 16)}<span>${d.route.trim() ? esc(d.route.trim()) : '<span style="color:var(--muted-2)">Route / trip not added yet</span>'}</span></div>
          <div class="summary-trip-row">${icon('car', 16)}<span>${d.vehicleModel.trim() || d.regNo.trim() ? `${esc(d.vehicleModel.trim() || 'Vehicle')}${d.regNo.trim() ? ` · ${esc(d.regNo.trim().toUpperCase())}` : ''}` : 'Vehicle details not added yet'}${d.tripDate ? `<small>Trip ${d.tripEndDate && d.tripEndDate !== d.tripDate ? 'dates' : 'date'} · ${esc(JGT.tripRange(d.tripDate, d.tripEndDate))}</small>` : ''}</span></div>
        </div>
        <div>
          <div class="summary-lines">
            ${lines.length ? lines.map((c) => `<div class="summary-line"><span>${esc(JGT.chargeLabel(c))}</span><span class="amt">${money(c.amount)}</span></div>`).join('') : '<div class="summary-empty">Add a trip fare or charge to see the total.</div>'}
          </div>
        </div>
        <div class="summary-divider"></div>
        <div class="summary-lines">
          <div class="summary-line"><span>Subtotal</span><span class="amt">${money(subtotal)}</span></div>
          <div class="summary-line is-muted"><span>Advance at billing</span><span class="amt">${advance > 0 ? '− ' + money(advance) : money(0)}</span></div>
        </div>
        ${over ? `<div class="summary-warning">Advance is more than the subtotal. Reduce it before saving.</div>` : ''}
        <div class="summary-total">
          <span>Balance due<small>Total charges minus advance</small></span>
          <strong>${money(total)}</strong>
        </div>
        <div class="summary-foot">
          ${d.includeSignature ? `<span class="chip chip-forest">${icon('check', 12)} Signature</span>` : '<span class="chip">Signature off</span>'}
          ${d.includeStamp ? `<span class="chip chip-forest">${icon('check', 12)} Round stamp</span>` : '<span class="chip">Stamp off</span>'}
        </div>
        <p class="summary-note">${icon('info', 14)}<span>Figures update as you type. The invoice number is reserved when you save.</span></p>
      </div>`;
  }

  function buildInitial(route) {
    const db = Store.data;
    const editing = route.query.edit ? db.bills.find((b) => b.id === route.query.edit) : null;
    const fromBooking = !editing && route.query.from ? db.bookings.find((b) => b.id === route.query.from) : null;
    let initial;
    if (editing) {
      initial = JGT.clone(editing);
      initial.invoiceDate = JGT.dateInputValue(editing.invoiceDate);
      initial.tripDate = JGT.dateInputValue(editing.tripDate);
      initial.tripEndDate = JGT.dateInputValue(editing.tripEndDate);
      initial.charges = (editing.charges || []).map((c) => ({ id: c.id || uid('chg'), service: c.service || 'Trip Fare', amount: c.amount, custom: c.custom || '' }));
      if (!initial.charges.length) initial.charges = [{ id: uid('chg'), service: 'Trip Fare', amount: '' }];
    } else if (fromBooking) {
      const b = fromBooking;
      const car = (b.carId && db.cars.find((c) => c.id === b.carId)) || Store.findCarByReg(b.vehicleNo);
      const startDate = JGT.dateInputValue(b.pickupAt);
      const endDate = JGT.dateInputValue(b.returnAt);
      initial = {
        customerName: b.customerName || '', invoiceDate: JGT.todayISO(), customerPhone: b.customerPhone || '', customerAddress: b.pickupAddress || '',
        vehicleType: car ? car.type : '', vehicleModel: car ? car.model : '', regNo: b.vehicleNo || '', route: b.route || '',
        tripDate: startDate, tripEndDate: endDate && endDate !== startDate ? endDate : '', kmTravelled: '', duration: JGT.durationBetween(b.pickupAt, b.returnAt), driverName: b.driverName || '',
        charges: [{ id: uid('chg'), service: 'Trip Fare', amount: b.tripFare || '', custom: '' }],
        advance: '', notes: b.packageName ? `Package: ${b.packageName}.` : '', includeSignature: true, includeStamp: true
      };
    } else {
      initial = {
        customerName: '', invoiceDate: JGT.todayISO(), customerPhone: '', customerAddress: '',
        vehicleType: '', vehicleModel: '', regNo: '', route: '', tripDate: JGT.todayISO(), tripEndDate: '', kmTravelled: '', duration: '', driverName: '',
        charges: [{ id: uid('chg'), service: 'Trip Fare', amount: '', custom: '' }],
        advance: '', notes: '', includeSignature: true, includeStamp: true
      };
    }
    return { editing, fromBooking, initial };
  }

  function render(route) {
    const { editing, fromBooking, initial } = buildInitial(route);
    const db = Store.data;
    const meta = {
      isEdit: !!editing, invoiceNo: editing ? editing.number : Store.peekCode('bill'),
      fromBookingId: fromBooking ? fromBooking.id : null, attachedBookingId: editing ? (editing.bookingId || null) : (fromBooking ? fromBooking.id : null)
    };
    const cancelHref = fromBooking ? '#/bookings' : '#/bills';
    const models = Array.from(new Set(db.cars.map((c) => c.model).concat(VEHICLE_TYPES))).sort();
    const typeOptions = `<option value="">Select vehicle type</option>` + VEHICLE_TYPES.map((t) => `<option value="${esc(t)}"${initial.vehicleType === t ? ' selected' : ''}>${esc(t)}</option>`).join('');
    const banner = fromBooking
      ? `<div class="notice-banner">${icon('sparkles', 17)}<div>Creating an invoice from booking <strong>${esc(fromBooking.code)}</strong> · ${esc(fromBooking.customerName)}. Trip details and fare are filled in — add an advance or charges if needed. Saving marks the booking as completed.</div></div>`
      : (editing ? `<div class="notice-banner info">${icon('edit', 16)}<div>You are editing invoice <strong>${esc(editing.number)}</strong>. Changes will replace the saved invoice and take effect immediately.</div></div>` : '');

    const html = `
      <div class="page">
        <header class="page-head">
          <div>
            <p class="eyebrow">Billing desk</p>
            <h1>${editing ? 'Edit bill' : 'New bill'}</h1>
            <p class="page-sub">${editing ? 'Update the trip or charges on this invoice and keep your records accurate.' : 'Turn a completed trip into a clear, print-ready invoice in a couple of minutes.'}</p>
          </div>
          <div class="page-actions">
            <a class="btn btn-ghost" href="#/bills">${icon('receipt', 17)} All bills</a>
          </div>
        </header>

        <div class="form-layout">
          <form class="card form-card bill-form" id="billForm" novalidate autocomplete="off">
            ${banner}
            <div class="form-grid">
              ${fieldHtml({ name: 'customerName', label: 'Customer name', value: initial.customerName, placeholder: 'e.g. Neha Kulkarni', attrs: 'maxlength="80"' })}
              ${fieldHtml({ name: 'invoiceDate', label: 'Invoice date', type: 'date', value: initial.invoiceDate })}
              ${fieldHtml({ name: 'customerPhone', label: 'Customer phone', optional: true, type: 'tel', value: initial.customerPhone, placeholder: 'e.g. 98220 41190', attrs: 'maxlength="20"', inputmode: 'tel' })}
              ${fieldHtml({ name: 'customerAddress', label: 'Customer address', optional: true, type: 'textarea', value: initial.customerAddress, placeholder: 'Billing address for the invoice', span: 2, rows: 2, attrs: 'maxlength="220"' })}
            </div>

            <section class="subpanel">
              <div class="subpanel-head">
                <div class="subpanel-title">
                  <span class="section-icon">${icon('car', 18)}</span>
                  <div><h2>Vehicle &amp; trip details</h2><p>Tell us which car went where, and who drove it.</p></div>
                </div>
              </div>
              <div class="form-grid">
                <div class="field" data-field="vehicleType">
                  <label for="f-vehicleType">Vehicle type</label>
                  <div class="select-wrap"><select class="select" id="f-vehicleType" name="vehicleType">${typeOptions}</select></div>
                  <p class="field-error" data-error="vehicleType" hidden></p>
                </div>
                ${fieldHtml({ name: 'vehicleModel', label: 'Vehicle model', value: initial.vehicleModel, placeholder: 'Ertiga', list: 'vehicleModels', attrs: 'maxlength="60"' })}
                ${fieldHtml({ name: 'regNo', label: 'Registration number', value: initial.regNo, placeholder: 'MH12 AB 1234', attrs: 'maxlength="20"', hint: 'Matches a saved car to fill its model and type.' })}
                ${fieldHtml({ name: 'route', label: 'Route / trip', value: initial.route, placeholder: 'Pune to Mumbai', attrs: 'maxlength="120"' })}
                ${fieldHtml({ name: 'tripDate', label: 'Trip start date', type: 'date', value: initial.tripDate })}
                ${fieldHtml({ name: 'tripEndDate', label: 'Trip end date', optional: true, type: 'date', value: initial.tripEndDate, hint: 'Leave empty for a single-day trip.' })}
                ${fieldHtml({ name: 'kmTravelled', label: 'KM travelled', optional: true, type: 'number', value: initial.kmTravelled, placeholder: 'e.g. 150', min: 0, step: 1, inputmode: 'decimal', suffix: 'km' })}
                ${fieldHtml({ name: 'duration', label: 'Time / duration', optional: true, value: initial.duration, placeholder: '8 hours or 9 AM – 5 PM', attrs: 'maxlength="60"' })}
                ${fieldHtml({ name: 'driverName', label: 'Driver name', optional: true, value: initial.driverName, placeholder: 'Driver name', attrs: 'maxlength="60"' })}
              </div>
            </section>

            <section class="form-section">
              <div class="section-head">
                <h2 class="section-title">Trip charges</h2>
                <span class="section-hint">Add one line for each fare or extra.</span>
              </div>
              <div class="charge-list" id="chargeList">${initial.charges.map((c) => chargeRowHTML(c, initial.charges.length <= 1)).join('')}</div>
              <p class="field-error" data-error="charges" hidden style="margin:-4px 0 12px"></p>
              <button type="button" class="btn btn-soft btn-sm" id="addCharge">${icon('plus', 16)} Add charge</button>
            </section>

            <div class="form-grid" style="margin-top:22px">
              ${fieldHtml({ name: 'advance', label: 'Advance at billing', type: 'number', value: initial.advance, placeholder: '0', min: 0, step: 1, inputmode: 'decimal', prefix: '₹' })}
              ${fieldHtml({ name: 'notes', label: 'Notes / payment terms', optional: true, type: 'textarea', value: initial.notes, placeholder: 'e.g. Balance due within 7 days. Toll and parking charged at actuals.', span: 2, rows: 3, attrs: 'maxlength="400"' })}
            </div>

            <section class="subpanel auth-panel">
              <div class="auth-copy">
                <h2>Invoice PDF authorization</h2>
                <p>Choose what appears in the signature block when you print or save the invoice as a PDF.</p>
              </div>
              <div class="auth-options">
                <label class="check"><input type="checkbox" name="includeSignature"${initial.includeSignature ? ' checked' : ''}><span class="check-box">${icon('check', 13)}</span><span>Include authorized signature</span></label>
                <label class="check"><input type="checkbox" name="includeStamp"${initial.includeStamp ? ' checked' : ''}><span class="check-box">${icon('check', 13)}</span><span>Include Jay Ganesh Travels round stamp</span></label>
              </div>
            </section>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary btn-lg">${icon('check', 17)} ${editing ? 'Update bill' : 'Save bill'}</button>
              <a class="btn btn-secondary btn-lg" href="${cancelHref}">Cancel</a>
              <span class="form-save-note">${icon('shield', 15)} Invoice number <strong>${esc(meta.invoiceNo)}</strong> is reserved when you save.</span>
            </div>
          </form>

          <aside class="form-aside" aria-label="Bill summary">
            <div class="card summary-card sticky" id="billSummary"></div>
            <div class="tip-card">
              <h3>${icon('sparkles', 16)} Billing checklist</h3>
              <ul>
                <li>Confirm the trip date and KM reading before raising the bill.</li>
                <li>Keep toll, parking and night charges as separate lines for clarity.</li>
                <li>Record any advance so the balance shows automatically.</li>
                <li>Use Print / Save PDF on the next screen to share the invoice.</li>
              </ul>
            </div>
          </aside>
        </div>
        <datalist id="vehicleModels">${models.map((m) => `<option value="${esc(m)}"></option>`).join('')}</datalist>
      </div>`;

    function mount() {
      const form = JGT.$('#billForm');
      const chargeList = JGT.$('#chargeList');
      const summaryEl = JGT.$('#billSummary');
      const addBtn = JGT.$('#addCharge');
      const val = (name) => { const el = form.elements[name]; return el ? String(el.value || '') : ''; };
      const readCharges = () => Array.from(chargeList.querySelectorAll('.charge-row')).map((row) => ({
        id: row.dataset.chargeId,
        service: row.querySelector('[data-charge-field="service"]').value,
        custom: row.querySelector('[data-charge-field="custom"]').value,
        amount: row.querySelector('[data-charge-field="amount"]').value
      }));
      const collect = () => ({
        customerName: val('customerName'), invoiceDate: val('invoiceDate'), customerPhone: val('customerPhone'), customerAddress: val('customerAddress'),
        vehicleType: val('vehicleType'), vehicleModel: val('vehicleModel'), regNo: val('regNo'), route: val('route'), tripDate: val('tripDate'), tripEndDate: val('tripEndDate'),
        kmTravelled: val('kmTravelled'), duration: val('duration'), driverName: val('driverName'), charges: readCharges(),
        advance: val('advance'), notes: val('notes'),
        includeSignature: !!form.elements.includeSignature.checked, includeStamp: !!form.elements.includeStamp.checked
      });
      const refresh = () => { summaryEl.innerHTML = billSummaryHTML(collect(), meta); };
      const syncRemoveState = () => {
        const rows = Array.from(chargeList.querySelectorAll('.charge-row'));
        rows.forEach((row) => { row.querySelector('.charge-remove').disabled = rows.length <= 1; });
      };

      refresh();
      syncRemoveState();
      bindLiveErrorClear(form);

      addBtn.addEventListener('click', () => {
        const id = uid('chg');
        chargeList.insertAdjacentHTML('beforeend', chargeRowHTML({ id, service: 'Trip Fare', amount: '', custom: '' }, false));
        const row = chargeList.lastElementChild;
        row.classList.add('is-entering');
        syncRemoveState();
        clearFieldError(form, 'charges');
        refresh();
        row.querySelector('select').focus();
      });

      chargeList.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-remove-charge]');
        if (!btn || btn.disabled) return;
        const row = btn.closest('.charge-row');
        if (!row || chargeList.querySelectorAll('.charge-row').length <= 1) return;
        row.remove();
        syncRemoveState();
        refresh();
      });

      form.addEventListener('input', (e) => {
        if (e.target.closest('[data-charge-field="custom"]')) {
          const row = e.target.closest('.charge-row');
          const err = row ? row.querySelector('[data-custom-error]') : null;
          if (err) { err.hidden = true; err.textContent = ''; }
          e.target.classList.remove('is-invalid');
          e.target.removeAttribute('aria-invalid');
          clearFieldError(form, 'charges');
        }
        if (e.target.closest('#chargeList') || e.target.name === 'advance') refresh();
      });
      form.addEventListener('change', (e) => {
        if (e.target.name === 'regNo') {
          const car = Store.findCarByReg(e.target.value);
          if (car) {
            const modelEl = form.elements.vehicleModel, typeEl = form.elements.vehicleType;
            if (!modelEl.value.trim()) modelEl.value = car.model;
            if (!typeEl.value) typeEl.value = car.type;
          }
        }
        if (e.target.closest('[data-charge-field="service"]')) {
          const row = e.target.closest('.charge-row');
          const wrap = row.querySelector('[data-custom-wrap]');
          const input = row.querySelector('[data-charge-field="custom"]');
          if (wrap) wrap.hidden = e.target.value !== 'Other';
          if (e.target.value === 'Other' && input) input.focus();
        }
        if (e.target.closest('#chargeList') || ['advance', 'regNo'].includes(e.target.name)) refresh();
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const d = collect();
        const errors = {};
        if (!d.customerName.trim()) errors.customerName = 'Enter the customer name.';
        if (!d.invoiceDate) errors.invoiceDate = 'Choose an invoice date.';
        if (d.customerPhone.trim() && !isValidPhone(d.customerPhone)) errors.customerPhone = 'Enter a valid 10-digit phone number.';
        if (!d.vehicleType) errors.vehicleType = 'Select a vehicle type.';
        if (!d.vehicleModel.trim()) errors.vehicleModel = 'Enter the vehicle model.';
        if (!d.regNo.trim()) errors.regNo = 'Enter the registration number.';
        if (!d.route.trim()) errors.route = 'Enter the route or trip.';
        if (!d.tripDate) errors.tripDate = 'Choose the trip start date.';
        if (d.tripEndDate && d.tripDate && d.tripEndDate < d.tripDate) errors.tripEndDate = 'Trip end date cannot be before the start date.';
        if (d.kmTravelled !== '' && num(d.kmTravelled) < 0) errors.kmTravelled = 'KM travelled cannot be negative.';
        const missingOther = d.charges.filter((c) => c.service === 'Other' && !String(c.custom || '').trim());
        const lines = d.charges.filter((c) => num(c.amount) > 0);
        const subtotal = lines.reduce((s, c) => s + num(c.amount), 0);
        if (d.charges.some((c) => c.amount !== '' && num(c.amount) < 0)) errors.charges = 'Charges cannot be negative.';
        else if (missingOther.length) errors.charges = 'Add a description for each "Other" charge.';
        else if (!lines.length) errors.charges = 'Add at least one charge greater than ₹0.';
        const advance = d.advance === '' ? 0 : num(d.advance);
        if (advance < 0) errors.advance = 'Advance cannot be negative.';
        else if (subtotal > 0 && advance > subtotal) errors.advance = `Advance cannot be more than the subtotal (${money(subtotal)}).`;
        if (showErrors(form, errors)) {
          if (missingOther.length) {
            missingOther.forEach((c) => {
              const row = chargeList.querySelector(`[data-charge-id="${c.id}"]`);
              if (!row) return;
              const input = row.querySelector('[data-charge-field="custom"]');
              const err = row.querySelector('[data-custom-error]');
              if (input) { input.classList.add('is-invalid'); input.setAttribute('aria-invalid', 'true'); }
              if (err) { err.textContent = 'Describe this charge.'; err.hidden = false; }
            });
          }
          JGT.toast('Please check the highlighted fields', 'error', 'A few details need your attention before the bill can be saved.');
          return;
        }

        const db = Store.data;
        const now = new Date().toISOString();
        const bill = {
          id: editing ? editing.id : uid('bill'),
          number: editing ? editing.number : Store.nextCode('bill'),
          customerName: d.customerName.trim(), invoiceDate: d.invoiceDate, customerPhone: d.customerPhone.trim(), customerAddress: d.customerAddress.trim(),
          vehicleType: d.vehicleType, vehicleModel: d.vehicleModel.trim(), regNo: JGT.upperReg(d.regNo), route: d.route.trim(),
          tripDate: d.tripDate, tripEndDate: d.tripEndDate, kmTravelled: d.kmTravelled === '' ? '' : num(d.kmTravelled), duration: d.duration.trim(), driverName: d.driverName.trim(),
          charges: lines.map((c) => ({ id: c.id, service: c.service, custom: String(c.custom || '').trim(), amount: num(c.amount) })),
          advance: advance, notes: d.notes.trim(), includeSignature: d.includeSignature, includeStamp: d.includeStamp,
          bookingId: editing ? (editing.bookingId || null) : (fromBooking ? fromBooking.id : null),
          createdAt: editing ? editing.createdAt : now, updatedAt: now
        };

        if (editing) {
          const idx = db.bills.findIndex((b) => b.id === editing.id);
          if (idx >= 0) db.bills[idx] = bill; else db.bills.unshift(bill);
        } else {
          db.bills.unshift(bill);
        }

        let linkedBooking = null;
        if (bill.bookingId) {
          linkedBooking = db.bookings.find((b) => b.id === bill.bookingId) || null;
          if (linkedBooking) {
            linkedBooking.billId = bill.id;
            if (linkedBooking.status !== 'Cancelled') linkedBooking.status = 'Completed';
            linkedBooking.updatedAt = now;
          }
        }

        Store.addHistory({
          kind: 'bill', action: editing ? 'updated' : 'created',
          title: editing ? `Invoice ${bill.number} updated` : `Invoice ${bill.number} raised`,
          detail: `${bill.customerName} · ${bill.route} · ${money(subtotal)}${advance > 0 ? ` · ${money(advance)} advance` : ''}`,
          at: now, link: `#/bills?view=${bill.id}`
        });
        if (linkedBooking) {
          Store.addHistory({
            kind: 'booking', action: 'billed', title: `${linkedBooking.code} converted to invoice`,
            detail: `${bill.customerName} · invoice ${bill.number} · ${money(subtotal)}`,
            at: now, link: `#/bills?view=${bill.id}`
          });
        }
        Store.save();
        JGT.navigate(`#/bills?view=${bill.id}`);
        JGT.toast(editing ? 'Bill updated' : 'Bill saved', 'success', `${bill.number} is ready to print or save as PDF.`);
      });
    }

    return { html, mount };
  }

  JGT.registerRoute('new-bill', {
    nav: 'new-bill',
    meta(route) { return route.query.edit ? { crumb: 'Edit bill', title: 'Edit bill' } : { crumb: 'New bill', title: 'New bill' }; },
    render
  });
  JGT.billSummaryHTML = billSummaryHTML;
})();
