/* Jay Ganesh Travels — shared form helpers */
(function () {
  'use strict';
  const JGT = window.JGT;
  const { esc } = JGT;

  function fieldHtml(o) {
    const id = o.id || ('f-' + o.name);
    const label = `<label for="${id}">${esc(o.label)}${o.optional ? ' <span class="optional">(optional)</span>' : ''}</label>`;
    let control;
    const common = `id="${id}" name="${o.name}" ${o.attrs || ''}`;
    if (o.type === 'textarea') {
      control = `<textarea class="textarea" ${common} rows="${o.rows || 3}" placeholder="${esc(o.placeholder || '')}">${esc(o.value == null ? '' : o.value)}</textarea>`;
    } else {
      control = `<input class="input" ${common} type="${o.type || 'text'}" value="${esc(o.value == null ? '' : o.value)}" placeholder="${esc(o.placeholder || '')}"${o.list ? ` list="${o.list}"` : ''}${o.min !== undefined ? ` min="${o.min}"` : ''}${o.step !== undefined ? ` step="${o.step}"` : ''}${o.inputmode ? ` inputmode="${o.inputmode}"` : ''}${o.autocomplete ? ` autocomplete="${o.autocomplete}"` : ''}>`;
    }
    if (o.prefix) control = `<div class="input-prefix"><span>${esc(o.prefix)}</span>${control}</div>`;
    if (o.suffix) control = `<div class="input-suffix">${control}<span>${esc(o.suffix)}</span></div>`;
    const spanCls = o.span === 2 ? ' span-2' : o.span === 3 ? ' span-3' : '';
    const hint = o.hint ? `<p class="field-hint"${o.hintId ? ` id="${o.hintId}"` : ''}>${o.hint}</p>` : '';
    return `<div class="field${spanCls}" data-field="${o.name}">${label}${control}${hint}<p class="field-error" data-error="${o.name}" hidden></p></div>`;
  }

  function clearFieldError(form, key) {
    if (!key) return;
    let errEl;
    try { errEl = form.querySelector(`[data-error="${key}"]`); } catch (e) { errEl = null; }
    if (!errEl) return;
    errEl.hidden = true;
    errEl.textContent = '';
    const field = errEl.closest('.field');
    if (field) {
      field.querySelectorAll('.is-invalid').forEach((el) => { el.classList.remove('is-invalid'); el.removeAttribute('aria-invalid'); });
    }
    if (key === 'charges') {
      const list = form.querySelector('#chargeList');
      if (list) list.classList.remove('is-invalid');
    }
  }

  function clearErrors(form) {
    form.querySelectorAll('.field-error').forEach((el) => { el.hidden = true; el.textContent = ''; });
    form.querySelectorAll('.is-invalid').forEach((el) => { el.classList.remove('is-invalid'); el.removeAttribute('aria-invalid'); });
  }

  function showErrors(form, errors) {
    clearErrors(form);
    const keys = Object.keys(errors);
    if (!keys.length) return false;
    let firstTarget = null;
    keys.forEach((key) => {
      let errEl;
      try { errEl = form.querySelector(`[data-error="${key}"]`); } catch (e) { errEl = null; }
      if (!errEl) return;
      errEl.textContent = errors[key];
      errEl.hidden = false;
      const field = errEl.closest('.field');
      const ctl = field ? field.querySelector('input, select, textarea') : null;
      if (ctl) { ctl.classList.add('is-invalid'); ctl.setAttribute('aria-invalid', 'true'); }
      if (key === 'charges') {
        const list = form.querySelector('#chargeList');
        if (list) list.classList.add('is-invalid');
      }
      if (!firstTarget) firstTarget = ctl || errEl;
    });
    if (firstTarget) {
      const focusEl = firstTarget.focus ? firstTarget : firstTarget.querySelector('input, select, textarea');
      try { firstTarget.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { /* noop */ }
      window.setTimeout(() => { if (focusEl && focusEl.focus) { try { focusEl.focus({ preventScroll: true }); } catch (e) { /* noop */ } } }, 240);
    }
    return true;
  }

  function bindLiveErrorClear(form) {
    const handler = (e) => {
      const t = e.target;
      if (!t) return;
      if (t.name) clearFieldError(form, t.name);
      if (t.closest && t.closest('#chargeList')) clearFieldError(form, 'charges');
      if (t.closest && t.closest('#packageList')) {
        const row = t.closest('.pkg-edit');
        if (row) {
          const nameErr = form.querySelector(`[data-error="pkg-${row.dataset.pkgId}-name"]`);
          if (nameErr) { nameErr.hidden = true; nameErr.textContent = ''; row.querySelector('[data-pkg-field="name"]').classList.remove('is-invalid'); }
        }
        const rateErr = form.querySelector(`[data-error="pkg-${row.dataset.pkgId}-rate"]`);
        if (rateErr) { rateErr.hidden = true; rateErr.textContent = ''; row.querySelector('[data-pkg-field="rate"]').classList.remove('is-invalid'); }
      }
    };
    form.addEventListener('input', handler);
    form.addEventListener('change', handler);
  }

  function phoneDigits(v) { return String(v || '').replace(/\D/g, ''); }
  function isValidPhone(v) {
    const d = phoneDigits(v);
    if (d.length === 10) return true;
    if (d.length === 11) return d.startsWith('0');
    if (d.length === 12) return d.startsWith('91');
    return false;
  }
  function isValidRegNo(v) {
    const n = JGT.normalizeVehicleNo(v);
    return n.length >= 6 && n.length <= 14 && /^[A-Z0-9]+$/.test(n);
  }

  Object.assign(JGT, { fieldHtml, clearFieldError, clearErrors, showErrors, bindLiveErrorClear, phoneDigits, isValidPhone, isValidRegNo });
})();
