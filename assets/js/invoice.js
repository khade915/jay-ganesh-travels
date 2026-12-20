/* Jay Ganesh Travels — invoice sheet, print view & booking detail */
(function () {
  'use strict';
  const JGT = window.JGT;
  const { icon, esc, money, num, Store, billSubtotal, billTotal, amountInWords, fmtDate, fmtDateTime, tripRange, chargeLabel, whatsappLink } = JGT;

  const STATUS_LABEL = { paid: 'Paid', partial: 'Partially paid', unpaid: 'Unpaid' };
  const PDF_MIME = 'application/pdf';
  const PDF_CACHE_LIMIT = 18;
  const pdfCache = new Map();

  function invoiceMessage(bill, opts) {
    const o = opts || {};
    const subtotal = billSubtotal(bill);
    const advance = num(bill.advance);
    const total = billTotal(bill);
    const vehicle = [bill.vehicleModel, bill.regNo].filter(Boolean).join(' · ');
    const lines = [
      `Namaste ${bill.customerName},`,
      '',
      o.manual
        ? `Your invoice ${bill.number} from Jay Ganesh Travels is ready. Please find the PDF attached here.`
        : `Your invoice ${bill.number} from Jay Ganesh Travels is attached as a PDF.`,
      `Trip: ${bill.route || '—'}`,
      `Date: ${tripRange(bill.tripDate, bill.tripEndDate) || '—'}`
    ];
    if (vehicle) lines.push(`Vehicle: ${vehicle}`);
    lines.push('', `Total: ${money(subtotal)}`, `Advance: ${money(advance)}`, `Balance due: ${money(total)}`);
    if (bill.notes) lines.push('', bill.notes);
    if (!/thank\s*you/i.test(String(bill.notes || ''))) lines.push('', 'Thank you for travelling with us!');
    lines.push('Jay Ganesh Travels · +91 9156351432 / 8087334978');
    return lines.join('\n');
  }

  function bookingMessage(b) {
    const lines = [
      `Namaste ${b.customerName},`,
      '',
      `Your booking ${b.code} with Jay Ganesh Travels is confirmed.`,
      `Trip: ${b.route || '—'}`,
      `Pickup: ${fmtDateTime(b.pickupAt)}`,
      `Return: ${fmtDateTime(b.returnAt)}`,
      `Vehicle: ${b.vehicleNo || '—'}`
    ];
    if (b.driverName) lines.push(`Driver: ${b.driverName}${b.driverPhone ? ` (${b.driverPhone})` : ''}`);
    lines.push('', `Fare: ${money(b.tripFare)}`, '', 'See you soon!', 'Jay Ganesh Travels · +91 9156351432 / 8087334978');
    return lines.join('\n');
  }

  function sendWhatsApp(phone, message) {
    const link = whatsappLink(phone, message);
    if (!link) {
      JGT.toast('WhatsApp needs a phone number', 'info', 'Add a valid 10-digit customer phone number first.');
      return false;
    }
    window.open(link, '_blank');
    return true;
  }

  /* ---------- Invoice PDF (generated in the browser, shared through WhatsApp) ---------- */
  function pdfKey(bill) {
    return String(bill && bill.id || '') + '::' + JSON.stringify(bill || {});
  }

  function pdfFileName(bill) {
    const no = String(bill && bill.number || 'Invoice').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
    return `Invoice-${no || 'Invoice'}.pdf`;
  }

  function prefersNativeShare() {
    const nav = window.navigator || {};
    const ua = String(nav.userAgent || '');
    if (/Android|iPhone|iPad|iPod|Mobile|IEMobile|Opera Mini|Silk/i.test(ua)) return true;
    return /Macintosh/i.test(ua) && Number(nav.maxTouchPoints) > 1;
  }

  function canSharePDF() {
    const nav = window.navigator || {};
    if (typeof nav.share !== 'function' || typeof nav.canShare !== 'function') return false;
    try {
      const probe = new File(['%PDF-1.4'], 'Invoice.pdf', { type: PDF_MIME });
      return !!nav.canShare({ files: [probe] });
    } catch (e) {
      return false;
    }
  }

  function canNativeSharePDF() {
    return prefersNativeShare() && canSharePDF();
  }

  function setPdfBusy(trigger, busy) {
    if (!trigger) return;
    trigger.classList.toggle('is-busy', !!busy);
    if (busy) {
      trigger.dataset.pdfBusy = '1';
      trigger.setAttribute('aria-busy', 'true');
    } else {
      delete trigger.dataset.pdfBusy;
      trigger.removeAttribute('aria-busy');
    }
    const label = trigger.querySelector ? trigger.querySelector('.btn-label') : null;
    if (label) {
      if (!label.dataset.idleLabel) label.dataset.idleLabel = label.textContent;
      label.textContent = busy ? (trigger.dataset.busyLabel || 'Preparing PDF…') : label.dataset.idleLabel;
    }
  }

  function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async function renderInvoicePDF(bill) {
    const h2i = window.htmlToImage;
    const JsPDF = window.jspdf && window.jspdf.jsPDF;
    if (!h2i || typeof h2i.toJpeg !== 'function') throw new Error('PDF renderer is not available.');
    if (!JsPDF) throw new Error('PDF writer is not available.');

    const stage = document.createElement('div');
    stage.className = 'pdf-stage';
    stage.setAttribute('aria-hidden', 'true');
    stage.innerHTML = invoiceHTML(bill);
    document.body.appendChild(stage);
    try {
      const sheet = stage.querySelector('.invoice-sheet');
      if (!sheet) throw new Error('Invoice markup is missing.');

      if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (e) { /* fonts fall back gracefully */ }
      }
      const imgs = Array.from(sheet.querySelectorAll('img'));
      await Promise.all(imgs.map((img) => (img.complete && img.naturalWidth > 0
        ? Promise.resolve()
        : new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
        }))));
      await new Promise((resolve) => window.setTimeout(resolve, 30));

      const width = Math.max(1, Math.ceil(sheet.getBoundingClientRect().width) || 800);
      const height = Math.max(1, Math.ceil(sheet.getBoundingClientRect().height) || 1000);
      const jpeg = await h2i.toJpeg(sheet, {
        pixelRatio: 2.5,
        quality: 0.96,
        backgroundColor: '#ffffff',
        width,
        height,
        fontEmbedCSS: window.JGT_PDF_FONT_CSS || undefined
      });
      if (!jpeg || jpeg.indexOf('data:image/jpeg') !== 0) throw new Error('Could not render the invoice.');

      const pdf = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 7;
      const img = pdf.getImageProperties(jpeg);
      const scale = Math.min((pageW - margin * 2) / img.width, (pageH - margin * 2) / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const x = (pageW - drawW) / 2;
      const y = margin;
      pdf.addImage(jpeg, 'JPEG', x, y, drawW, drawH, undefined, 'FAST');
      pdf.setProperties({
        title: `Invoice ${bill.number} - Jay Ganesh Travels`,
        subject: `Invoice ${bill.number} for ${bill.customerName}`,
        author: 'Jay Ganesh Travels',
        creator: 'Jay Ganesh Travels'
      });
      const out = pdf.output('blob');
      return out.type === PDF_MIME ? out : new Blob([out], { type: PDF_MIME });
    } finally {
      stage.remove();
    }
  }

  function getInvoicePDF(bill) {
    const key = pdfKey(bill);
    if (pdfCache.has(key)) return pdfCache.get(key);
    while (pdfCache.size >= PDF_CACHE_LIMIT) {
      const oldest = pdfCache.keys().next().value;
      if (oldest === key) break;
      pdfCache.delete(oldest);
    }
    const job = renderInvoicePDF(bill).catch((err) => {
      pdfCache.delete(key);
      throw err;
    });
    pdfCache.set(key, job);
    return job;
  }

  function warmInvoicePDF(bill) {
    if (!bill) return Promise.resolve(false);
    const key = pdfKey(bill);
    if (pdfCache.has(key)) return Promise.resolve(true);
    return getInvoicePDF(bill).then(() => true, () => false);
  }

  async function shareInvoicePDF(bill, trigger) {
    if (!bill) return false;
    if (trigger && trigger.dataset && trigger.dataset.pdfBusy === '1') return false;
    const nativeShare = canNativeSharePDF();
    const manualLink = whatsappLink(bill.customerPhone, invoiceMessage(bill, { manual: true }));
    setPdfBusy(trigger, true);
    try {
      const blob = await getInvoicePDF(bill);
      const fileName = pdfFileName(bill);

      if (nativeShare) {
        try {
          const file = new File([blob], fileName, { type: PDF_MIME });
          await window.navigator.share({
            files: [file],
            title: `Invoice ${bill.number} · Jay Ganesh Travels`,
            text: invoiceMessage(bill)
          });
          JGT.toast('Invoice PDF shared', 'success', `${fileName} was handed to the share sheet.`);
          return true;
        } catch (err) {
          if (err && err.name === 'AbortError') return false;
          /* Share sheet refused the file for another reason: fall back to download + WhatsApp. */
        }
      }

      downloadBlob(blob, fileName);
      if (manualLink) {
        let waWin = null;
        try { waWin = window.open(manualLink, '_blank'); } catch (e) { waWin = null; }
        if (waWin) JGT.toast('Invoice PDF downloaded', 'success', `Attach ${fileName} in the WhatsApp tab that just opened.`);
        else JGT.toast('Invoice PDF downloaded', 'info', `Open WhatsApp and attach ${fileName} to send it.`);
      } else {
        JGT.toast('Invoice PDF downloaded', 'info', `${fileName} saved. Add a valid customer phone number to open WhatsApp, or attach the PDF manually.`);
      }
      return true;
    } catch (err) {
      JGT.toast('Could not create the invoice PDF', 'error', 'Please try again, or use Print / Save PDF instead.');
      return false;
    } finally {
      setPdfBusy(trigger, false);
    }
  }

  function stampSVG(sid) {
    return `<svg viewBox="0 0 140 140" role="img" aria-label="Jay Ganesh Travels round stamp">
      <defs>
        <path id="stampTop-${sid}" d="M 22,70 A 48,48 0 0 1 118,70"/>
        <path id="stampBottom-${sid}" d="M 27,70 A 43,43 0 0 0 113,70"/>
      </defs>
      <circle cx="70" cy="70" r="64" fill="none" stroke="#1d4d9c" stroke-width="2.4"/>
      <circle cx="70" cy="70" r="59" fill="none" stroke="#1d4d9c" stroke-width=".9"/>
      <circle cx="70" cy="70" r="41" fill="none" stroke="#1d4d9c" stroke-width="1.1"/>
      <text font-family="'DM Sans',sans-serif" font-size="9.6" font-weight="700" letter-spacing="1.8" fill="#1d4d9c"><textPath href="#stampTop-${sid}" startOffset="50%" text-anchor="middle">JAY GANESH TRAVELS</textPath></text>
      <text font-family="'DM Sans',sans-serif" font-size="8.8" font-weight="700" letter-spacing="2.2" fill="#1d4d9c"><textPath href="#stampBottom-${sid}" startOffset="50%" text-anchor="middle">PUNE • INDIA</textPath></text>
      <text x="70" y="68" text-anchor="middle" font-family="'Fraunces',Georgia,serif" font-size="25" font-weight="700" fill="#1d4d9c">JGT</text>
      <text x="70" y="83" text-anchor="middle" font-family="'DM Sans',sans-serif" font-size="6.8" font-weight="700" letter-spacing="1.5" fill="#1d4d9c">EST. 2008</text>
      <path d="M37 70h10M93 70h10" stroke="#1d4d9c" stroke-width="1.3" stroke-linecap="round"/>
    </svg>`;
  }

  function invoiceHTML(bill) {
    const subtotal = billSubtotal(bill);
    const advance = num(bill.advance);
    const total = Math.max(0, subtotal - advance);
    const sid = String(bill.id || 'inv').replace(/[^a-zA-Z0-9]/g, '');
    const booking = bill.bookingId ? (Store.data.bookings || []).find((b) => b.id === bill.bookingId) : null;
    const km = bill.kmTravelled === '' || bill.kmTravelled === null || bill.kmTravelled === undefined ? '—' : `${esc(bill.kmTravelled)} km`;
    const hasTripRange = !!(bill.tripEndDate && String(bill.tripEndDate).slice(0, 10) !== String(bill.tripDate || '').slice(0, 10));
    const charges = Array.isArray(bill.charges) ? bill.charges : [];
    const logoSrc = window.JGT_LOGO_DATA_URI || 'assets/img/logo.png';
    const signatureSrc = window.JGT_SIGNATURE_DATA_URI || 'assets/img/signature.png';
    return `<div class="invoice-sheet">
      <div class="inv-head">
        <div class="inv-brand">
          <img class="inv-logo" src="${logoSrc}" alt="Jay Ganesh Travels">
          <div class="inv-brand-meta">
            <div class="inv-brand-tag">Safe journeys · Honest billing</div>
            <div class="inv-brand-contact">Khade Nivas, Hanuman Nagar, Kakade Vasti, Kondhawa BK, Pune 411048<br>+91 9156351432 / 8087334978 · Jayganeshtravels3132@gmail.com</div>
          </div>
        </div>
        <div class="inv-head-right">
          <div class="inv-word">Invoice</div>
          <div class="inv-meta">Invoice no. <strong>${esc(bill.number)}</strong><br>Invoice date <strong>${esc(fmtDate(bill.invoiceDate))}</strong>${booking ? `<br>Booking ref. <strong>${esc(booking.code)}</strong>` : ''}</div>
        </div>
      </div>

      <div class="inv-parties">
        <div class="inv-billto">
          <div class="inv-label">Billed to</div>
          <strong>${esc(bill.customerName)}</strong>
          ${bill.customerPhone ? `<span>${esc(bill.customerPhone)}</span>` : ''}
          ${bill.customerAddress ? `<span>${esc(bill.customerAddress)}</span>` : ''}
        </div>
      </div>

      <div class="inv-section">
        <div class="inv-label">Vehicle &amp; trip details</div>
        <div class="inv-trip-grid">
          <div class="inv-trip-cell span-2"><small>Vehicle</small><strong>${esc(bill.vehicleModel || '—')}${bill.vehicleType ? ` · ${esc(bill.vehicleType)}` : ''}</strong></div>
          <div class="inv-trip-cell"><small>Registration no.</small><strong>${esc(String(bill.regNo || '—').toUpperCase())}</strong></div>
          <div class="inv-trip-cell span-2"><small>Route / trip</small><strong>${esc(bill.route || '—')}</strong></div>
          <div class="inv-trip-cell"><small>${hasTripRange ? 'Trip dates' : 'Trip date'}</small><strong>${esc(tripRange(bill.tripDate, bill.tripEndDate) || '—')}</strong></div>
          <div class="inv-trip-cell"><small>KM travelled</small><strong>${km}</strong></div>
          <div class="inv-trip-cell"><small>Time / duration</small><strong>${esc(bill.duration || '—')}</strong></div>
          <div class="inv-trip-cell"><small>Driver name</small><strong>${esc(bill.driverName || '—')}</strong></div>
        </div>
      </div>

      <div class="inv-section">
        <table class="inv-charges">
          <thead><tr><th>#</th><th>Description</th><th>Amount</th></tr></thead>
          <tbody>
            ${charges.map((c, i) => `<tr><td class="idx">${String(i + 1).padStart(2, '0')}</td><td>${esc(chargeLabel(c))}</td><td>${money(c.amount)}</td></tr>`).join('')}
          </tbody>
        </table>
        <div class="inv-summary">
          <div class="inv-summary-inner">
            <div class="inv-sum-row"><span>Subtotal</span><strong>${money(subtotal)}</strong></div>
            <div class="inv-sum-row"><span>Advance received</span><strong>${advance > 0 ? '− ' + money(advance) : money(0)}</strong></div>
            <div class="inv-sum-total"><span>Balance due</span><strong>${money(total)}</strong></div>
            <div class="inv-words">${esc(amountInWords(total))}</div>
          </div>
        </div>
      </div>

      <div class="inv-bottom">
        <div class="inv-notes">
          <div class="inv-label">Notes &amp; payment terms</div>
          ${bill.notes ? `<p>${esc(bill.notes)}</p>` : '<p>Payment is due upon receipt of this invoice. Thank you for travelling with us.</p>'}
          <div class="inv-thanks">Thank you for choosing Jay Ganesh Travels.</div>
        </div>
        <div class="inv-auth">
          ${bill.includeStamp ? `<div class="inv-stamp">${stampSVG(sid)}</div>` : ''}
          ${bill.includeSignature ? `<div class="inv-sign"><img class="inv-sign-img" src="${signatureSrc}" alt="Signature of Shubham R Khade"></div><div class="inv-sign-line"></div>` : `<div class="inv-auth-none"><div class="inv-sign-line"></div></div>`}
          <div class="inv-auth-label"><strong>For Jay Ganesh Travels</strong>${bill.includeSignature ? 'Authorised signatory' : 'Signature not included on this copy'}</div>
        </div>
      </div>

      <div class="inv-foot">
        <span><strong>Jay Ganesh Travels</strong> · Safe journeys. Honest billing.</span>
        <span>This is a computer-generated invoice${bill.includeSignature || bill.includeStamp ? '' : ' · authorization not included'}.</span>
      </div>
    </div>`;
  }

  function openInvoice(id, opts) {
    const o = opts || {};
    const bill = Store.data.bills.find((b) => b.id === id);
    if (!bill) { JGT.toast('Invoice not found', 'error', 'It may have been deleted.'); return false; }
    const html = `
      <div class="invoice-toolbar no-print">
        <div class="invoice-toolbar-left">${icon('receipt', 18)}<strong>Invoice preview</strong></div>
        <div class="invoice-toolbar-actions">
          <button class="btn btn-wa btn-sm" type="button" id="whatsappInvoice" data-busy-label="Preparing PDF…" aria-label="Send invoice PDF on WhatsApp" title="Send invoice PDF on WhatsApp">${icon('whatsapp', 16)}<span class="btn-label">WhatsApp PDF</span></button>
          <button class="btn btn-primary btn-sm" type="button" id="printInvoice">${icon('printer', 16)} Print / Save PDF</button>
          <button class="btn btn-secondary btn-sm" type="button" data-modal-close>${icon('x', 16)} Close</button>
        </div>
      </div>
      <div class="invoice-scroll">${invoiceHTML(bill)}</div>`;
    JGT.openModal({
      headless: true, size: 'lg', className: 'invoice-modal', ariaLabel: `Invoice ${bill.number}`, bodyClass: 'has-invoice-modal', html,
      onMount(modal) {
        const btn = JGT.$('#printInvoice', modal);
        if (btn) btn.addEventListener('click', () => { window.print(); });
        const wa = JGT.$('#whatsappInvoice', modal);
        if (wa) wa.addEventListener('click', () => shareInvoicePDF(bill, wa));
        warmInvoicePDF(bill);
      },
      onClose: o.onClose || null
    });
    return true;
  }

  function openBookingDetail(id) {
    const b = Store.data.bookings.find((x) => x.id === id);
    if (!b) { JGT.toast('Booking not found', 'error', 'It may have been deleted.'); return; }
    const bill = b.billId ? Store.data.bills.find((x) => x.id === b.billId) : null;
    const pkg = b.packageSnapshot;
    const statusCls = 'pill-' + String(b.status || 'Upcoming').toLowerCase();
    const body = `
      <div class="detail-top">
        <div><h3>${esc(b.customerName)}</h3><p>${esc(b.code)} · ${esc(b.customerPhone)}</p></div>
        <span class="pill ${statusCls}">${esc(b.status)}</span>
      </div>
      <div class="detail-grid">
        <div class="detail-box"><small>Pickup date &amp; time</small><strong>${esc(fmtDateTime(b.pickupAt))}</strong></div>
        <div class="detail-box"><small>Expected return</small><strong>${esc(fmtDateTime(b.returnAt))}</strong></div>
        <div class="detail-box full"><small>Pickup address</small><strong>${esc(b.pickupAddress)}</strong></div>
        <div class="detail-box full"><small>Route / drop</small><strong>${esc(b.route)}</strong></div>
        <div class="detail-box"><small>Vehicle</small><strong>${esc((pkg && pkg.carModel) || b.vehicleNo)}</strong><span>${esc(b.vehicleNo)}</span></div>
        <div class="detail-box"><small>Driver</small><strong>${esc(b.driverName)}</strong><span>${esc(b.driverPhone)}</span></div>
        ${pkg ? `<div class="detail-box full"><small>Saved package</small><strong>${esc(pkg.name)}</strong><span>${money(pkg.rate)} package rate${pkg.includedKm != null ? ` · ${esc(pkg.includedKm)} km` : ''}${pkg.includedHours != null ? ` · ${esc(pkg.includedHours)} hrs` : ''}${pkg.extraPerKm != null ? ` · extra ${money(pkg.extraPerKm)}/km` : ''}${pkg.extraPerHour != null ? ` · ${money(pkg.extraPerHour)}/hr` : ''}</span>${Array.isArray(pkg.exclusions) && pkg.exclusions.length ? `<span style="margin-top:4px">Not included: ${esc(pkg.exclusions.join(', '))}</span>` : ''}</div>` : ''}
        <div class="detail-box accent full"><small>Trip fare</small><strong style="font-size:20px;font-family:var(--font-display)">${money(b.tripFare)}</strong>${bill ? `<span>Invoiced as ${esc(bill.number)} · ${esc(fmtDate(bill.invoiceDate))}</span>` : '<span>No invoice raised for this booking yet.</span>'}</div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-wa" type="button" id="bookingWhatsAppBtn">${icon('whatsapp', 15)} WhatsApp</button>
        <button class="btn btn-secondary" type="button" id="bookingEditBtn">${icon('edit', 15)} Edit booking</button>
        ${bill ? `<button class="btn btn-secondary" type="button" id="bookingBillBtn">${icon('receipt', 15)} View invoice</button>` : (b.status !== 'Cancelled' ? `<button class="btn btn-primary" type="button" id="bookingBillBtn">${icon('file-plus', 15)} Create bill</button>` : '')}
        <button class="btn btn-ghost" type="button" data-modal-close>Close</button>
      </div>`;
    JGT.openModal({
      title: `Booking ${b.code}`, size: 'lg', html: body,
      onMount(modal) {
        const wa = JGT.$('#bookingWhatsAppBtn', modal);
        if (wa) wa.addEventListener('click', () => sendWhatsApp(b.customerPhone, bookingMessage(b)));
        const edit = JGT.$('#bookingEditBtn', modal);
        if (edit) edit.addEventListener('click', () => { JGT.closeModal(true); JGT.navigate(`#/new-booking?edit=${b.id}`); });
        const billBtn = JGT.$('#bookingBillBtn', modal);
        if (billBtn) billBtn.addEventListener('click', () => {
          JGT.closeModal(true);
          if (bill) JGT.navigate(`#/bills?view=${bill.id}`);
          else JGT.navigate(`#/new-bill?from=${b.id}`);
        });
      }
    });
  }

  Object.assign(JGT, {
    invoiceHTML, openInvoice, openBookingDetail, INVOICE_STATUS_LABEL: STATUS_LABEL,
    invoiceMessage, bookingMessage, sendWhatsApp,
    shareInvoicePDF, warmInvoicePDF, canShareInvoicePDF: canNativeSharePDF,
    buildInvoicePDF: getInvoicePDF, invoicePDFFileName: pdfFileName
  });
})();
