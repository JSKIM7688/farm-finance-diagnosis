/* 공통 도구: 저장소, 숫자·날짜 표시, 알림, 확인 모달, 임시저장 */
window.FM = window.FM || {};

(function () {
  'use strict';

  var REAL_PREFIX = 'farmapp.';
  var DEMO_PREFIX = 'farm_demo_mode.';
  var MODE_KEY = 'farmapp_mode';

  FM.PREFIX = { real: REAL_PREFIX, demo: DEMO_PREFIX };

  FM.mode = function () {
    try { return localStorage.getItem(MODE_KEY) === 'demo' ? 'demo' : 'real'; }
    catch (e) { return 'real'; }
  };
  FM.setMode = function (m) {
    try { localStorage.setItem(MODE_KEY, m === 'demo' ? 'demo' : 'real'); } catch (e) {}
  };
  FM.prefix = function () { return FM.mode() === 'demo' ? DEMO_PREFIX : REAL_PREFIX; };

  FM.load = function (key, def) {
    try {
      var raw = localStorage.getItem(FM.prefix() + key);
      if (raw === null || raw === undefined) return def === undefined ? null : def;
      return JSON.parse(raw);
    } catch (e) {
      return def === undefined ? null : def;
    }
  };

  FM.store = function (key, value) {
    try {
      localStorage.setItem(FM.prefix() + key, JSON.stringify(value));
      return true;
    } catch (e) {
      FM.toast('저장 공간이 부족해 저장하지 못했습니다. 백업 후 오래된 자료를 정리해 주세요.');
      return false;
    }
  };

  FM.removeKey = function (key) {
    try { localStorage.removeItem(FM.prefix() + key); } catch (e) {}
  };

  FM.storageOK = function () {
    try {
      localStorage.setItem('farmapp_test', '1');
      localStorage.removeItem('farmapp_test');
      return true;
    } catch (e) { return false; }
  };

  FM.uid = function () {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  };

  /* ---------- 숫자 ---------- */
  FM.toNum = function (v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (v === null || v === undefined) return 0;
    var n = parseFloat(String(v).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : 0;
  };

  FM.won = function (n) {
    if (n === null || n === undefined || n === '' || !isFinite(n)) return '자료 없음';
    var r = Math.round(n);
    var sign = r < 0 ? '-' : '';
    return sign + Math.abs(r).toLocaleString('ko-KR') + '원';
  };

  FM.wonOr = function (n, fallback) {
    if (n === null || n === undefined || n === '' || !isFinite(n)) return fallback || '–';
    return FM.won(n);
  };

  FM.num = function (n) {
    if (n === null || n === undefined || !isFinite(n)) return '–';
    return Number(n).toLocaleString('ko-KR', { maximumFractionDigits: 1 });
  };

  FM.pct = function (n, digits) {
    if (n === null || n === undefined || !isFinite(n)) return '–';
    var d = digits === undefined ? 1 : digits;
    return Number(n).toFixed(d).replace(/\.0$/, '') + '%';
  };

  FM.esc = function (s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  FM.clamp = function (n, lo, hi) { return Math.min(hi, Math.max(lo, n)); };

  /* ---------- 날짜 ---------- */
  FM.pad = function (n) { return (n < 10 ? '0' : '') + n; };

  FM.todayISO = function () {
    var d = new Date();
    return d.getFullYear() + '-' + FM.pad(d.getMonth() + 1) + '-' + FM.pad(d.getDate());
  };

  FM.nowStamp = function () {
    var d = new Date();
    return FM.todayISO() + ' ' + FM.pad(d.getHours()) + ':' + FM.pad(d.getMinutes());
  };

  FM.fmtDate = function (iso) {
    if (!iso) return '–';
    var p = String(iso).slice(0, 10).split('-');
    if (p.length !== 3) return String(iso);
    return p[0] + '년 ' + Number(p[1]) + '월 ' + Number(p[2]) + '일';
  };

  FM.fmtDateShort = function (iso) {
    if (!iso) return '–';
    var p = String(iso).slice(0, 10).split('-');
    if (p.length !== 3) return String(iso);
    return Number(p[1]) + '/' + Number(p[2]);
  };

  FM.weekday = function (iso) {
    var names = ['일', '월', '화', '수', '목', '금', '토'];
    var d = new Date(String(iso).slice(0, 10) + 'T00:00:00');
    return isNaN(d.getTime()) ? '' : names[d.getDay()];
  };

  FM.thisMonth = function () { return FM.todayISO().slice(0, 7); };
  FM.thisYear = function () { return FM.todayISO().slice(0, 4); };

  FM.isoWeek = function (date) {
    var d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    var dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    var week = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return d.getUTCFullYear() + '-W' + FM.pad(week);
  };

  FM.thisWeekKey = function () { return FM.isoWeek(new Date()); };

  FM.weekRangeLabel = function (key) {
    var m = /^(\d{4})-W(\d{2})$/.exec(key || '');
    if (!m) return '';
    var y = Number(m[1]); var w = Number(m[2]);
    var jan4 = new Date(Date.UTC(y, 0, 4));
    var dayNum = jan4.getUTCDay() || 7;
    var monday = new Date(jan4.getTime() - (dayNum - 1) * 86400000 + (w - 1) * 7 * 86400000);
    var sunday = new Date(monday.getTime() + 6 * 86400000);
    function f(d) { return (d.getUTCMonth() + 1) + '/' + d.getUTCDate(); }
    return f(monday) + ' ~ ' + f(sunday);
  };

  FM.monthLabel = function (ym) {
    var p = String(ym || '').split('-');
    if (p.length < 2) return '';
    return Number(p[0]) + '년 ' + Number(p[1]) + '월';
  };

  /* ---------- 알림 ---------- */
  var toastTimer = null;
  FM.toast = function (msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  };

  /* ---------- 모달 ---------- */
  var modalRoot = null;
  function getRoot() {
    if (!modalRoot) modalRoot = document.getElementById('modal-root');
    return modalRoot;
  }

  FM.closeModal = function () {
    var root = getRoot();
    if (root) root.innerHTML = '';
    document.body.style.overflow = '';
  };

  FM.modal = function (opts) {
    var root = getRoot();
    if (!root) return null;
    root.innerHTML =
      '<div class="modal-overlay" data-overlay="1">' +
        '<div class="modal-box" role="dialog" aria-modal="true">' +
          (opts.title ? '<h3>' + FM.esc(opts.title) + '</h3>' : '') +
          '<div class="m-body">' + (opts.html || FM.esc(opts.message || '')) + '</div>' +
          '<div class="m-actions">' +
            (opts.cancelLabel === null || opts.cancelLabel === false ? '' :
              '<button type="button" class="btn btn-ghost" data-act="cancel">' + FM.esc(opts.cancelLabel || '취소') + '</button>') +
            '<button type="button" class="btn ' + (opts.danger ? 'btn-danger-solid' : 'btn-primary') + '" data-act="ok">' + FM.esc(opts.okLabel || '확인') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    var overlay = root.firstChild;
    var box = overlay.querySelector('.modal-box');
    function finish(v) {
      FM.closeModal();
      if (typeof opts.onClose === 'function') opts.onClose(v);
    }
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) finish(false);
    });
    var okBtn = overlay.querySelector('[data-act="ok"]');
    if (okBtn) okBtn.addEventListener('click', function () { finish(true); });
    var cancelBtn = overlay.querySelector('[data-act="cancel"]');
    if (cancelBtn) cancelBtn.addEventListener('click', function () { finish(false); });
    var focusEl = overlay.querySelector('[data-act="ok"]');
    if (focusEl) focusEl.focus();
    document.body.style.overflow = 'hidden';
    return { box: box, overlay: overlay, close: function () { FM.closeModal(); } };
  };

  FM.confirm = function (opts) {
    return new Promise(function (resolve) {
      FM.modal({
        title: opts.title || '확인해 주세요',
        message: opts.message || '',
        html: opts.html,
        okLabel: opts.okLabel || '확인',
        cancelLabel: opts.cancelLabel || '취소',
        danger: !!opts.danger,
        onClose: function (v) { resolve(!!v); }
      });
    });
  };

  FM.prompt = function (opts) {
    return new Promise(function (resolve) {
      var m = FM.modal({
        title: opts.title || '입력',
        html: '<textarea id="modal-input" rows="4">' + FM.esc(opts.value || '') + '</textarea>',
        okLabel: opts.okLabel || '확인',
        cancelLabel: '취소',
        onClose: function (v) {
          var input = document.getElementById('modal-input');
          resolve(v ? (input ? input.value : '') : null);
        }
      });
      if (m) {
        var input = document.getElementById('modal-input');
        if (input) input.focus();
      }
    });
  };

  /* ---------- 금액 입력 (천 단위 쉼표) ---------- */
  FM.formatMoneyValue = function (raw) {
    var digits = String(raw === null || raw === undefined ? '' : raw).replace(/[^0-9]/g, '');
    if (!digits) return '';
    return Number(digits).toLocaleString('ko-KR');
  };

  FM.bindMoney = function (el) {
    if (!el) return;
    el.setAttribute('inputmode', 'numeric');
    el.addEventListener('input', function () {
      var before = el.value;
      var caret = el.selectionStart;
      var digitsBefore = before.slice(0, caret).replace(/[^0-9]/g, '').length;
      var formatted = FM.formatMoneyValue(before);
      if (el.value !== formatted) {
        el.value = formatted;
        var pos = 0; var seen = 0;
        for (var i = 0; i < formatted.length; i++) {
          if (seen >= digitsBefore) break;
          if (/[0-9]/.test(formatted[i])) seen++;
          pos = i + 1;
        }
        try { el.setSelectionRange(pos, pos); } catch (e) {}
      }
    });
    el.addEventListener('blur', function () {
      var v = FM.toNum(el.value);
      if (el.value.trim() === '' || v === 0) { el.value = el.value.trim() === '' ? '' : '0'; return; }
      el.value = v.toLocaleString('ko-KR');
    });
  };

  FM.bindMoneyAll = function (root) {
    var list = (root || document).querySelectorAll('input[data-money]');
    for (var i = 0; i < list.length; i++) FM.bindMoney(list[i]);
  };

  FM.moneyVal = function (el) { return el ? FM.toNum(el.value) : 0; };

  /* ---------- 파일 내려받기 ---------- */
  FM.download = function (filename, text, mime) {
    var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 800);
  };

  FM.csvCell = function (v) {
    var s = (v === null || v === undefined) ? '' : String(v);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  };

  FM.toCSV = function (rows) {
    return '\uFEFF' + rows.map(function (r) {
      return r.map(FM.csvCell).join(',');
    }).join('\r\n');
  };

  /* ---------- 복사 ---------- */
  FM.copyText = function (text) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.top = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallback(); });
    }
    return Promise.resolve(fallback());
  };

  /* ---------- 임시저장 ---------- */
  FM.saveDraft = function (name, data) {
    try { localStorage.setItem(FM.prefix() + 'draft.' + name, JSON.stringify({ at: FM.nowStamp(), data: data })); } catch (e) {}
  };
  FM.loadDraft = function (name) {
    try {
      var raw = localStorage.getItem(FM.prefix() + 'draft.' + name);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  };
  FM.clearDraft = function (name) {
    try { localStorage.removeItem(FM.prefix() + 'draft.' + name); } catch (e) {}
  };

  FM.bindDraft = function (root, name, collect, noteEl) {
    var timer = null;
    function tick() {
      clearTimeout(timer);
      timer = setTimeout(function () {
        FM.saveDraft(name, collect());
        if (noteEl) {
          noteEl.innerHTML = '<span class="dot"></span> 임시저장됨 · ' + FM.nowStamp().slice(11);
        }
      }, 500);
    }
    root.addEventListener('input', tick);
    root.addEventListener('change', tick);
  };

  /* ---------- 기타 ---------- */
  FM.debounce = function (fn, ms) {
    var t = null;
    return function () {
      var args = arguments; var self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms || 200);
    };
  };

  FM.byId = function (id) { return document.getElementById(id); };

  FM.qs = function (sel, root) { return (root || document).querySelector(sel); };

  FM.on = function (root, selector, event, handler) {
    if (!root) return;
    root.addEventListener(event, function (e) {
      var t = e.target.closest(selector);
      if (t && root.contains(t)) handler.call(t, e, t);
    });
  };

  FM.scrollTop = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); };

  FM.sum = function (arr, fn) {
    return arr.reduce(function (a, b) { return a + (fn ? fn(b) : b); }, 0);
  };

  FM.sortByDateDesc = function (arr, key) {
    return arr.slice().sort(function (a, b) {
      var av = String(a[key] || '');
      var bv = String(b[key] || '');
      return av < bv ? 1 : av > bv ? -1 : 0;
    });
  };
})();
