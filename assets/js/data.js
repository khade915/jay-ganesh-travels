/* Jay Ganesh Travels — data helpers & local store */
(function () {
  'use strict';

  const JGT = (window.JGT = window.JGT || {});
  const STORAGE_KEY = 'jayGaneshTravels.v2';
  const DATA_VERSION = 2;

  const VEHICLE_TYPES = ['Hatchback', 'Sedan', 'SUV', 'MUV', 'Tempo Traveller', 'Luxury', 'Mini Bus'];
  const SERVICE_TYPES = ['Trip Fare', 'Driver Allowance', 'Night Charge', 'Toll / Parking', 'State Permit', 'Extra KM', 'Extra Hours', 'Other'];
  const EXCLUSION_OPTIONS = ['Driver Food', 'Night Charge', 'Toll / Tax', 'Parking'];
  const PACKAGE_PRESETS = [
    'Pune local - 8 hrs / 80 km',
    'Pune to Mumbai drop - 150 km',
    'Pune to Mumbai airport drop - 160 km',
    'Lonavala round trip - 140 km',
    'Outstation - 250 km/day',
    'Pune to Shirdi & return - 420 km'
  ];
  const DEFAULT_PACKAGE_NAME = 'Pune local - 8 hrs / 80 km';
  const BOOKING_STATUSES = ['Upcoming', 'Ongoing', 'Completed', 'Cancelled'];

  /* ---------- small utilities ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const num = (v) => {
    const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/,/g, ''));
    return Number.isFinite(n) ? n : 0;
  };
  const esc = (v) => String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  let uidCounter = 0;
  const uid = (prefix) => {
    uidCounter += 1;
    return `${prefix || 'id'}_${Date.now().toString(36)}${uidCounter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  };
  const money = (value) => {
    const n = Math.round((Number(value) || 0) * 100) / 100;
    return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  };
  const compactMoney = (value) => {
    const n = Number(value) || 0;
    if (n >= 10000000) return '₹' + (n / 10000000).toFixed(n % 10000000 === 0 ? 0 : 1) + ' Cr';
    if (n >= 100000) return '₹' + (n / 100000).toFixed(n % 100000 === 0 ? 0 : 1) + ' L';
    if (n >= 1000) return '₹' + (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + 'k';
    return money(n);
  };
  const normalizeVehicleNo = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const upperReg = (v) => String(v || '').trim().toUpperCase().replace(/\s+/g, ' ');

  /* ---------- dates ---------- */
  const todayISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const dateOffsetISO = (days, base) => {
    const b = base ? new Date(base) : new Date();
    const d = new Date(b.getFullYear(), b.getMonth(), b.getDate() + days, 12, 0, 0);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const localDateTime = (days, time) => `${dateOffsetISO(days)}T${time || '09:00'}`;
  const parseDateOnly = (iso) => {
    if (!iso) return null;
    const p = String(iso).slice(0, 10).split('-').map(Number);
    if (!p[0] || !p[1] || !p[2]) return null;
    const d = new Date(p[0], p[1] - 1, p[2]);
    return isNaN(d.getTime()) ? null : d;
  };
  const parseLocalDateTime = (v) => {
    if (!v) return null;
    const s = String(v);
    const [datePart, timePart = '00:00'] = s.split('T');
    const p = datePart.split('-').map(Number);
    const t = timePart.slice(0, 5).split(':').map(Number);
    if (!p[0] || !p[1] || !p[2]) return null;
    const d = new Date(p[0], p[1] - 1, p[2], t[0] || 0, t[1] || 0);
    return isNaN(d.getTime()) ? null : d;
  };
  const fmtDate = (iso) => {
    if (!iso) return '—';
    const d = String(iso).includes('T') ? parseLocalDateTime(iso) : parseDateOnly(String(iso).slice(0, 10));
    if (!d) return '—';
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };
  const fmtDateShort = (iso) => {
    if (!iso) return '—';
    const d = String(iso).includes('T') ? parseLocalDateTime(iso) : parseDateOnly(String(iso).slice(0, 10));
    if (!d) return '—';
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  };
  const fmtTime = (v) => {
    const d = parseLocalDateTime(v);
    if (!d) return '';
    return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase();
  };
  const fmtDateTime = (v) => {
    const d = parseLocalDateTime(v);
    if (!d) return '—';
    return `${fmtDateShort(v)} ${d.getFullYear()}, ${fmtTime(v)}`;
  };
  const dateInputValue = (iso) => (iso ? String(iso).slice(0, 10) : '');
  const durationBetween = (start, end) => {
    const a = parseLocalDateTime(start), b = parseLocalDateTime(end);
    if (!a || !b || b <= a) return '';
    const totalHours = Math.round((b - a) / 3600000);
    const daySpan = Math.round((parseDateOnly(String(end).slice(0, 10)) - parseDateOnly(String(start).slice(0, 10))) / 86400000) + 1;
    const hrs = totalHours === 1 ? '1 hour' : `${totalHours} hours`;
    if (daySpan > 1) return `${daySpan} days · ${fmtTime(start)} – ${fmtTime(end)}`;
    return `${hrs} · ${fmtTime(start)} – ${fmtTime(end)}`;
  };
  const to12h = (hhmm) => {
    const [h, m] = String(hhmm || '00:00').split(':').map(Number);
    const d = new Date(2000, 0, 1, h || 0, m || 0);
    return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase();
  };

  /* ---------- amount in words (Indian system) ---------- */
  const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const twoDigits = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ' ' + ONES[n % 10] : ''}`);
  const threeDigits = (n) => {
    const h = Math.floor(n / 100), r = n % 100;
    return [h ? `${ONES[h]} Hundred` : '', r ? twoDigits(r) : ''].filter(Boolean).join(' ');
  };
  const amountInWords = (value) => {
    let n = Math.max(0, Math.round((Number(value) || 0) * 100) / 100);
    const rupees = Math.floor(n + 1e-9);
    const paise = Math.round((n - rupees) * 100);
    if (rupees === 0 && paise === 0) return 'Zero Rupees Only';
    if (rupees > 999999999) return money(value) + ' Only';
    const parts = [];
    const crore = Math.floor(rupees / 10000000);
    const lakh = Math.floor((rupees % 10000000) / 100000);
    const thousand = Math.floor((rupees % 100000) / 1000);
    const rest = rupees % 1000;
    if (crore) parts.push(`${threeDigits(crore)} Crore`);
    if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
    if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
    if (rest) parts.push(threeDigits(rest));
    let out = parts.join(' ') + ' Rupees';
    if (paise) out += ` and ${twoDigits(paise)} Paise`;
    return out + ' Only';
  };

  /* ---------- bill helpers ---------- */
  const billSubtotal = (bill) => (bill && Array.isArray(bill.charges) ? bill.charges : [])
    .reduce((sum, c) => sum + num(c.amount), 0);
  const billTotal = (bill) => Math.max(0, billSubtotal(bill) - num(bill && bill.advance));
  const billStatus = (bill) => {
    const total = billSubtotal(bill), adv = num(bill && bill.advance);
    if (adv >= total && total > 0) return 'paid';
    if (adv > 0) return 'partial';
    return 'unpaid';
  };
  const tripRange = (start, end) => {
    if (!start) return '';
    const s = String(start).slice(0, 10);
    const e = end ? String(end).slice(0, 10) : '';
    if (!e || e === s) return fmtDate(s);
    return `${fmtDate(s)} → ${fmtDate(e)}`;
  };
  const chargeLabel = (c) => {
    if (!c) return '';
    const custom = String(c.custom == null ? '' : c.custom).trim();
    if (c.service === 'Other' && custom) return custom;
    return String(c.service || '');
  };
  const waNumber = (phone) => {
    let d = String(phone == null ? '' : phone).replace(/\D/g, '');
    if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
    if (d.length === 10) d = '91' + d;
    if ((d.length === 12 && d.slice(0, 2) === '91') || (d.length > 10 && d.length <= 15)) return d;
    return '';
  };
  const whatsappLink = (phone, message) => {
    const n = waNumber(phone);
    if (!n) return '';
    return `https://wa.me/${n}?text=${encodeURIComponent(String(message || ''))}`;
  };
  const bookingSnapshot = (car, pkg) => ({
    packageId: pkg.id,
    name: pkg.name,
    rate: num(pkg.rate),
    includedKm: pkg.includedKm === '' || pkg.includedKm == null ? null : num(pkg.includedKm),
    includedHours: pkg.includedHours === '' || pkg.includedHours == null ? null : num(pkg.includedHours),
    extraPerKm: pkg.extraPerKm === '' || pkg.extraPerKm == null ? null : num(pkg.extraPerKm),
    extraPerHour: pkg.extraPerHour === '' || pkg.extraPerHour == null ? null : num(pkg.extraPerHour),
    exclusions: Array.isArray(car.exclusions) ? car.exclusions.slice() : [],
    carModel: car.model,
    vehicleType: car.type
  });

  /* ---------- fresh start ---------- */
  function createEmptyData() {
    return {
      version: DATA_VERSION,
      cars: [],
      bookings: [],
      bills: [],
      history: [],
      counters: { bill: 0, booking: 0 }
    };
  }

  /* ---------- store ---------- */
  function isValidData(d) {
    return d && typeof d === 'object' && Array.isArray(d.cars) && Array.isArray(d.bookings) && Array.isArray(d.bills) && d.counters;
  }

  const Store = {
    data: null,
    storageAvailable: true,
    load() {
      let parsed = null;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) parsed = JSON.parse(raw);
      } catch (e) {
        this.storageAvailable = false;
      }
      if (isValidData(parsed)) {
        this.data = parsed;
        if (!Array.isArray(this.data.history)) this.data.history = [];
        if (!this.data.counters || typeof this.data.counters.bill !== 'number') this.data.counters = { bill: this.data.bills.length, booking: this.data.bookings.length };
      } else {
        this.data = createEmptyData();
        this.save();
      }
      return this.data;
    },
    save() {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
        this.storageAvailable = true;
        return true;
      } catch (e) {
        this.storageAvailable = false;
        return false;
      }
    },
    reset() {
      this.data = createEmptyData();
      this.save();
    },
    peekCode(kind) {
      const prefix = kind === 'booking' ? 'BKG' : 'JGT';
      const next = (this.data.counters[kind] || 0) + 1;
      return `${prefix}-${String(next).padStart(4, '0')}`;
    },
    nextCode(kind) {
      const prefix = kind === 'booking' ? 'BKG' : 'JGT';
      this.data.counters[kind] = (this.data.counters[kind] || 0) + 1;
      return `${prefix}-${String(this.data.counters[kind]).padStart(4, '0')}`;
    },
    findCarByReg(regNo) {
      const n = normalizeVehicleNo(regNo);
      if (!n) return null;
      return this.data.cars.find((c) => normalizeVehicleNo(c.regNo) === n) || null;
    },
    addHistory(entry) {
      if (!Array.isArray(this.data.history)) this.data.history = [];
      const item = Object.assign({ id: uid('hist'), at: new Date().toISOString(), kind: 'system', action: 'updated', title: '', detail: '', link: '' }, entry);
      this.data.history.unshift(item);
      if (this.data.history.length > 500) this.data.history.length = 500;
      return item;
    }
  };

  Object.assign(JGT, {
    STORAGE_KEY, DATA_VERSION, VEHICLE_TYPES, SERVICE_TYPES, EXCLUSION_OPTIONS, PACKAGE_PRESETS, DEFAULT_PACKAGE_NAME, BOOKING_STATUSES,
    Store, createEmptyData,
    pad, clone, num, esc, uid, money, compactMoney, normalizeVehicleNo, upperReg,
    todayISO, dateOffsetISO, localDateTime, parseDateOnly, parseLocalDateTime, fmtDate, fmtDateShort, fmtTime, fmtDateTime, dateInputValue, durationBetween, to12h,
    amountInWords, billSubtotal, billTotal, billStatus, bookingSnapshot,
    tripRange, chargeLabel, waNumber, whatsappLink
  });
})();
