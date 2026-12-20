/* Jay Ganesh Travels — Add / Edit car */
(function () {
  'use strict';
  const JGT = window.JGT;
  const { icon, esc, money, num, uid, Store, VEHICLE_TYPES, EXCLUSION_OPTIONS, PACKAGE_PRESETS, DEFAULT_PACKAGE_NAME } = JGT;
  const { fieldHtml, bindLiveErrorClear, showErrors, clearErrors, isValidRegNo, clearFieldError } = JGT;

  function parsePreset(name) {
    const text = String(name || '');
    const km = text.match(/(\d+)\s*km\b/i);
    const hrs = text.match(/(\d+)\s*(?:hrs?|hours?)\b/i);
    if (!km && !hrs) return null;
    return { km: km ? km[1] : '', hrs: hrs ? hrs[1] : '' };
  }

  function packageMetaPreview(p) {
    const bits = [];
    if (p.includedKm !== '' && p.includedKm !== null && p.includedKm !== undefined) bits.push(`${p.includedKm} km`);
    if (p.includedHours !== '' && p.includedHours !== null && p.includedHours !== undefined) bits.push(`${p.includedHours} hrs`);
    const head = bits.length ? `Includes ${bits.join(' + ')}` : '';
    const extras = [];
    if (p.extraPerKm !== '' && p.extraPerKm !== null && p.extraPerKm !== undefined) extras.push(`extra ${money(p.extraPerKm)}/km`);
    if (p.extraPerHour !== '' && p.extraPerHour !== null && p.extraPerHour !== undefined) extras.push(`${money(p.extraPerHour)}/hr`);
    return [head, extras.join(' · ')].filter(Boolean).join(' · ') || 'Included limits not specified';
  }

  function carPreviewHTML(d) {
    const pkgs = d.packages.filter((p) => p.name || p.rate !== '');
    return `<div class="car-preview">
      <div class="car-preview-top">
        <span class="car-preview-badge">${icon('car', 12)} ${esc(d.type || 'Vehicle type')}</span>
        <h3>${esc(d.model || 'Your car model')}</h3>
        <span class="car-preview-plate">${esc((d.regNo || 'MH12 AB 1234').toUpperCase())}</span>
      </div>
      <div class="car-preview-pkgs">
        ${pkgs.length ? pkgs.map((p) => `<div class="car-preview-pkg"><div><strong>${esc(p.name || 'Untitled package')}</strong><small>${esc(packageMetaPreview(p))}</small></div><span>${p.rate !== '' ? money(p.rate) : 'Set rate'}</span></div>`).join('') : '<div class="car-preview-empty">Packages you add will appear here.</div>'}
      </div>
      <div class="car-preview-excl">
        <small>Not included in package rates</small>
        ${d.exclusions.length ? `<div class="chips">${d.exclusions.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : '<div class="muted-line">No exclusions listed — everything is covered.</div>'}
      </div>
    </div>`;
  }

  function packageRowHTML(p, entering) {
    const id = p.id;
    const err = (key) => `<p class="field-error" data-error="pkg-${id}-${key}" hidden></p>`;
    const detailField = (key, label, opts) => {
      const o = opts || {};
      let ctl;
      if (o.prefix) ctl = `<div class="input-prefix"><span>${o.prefix}</span><input class="input" id="pkg-${key}-${id}" data-pkg-field="${key}" type="number" min="0" step="1" inputmode="decimal" placeholder="${esc(o.placeholder || '0')}" value="${esc(p[key] == null ? '' : p[key])}"></div>`;
      else if (o.suffix) ctl = `<div class="input-suffix"><input class="input" id="pkg-${key}-${id}" data-pkg-field="${key}" type="number" min="0" step="1" inputmode="decimal" placeholder="${esc(o.placeholder || '0')}" value="${esc(p[key] == null ? '' : p[key])}"><span>${o.suffix}</span></div>`;
      else ctl = `<input class="input" id="pkg-${key}-${id}" data-pkg-field="${key}" type="number" min="0" step="1" inputmode="decimal" placeholder="${esc(o.placeholder || '0')}" value="${esc(p[key] == null ? '' : p[key])}">`;
      return `<div class="field" data-field="pkg-${id}-${key}"><label for="pkg-${key}-${id}">${esc(label)} <span class="optional">(optional)</span></label>${ctl}${err(key)}</div>`;
    };
    return `<div class="pkg-edit${entering ? ' is-entering' : ''}" data-pkg-id="${id}" data-auto="${p.auto ? '1' : '0'}">
      <div class="package-row">
        <div class="field" data-field="pkg-${id}-name">
          <label for="pkgName-${id}">Package</label>
          <input class="input" id="pkgName-${id}" data-pkg-field="name" list="packagePresets" placeholder="e.g. Pune local - 8 hrs / 80 km" value="${esc(p.name || '')}" maxlength="80" autocomplete="off">
          ${err('name')}
        </div>
        <div class="field" data-field="pkg-${id}-rate">
          <label for="pkgRate-${id}">Rate (₹)</label>
          <div class="input-prefix"><span>₹</span><input class="input" id="pkgRate-${id}" data-pkg-field="rate" type="number" min="0" step="1" inputmode="decimal" placeholder="0" value="${esc(p.rate == null ? '' : p.rate)}"></div>
          ${err('rate')}
        </div>
        <button type="button" class="icon-btn icon-btn-danger" data-remove-pkg="${id}" aria-label="Remove package" title="Remove package">${icon('trash', 17)}</button>
      </div>
      <button type="button" class="pkg-toggle" data-toggle-pkg="${id}" aria-expanded="false" aria-controls="pkgDetails-${id}">${icon('chevron-right', 14)} Included KM / hours and extra rates</button>
      <div class="pkg-details" id="pkgDetails-${id}" hidden>
        <div class="form-grid">
          ${detailField('includedKm', 'Included KM', { suffix: 'km', placeholder: '80' })}
          ${detailField('includedHours', 'Included hours', { suffix: 'hrs', placeholder: '8' })}
          ${detailField('extraPerKm', 'Extra per km', { prefix: '₹', placeholder: '0' })}
          ${detailField('extraPerHour', 'Extra per hour', { prefix: '₹', placeholder: '0' })}
        </div>
      </div>
    </div>`;
  }

  function render(route) {
    const db = Store.data;
    const editing = route.query.edit ? db.cars.find((c) => c.id === route.query.edit) : null;
    let initial;
    if (editing) {
      initial = {
        model: editing.model || '', regNo: editing.regNo || '', type: editing.type || '',
        packages: (editing.packages || []).map((p) => ({
          id: p.id || uid('pkg'), name: p.name || '', rate: p.rate == null ? '' : p.rate,
          includedKm: p.includedKm == null ? '' : p.includedKm, includedHours: p.includedHours == null ? '' : p.includedHours,
          extraPerKm: p.extraPerKm == null ? '' : p.extraPerKm, extraPerHour: p.extraPerHour == null ? '' : p.extraPerHour, auto: false
        })),
        exclusions: Array.isArray(editing.exclusions) ? editing.exclusions.slice() : []
      };
    } else {
      initial = {
        model: '', regNo: '', type: '',
        packages: [{ id: uid('pkg'), name: DEFAULT_PACKAGE_NAME, rate: '', includedKm: 80, includedHours: 8, extraPerKm: '', extraPerHour: '', auto: true }],
        exclusions: EXCLUSION_OPTIONS.slice()
      };
    }
    const typeOptions = `<option value="">Select vehicle type</option>` + VEHICLE_TYPES.map((t) => `<option value="${esc(t)}"${initial.type === t ? ' selected' : ''}>${esc(t)}</option>`).join('');
    const banner = editing ? `<div class="notice-banner info">${icon('edit', 16)}<div>You are editing <strong>${esc(editing.model)}</strong> (${esc(editing.regNo)}). Package updates apply to new bookings; existing bookings keep their saved fare.</div></div>` : '';

    const html = `
      <div class="page">
        <header class="page-head">
          <div>
            <p class="eyebrow">Fleet</p>
            <h1>${editing ? 'Edit car' : 'Add car'}</h1>
            <p class="page-sub">${editing ? 'Update the car details, packages and excluded charges shown to customers.' : 'Add a car to your fleet with ready-made packages so bookings and fares take seconds.'}</p>
          </div>
          <div class="page-actions"><a class="btn btn-ghost" href="#/fleet">${icon('car', 17)} Fleet &amp; cars</a></div>
        </header>

        <div class="form-layout wide-aside">
          <form class="card form-card" id="carForm" novalidate autocomplete="off">
            ${banner}
            <div class="form-grid">
              ${fieldHtml({ name: 'model', label: 'Car name / model', value: initial.model, placeholder: 'e.g. Maruti Suzuki Ertiga', attrs: 'maxlength="70"' })}
              ${fieldHtml({ name: 'regNo', label: 'Registration number', value: initial.regNo, placeholder: 'MH12 AB 1234', attrs: 'maxlength="20"' })}
              <div class="field" data-field="type">
                <label for="f-type">Vehicle type</label>
                <div class="select-wrap"><select class="select" id="f-type" name="type">${typeOptions}</select></div>
                <p class="field-error" data-error="type" hidden></p>
              </div>
            </div>

            <section class="subpanel packages-panel" style="margin-top:22px">
              <div class="subpanel-head">
                <div class="subpanel-title">
                  <span class="section-icon">${icon('ticket', 18)}</span>
                  <div><h2>Packages &amp; rates</h2><p>Give each package a clear name and rate. Add limits and extra rates for a precise quote.</p></div>
                </div>
              </div>
              <p class="field-error" data-error="packages" hidden style="margin-bottom:10px"></p>
              <div id="packageList"></div>
              <div class="packages-foot">
                <button type="button" class="btn btn-soft btn-sm" id="addPackageBtn">${icon('plus', 16)} Add package</button>
                <span class="packages-foot-note">Pick a preset or type your own package name.</span>
              </div>
              <datalist id="packagePresets">${PACKAGE_PRESETS.map((p) => `<option value="${esc(p)}"></option>`).join('')}</datalist>
            </section>

            <section class="subpanel exclusions-panel">
              <div class="exclusions-head">
                <h2>Not included in package rates</h2>
                <p>Tick the charges payable separately by the customer. These show as extras on bookings.</p>
              </div>
              <div class="exclusion-grid">
                ${EXCLUSION_OPTIONS.map((x) => `<label class="exclusion-option"><input type="checkbox" name="exclusions" value="${esc(x)}"${initial.exclusions.includes(x) ? ' checked' : ''}><span class="check-box">${icon('check', 13)}</span><span>${esc(x)}</span></label>`).join('')}
              </div>
            </section>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary btn-lg">${icon('check', 17)} ${editing ? 'Update car' : 'Save car'}</button>
              <a class="btn btn-secondary btn-lg" href="#/fleet">Cancel</a>
            </div>
          </form>

          <aside class="form-aside" aria-label="Live preview">
            <div class="card preview-card sticky">
              <div class="preview-card-head">
                <p class="eyebrow">Live preview</p>
                <h2>How customers see it</h2>
              </div>
              <div class="preview-body">
                <div id="carPreview"></div>
                <p class="preview-note">${icon('info', 14)}<span>This is what appears when a booking uses this vehicle number and package.</span></p>
              </div>
            </div>
            <div class="tip-card">
              <h3>${icon('sparkles', 16)} Package tips</h3>
              <ul>
                <li>Use “Included KM” and “Included hours” to define what the base rate covers.</li>
                <li>Set extra per km and per hour rates so drivers can quote overages confidently.</li>
                <li>Open “Included KM / hours and extra rates” on any package to edit its limits.</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>`;

    function mount() {
      const form = JGT.$('#carForm');
      const packageList = JGT.$('#packageList');
      const previewEl = JGT.$('#carPreview');
      const addBtn = JGT.$('#addPackageBtn');

      const readPackages = () => Array.from(packageList.querySelectorAll('.pkg-edit')).map((row) => {
        const get = (k) => { const el = row.querySelector(`[data-pkg-field="${k}"]`); return el ? el.value : ''; };
        return { id: row.dataset.pkgId, name: get('name').trim(), rate: get('rate'), includedKm: get('includedKm'), includedHours: get('includedHours'), extraPerKm: get('extraPerKm'), extraPerHour: get('extraPerHour') };
      });
      const collect = () => ({
        model: String(form.elements.model.value || '').trim(), regNo: String(form.elements.regNo.value || '').trim(), type: String(form.elements.type.value || ''),
        packages: readPackages(),
        exclusions: Array.from(form.querySelectorAll('input[name="exclusions"]:checked')).map((el) => el.value)
      });
      const refreshPreview = () => { previewEl.innerHTML = carPreviewHTML(collect()); };
      const renderPackages = () => {
        packageList.innerHTML = initial.packages.length
          ? initial.packages.map((p) => packageRowHTML(p, false)).join('')
          : '<div class="pkg-empty">No packages yet. Add your first package and rate.</div>';
      };

      renderPackages();
      refreshPreview();
      bindLiveErrorClear(form);

      addBtn.addEventListener('click', () => {
        const empty = packageList.querySelector('.pkg-empty');
        if (empty) empty.remove();
        const p = { id: uid('pkg'), name: '', rate: '', includedKm: '', includedHours: '', extraPerKm: '', extraPerHour: '', auto: true };
        packageList.insertAdjacentHTML('beforeend', packageRowHTML(p, true));
        clearFieldError(form, 'packages');
        clearErrors(form.querySelector('.packages-panel'));
        refreshPreview();
        const row = packageList.lastElementChild;
        const input = row.querySelector('[data-pkg-field="name"]');
        try { row.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) { /* noop */ }
        input.focus();
      });

      packageList.addEventListener('click', (e) => {
        const toggle = e.target.closest('[data-toggle-pkg]');
        if (toggle) {
          const id = toggle.dataset.togglePkg;
          const panel = JGT.$('#pkgDetails-' + id);
          if (!panel) return;
          const open = toggle.getAttribute('aria-expanded') === 'true';
          toggle.setAttribute('aria-expanded', String(!open));
          panel.hidden = open;
          return;
        }
        const remove = e.target.closest('[data-remove-pkg]');
        if (remove) {
          const row = remove.closest('.pkg-edit');
          if (row) row.remove();
          if (!packageList.querySelector('.pkg-edit')) packageList.innerHTML = '<div class="pkg-empty">No packages yet. Add your first package and rate.</div>';
          refreshPreview();
        }
      });

      packageList.addEventListener('input', (e) => {
        const t = e.target;
        const row = t.closest && t.closest('.pkg-edit');
        if (row && t.dataset && t.dataset.pkgField) {
          if (t.dataset.pkgField === 'name' && row.dataset.auto !== '0') {
            const parsed = parsePreset(t.value);
            if (parsed) {
              const kmEl = row.querySelector('[data-pkg-field="includedKm"]');
              const hrsEl = row.querySelector('[data-pkg-field="includedHours"]');
              if (kmEl) kmEl.value = parsed.km;
              if (hrsEl) hrsEl.value = parsed.hrs;
            }
          } else if (['includedKm', 'includedHours', 'extraPerKm', 'extraPerHour'].includes(t.dataset.pkgField)) {
            row.dataset.auto = '0';
          }
        }
        refreshPreview();
      });
      packageList.addEventListener('change', refreshPreview);

      form.addEventListener('input', (e) => { if (!e.target.closest('#packageList')) refreshPreview(); });
      form.addEventListener('change', (e) => { if (e.target.closest('#packageList')) refreshPreview(); });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const d = collect();
        const errors = {};
        if (!d.model) errors.model = 'Enter the car name or model.';
        if (!d.regNo) errors.regNo = 'Enter the registration number.';
        else if (!isValidRegNo(d.regNo)) errors.regNo = 'Enter a valid registration number, e.g. MH12 AB 1234.';
        else {
          const dup = db.cars.find((c) => (!editing || c.id !== editing.id) && JGT.normalizeVehicleNo(c.regNo) === JGT.normalizeVehicleNo(d.regNo));
          if (dup) errors.regNo = `Already saved for ${dup.model}. Use a different registration number.`;
        }
        if (!d.type) errors.type = 'Select a vehicle type.';
        if (!d.packages.length) errors.packages = 'Add at least one package with a name and rate.';
        const seen = new Map();
        d.packages.forEach((p, i) => {
          if (!p.name) errors[`pkg-${p.id}-name`] = 'Enter a package name.';
          else {
            const key = p.name.toLowerCase();
            if (seen.has(key)) errors[`pkg-${p.id}-name`] = `Same name as package ${seen.get(key) + 1}. Use a unique name.`;
            else seen.set(key, i);
          }
          if (p.rate === '' || num(p.rate) <= 0) errors[`pkg-${p.id}-rate`] = 'Enter a rate greater than ₹0.';
          ['includedKm', 'includedHours', 'extraPerKm', 'extraPerHour'].forEach((k) => {
            if (p[k] !== '' && num(p[k]) < 0) errors[`pkg-${p.id}-${k}`] = 'Cannot be negative.';
          });
        });

        // Open any collapsed package details that contain an error
        d.packages.forEach((p) => {
          const keys = ['includedKm', 'includedHours', 'extraPerKm', 'extraPerHour'];
          if (keys.some((k) => errors[`pkg-${p.id}-${k}`])) {
            const btn = packageList.querySelector(`[data-toggle-pkg="${p.id}"]`);
            const panel = JGT.$('#pkgDetails-' + p.id);
            if (btn && panel && panel.hidden) { btn.setAttribute('aria-expanded', 'true'); panel.hidden = false; }
          }
        });

        if (showErrors(form, errors)) {
          JGT.toast('Please check the highlighted fields', 'error', 'A few car or package details need your attention.');
          return;
        }

        const now = new Date().toISOString();
        const car = {
          id: editing ? editing.id : uid('car'), model: d.model, regNo: JGT.upperReg(d.regNo), type: d.type,
          packages: d.packages.map((p) => ({
            id: p.id, name: p.name, rate: num(p.rate),
            includedKm: p.includedKm === '' ? null : num(p.includedKm), includedHours: p.includedHours === '' ? null : num(p.includedHours),
            extraPerKm: p.extraPerKm === '' ? null : num(p.extraPerKm), extraPerHour: p.extraPerHour === '' ? null : num(p.extraPerHour)
          })),
          exclusions: d.exclusions, createdAt: editing ? editing.createdAt : now, updatedAt: now
        };
        if (editing) {
          const idx = db.cars.findIndex((c) => c.id === editing.id);
          if (idx >= 0) db.cars[idx] = car; else db.cars.unshift(car);
        } else {
          db.cars.unshift(car);
        }
        Store.addHistory({
          kind: 'car', action: editing ? 'updated' : 'created',
          title: editing ? `${car.model} (${car.regNo}) updated` : `${car.model} added to fleet`,
          detail: `${car.regNo} · ${car.type} · ${car.packages.length} package${car.packages.length === 1 ? '' : 's'} · ${car.packages[0].name} at ${money(car.packages[0].rate)}`,
          at: now, link: `#/fleet?highlight=${car.id}`
        });
        Store.save();
        JGT.navigate(`#/fleet?highlight=${car.id}`);
        JGT.toast(editing ? 'Car updated' : 'Car added to fleet', 'success', `${car.model} · ${car.packages.length} package${car.packages.length === 1 ? '' : 's'} saved.`);
      });
    }

    return { html, mount };
  }

  JGT.registerRoute('add-car', {
    nav: 'add-car',
    meta(route) { return route.query.edit ? { crumb: 'Edit car', title: 'Edit car' } : { crumb: 'Add car', title: 'Add car' }; },
    render
  });
})();
