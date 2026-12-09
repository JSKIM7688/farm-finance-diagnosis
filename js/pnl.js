/* 재무·회계 기초: 매출 구분(면세/과세) · 증빙 점검 · 자동 미니 손익계산서 · 실습 예시 안내 */
window.FM = window.FM || {};

(function () {
  'use strict';

  /* ---------- 선택 항목 ---------- */
  FM.TAX_TYPES = [
    { key: 'exempt', label: '원물 판매(면세)', short: '면세', help: '밭에서 난 농산물을 그대로 판 경우입니다. 부가세가 붙지 않습니다.' },
    { key: 'taxable', label: '가공품·체험(과세)', short: '과세', help: '잼·청 같은 가공품, 체험·숙박 같은 서비스는 부가세가 붙습니다.' }
  ];
  FM.RECEIPT_TYPES = [
    { key: 'yes', label: '영수증 있음(카드·계산서·현금영수증)', short: '영수증 있음' },
    { key: 'no', label: '영수증 없음(현금·계좌이체)', short: '증빙 없음' }
  ];

  FM.taxLabel = function (key) {
    var hit = FM.TAX_TYPES.filter(function (t) { return t.key === key; })[0];
    return hit ? hit.label : FM.TAX_TYPES[0].label;
  };
  FM.taxShort = function (key) {
    var hit = FM.TAX_TYPES.filter(function (t) { return t.key === key; })[0];
    return hit ? hit.short : FM.TAX_TYPES[0].short;
  };
  FM.receiptLabel = function (key) {
    var hit = FM.RECEIPT_TYPES.filter(function (t) { return t.key === key; })[0];
    return hit ? hit.label : FM.RECEIPT_TYPES[0].label;
  };

  FM.taxOptionsHTML = function (selected) {
    return FM.TAX_TYPES.map(function (t) {
      return '<option value="' + t.key + '"' + (t.key === selected ? ' selected' : '') + '>' + FM.esc(t.label) + '</option>';
    }).join('');
  };
  FM.receiptOptionsHTML = function (selected) {
    return FM.RECEIPT_TYPES.map(function (t) {
      return '<option value="' + t.key + '"' + (t.key === selected ? ' selected' : '') + '>' + FM.esc(t.label) + '</option>';
    }).join('');
  };

  /* 예전 기록(항목 없음)은 분류로 짐작합니다. */
  FM.entryTaxType = function (e) {
    if (e && (e.taxType === 'exempt' || e.taxType === 'taxable')) return e.taxType;
    var cat = e ? e.category : '';
    return (cat === '가공상품 판매' || cat === '체험 및 서비스 수입') ? 'taxable' : 'exempt';
  };
  FM.entryReceipt = function (e) {
    return (e && e.receipt === 'no') ? 'no' : 'yes';
  };
  FM.entryCategoryTaxDefault = function (category, type) {
    if (type !== 'income') return '';
    return (category === '가공상품 판매' || category === '체험 및 서비스 수입') ? 'taxable' : 'exempt';
  };

  /* ---------- 매출 구분 집계 ---------- */
  FM.taxSplit = function (entries) {
    var out = { exempt: 0, taxable: 0, total: 0, exemptCount: 0, taxableCount: 0, exemptPct: null, taxablePct: null };
    (entries || []).forEach(function (e) {
      if (e.type !== 'income') return;
      var amt = FM.toNum(e.amount);
      if (FM.entryTaxType(e) === 'taxable') { out.taxable += amt; out.taxableCount++; }
      else { out.exempt += amt; out.exemptCount++; }
      out.total += amt;
    });
    if (out.total > 0) {
      out.exemptPct = out.exempt / out.total * 100;
      out.taxablePct = out.taxable / out.total * 100;
    }
    return out;
  };

  /* ---------- 증빙 점검 ---------- */
  FM.receiptCheck = function (entries) {
    var out = { total: 0, withReceipt: 0, missing: 0, missingCount: 0, missingPct: null };
    (entries || []).forEach(function (e) {
      if (e.type !== 'expense') return;
      var amt = FM.toNum(e.amount);
      out.total += amt;
      if (FM.entryReceipt(e) === 'no') { out.missing += amt; out.missingCount++; }
      else out.withReceipt += amt;
    });
    if (out.total > 0) out.missingPct = out.missing / out.total * 100;
    return out;
  };

  /* ---------- 비용 성격 구분 ---------- */
  FM.DIRECT_EXPENSE_CATS = ['종자·종묘비', '비료·농약비', '농자재비', '인건비', '포장비', '택배비', '판매수수료'];
  FM.expenseKind = function (category) {
    return FM.DIRECT_EXPENSE_CATS.indexOf(category) !== -1 ? 'direct' : 'fixed';
  };

  /* ---------- 자동 미니 손익계산서 ---------- */
  function farmEntries() {
    return (FM.load('ledger', []) || []).filter(function (e) { return e.scope !== 'personal'; });
  }

  function latestYear(entries) {
    var year = FM.thisYear();
    if (entries.some(function (e) { return String(e.date || '').slice(0, 4) === year; })) return year;
    var ys = [];
    entries.forEach(function (e) {
      var y = String(e.date || '').slice(0, 4);
      if (/^\d{4}$/.test(y) && ys.indexOf(y) === -1) ys.push(y);
    });
    ys.sort();
    return ys.length ? ys[ys.length - 1] : year;
  }

  FM.miniPnl = function () {
    var all = farmEntries();
    var year = latestYear(all);
    var list = FM.ledgerFilter(all, { year: year });
    var totals = FM.ledgerTotals(list);
    var tax = FM.taxSplit(list);
    var receipt = FM.receiptCheck(list);

    var direct = 0, fixed = 0, directCats = [], fixedCats = [];
    FM.expenseByCategory(list).forEach(function (c) {
      if (FM.expenseKind(c.category) === 'direct') { direct += c.amount; directCats.push(c); }
      else { fixed += c.amount; fixedCats.push(c); }
    });

    var margins = (FM.load('margins', []) || []).map(function (m) { return { m: m, r: FM.marginCalc(m) }; });
    var costs = (FM.load('costs', []) || []).map(function (c) { return { c: c, r: FM.costCalc(c) }; });

    var marginRevenue = 0, marginProfit = 0, marginQty = 0;
    margins.forEach(function (x) {
      marginRevenue += x.r.revenue;
      marginProfit += x.r.totalProfit;
      marginQty += x.r.qty;
    });

    var revenue = totals.income;
    var revenueSource = 'ledger';
    if (!(revenue > 0) && marginRevenue > 0) { revenue = marginRevenue; revenueSource = 'margin'; }

    var costTotal = 0;
    costs.forEach(function (x) { costTotal += x.r.totalWithSelf; });

    var costSource = 'ledger';
    if (!(direct + fixed > 0) && costTotal > 0) {
      direct = costTotal;
      costSource = 'cost';
      directCats = [];
    }

    var profit = revenue - direct - fixed;

    return {
      year: year,
      list: list,
      totals: totals,
      tax: tax,
      receipt: receipt,
      revenue: revenue,
      revenueSource: revenueSource,
      direct: direct,
      fixed: fixed,
      directCats: directCats,
      fixedCats: fixedCats,
      costTotal: costTotal,
      costSource: costSource,
      costs: costs,
      margins: margins,
      marginRevenue: marginRevenue,
      marginProfit: marginProfit,
      marginQty: marginQty,
      profit: profit,
      profitRate: revenue > 0 ? (profit / revenue) * 100 : null,
      hasLedger: list.length > 0,
      hasAny: list.length > 0 || marginRevenue > 0 || costTotal > 0
    };
  };

  function moneyOrNone(n, hint) {
    if (!(n > 0)) {
      return '<span class="pnl-none">자료 없음</span>' + (hint ? '<span class="pnl-hint">' + hint + '</span>' : '');
    }
    return '<span class="pnl-money">' + FM.won(n) + '</span>';
  }

  FM.miniPnlHTML = function (opt) {
    opt = opt || {};
    var p = FM.miniPnl();

    function row(no, label, sub, valueHtml, cls) {
      return '<div class="pnl-row' + (cls ? ' ' + cls : '') + '">' +
        '<div class="pnl-k"><span class="pnl-no">' + no + '</span>' + label + '</div>' +
        '<div class="pnl-v">' + valueHtml + '</div>' +
        (sub ? '<div class="pnl-s">' + sub + '</div>' : '') +
      '</div>';
    }

    var revSub = '';
    if (p.revenue > 0) {
      revSub = '면세(원물) ' + FM.won(p.tax.exempt) +
        (p.tax.total > 0 ? '(' + FM.pct(p.tax.exemptPct) + ')' : '') +
        ' · 과세(가공품·체험) ' + FM.won(p.tax.taxable) +
        (p.tax.total > 0 ? '(' + FM.pct(p.tax.taxablePct) + ')' : '');
      if (p.revenueSource === 'margin') revSub += ' · 판매 수익 계산의 예상 판매량으로 계산';
      if (p.tax.taxable > 0) revSub += '<br>과세 매출이 있어 부가세 신고 때 이 금액이 필요합니다.';
    } else {
      revSub = '간편장부에 판매 수입을 적으면 여기에 자동으로 들어갑니다.';
    }

    var directSub = '종자·비료·농자재·인건비·포장·택배·판매수수료';
    if (p.costSource === 'cost') directSub = '간편장부 지출이 없어 생산원가 계산의 총생산비로 넣었습니다(작기 전체 금액).';
    else if (p.directCats.length) {
      directSub = p.directCats.slice(0, 4).map(function (c) {
        return FM.esc(c.category) + ' ' + FM.won(c.amount);
      }).join(' · ') + (p.directCats.length > 4 ? ' 등' : '');
    }

    var fixedSub = '시설·농기계·연료·임차·광고 등';
    if (p.fixedCats.length) {
      fixedSub = p.fixedCats.slice(0, 4).map(function (c) {
        return FM.esc(c.category) + ' ' + FM.won(c.amount);
      }).join(' · ') + (p.fixedCats.length > 4 ? ' 등' : '');
    }

    var profitHtml;
    if (p.revenue > 0) {
      profitHtml = '<span class="pnl-money ' + (p.profit < 0 ? 'minus' : 'plus') + '">' +
        (p.profit < 0 ? '' : '+') + FM.won(p.profit) + '</span>' +
        (p.profitRate === null ? '' : '<span class="pnl-rate">' + FM.pct(p.profitRate) + '</span>');
    } else {
      profitHtml = '<span class="pnl-none">계산 전</span><span class="pnl-hint">매출 자료가 있어야 계산됩니다.</span>';
    }

    var safeNote = [];
    if (!p.hasLedger) {
      safeNote.push('간편장부 기록이 아직 없습니다. 장부에 수입·지출을 적으면 ①~④가 자동으로 채워집니다.');
    }
    if (!(p.revenue > 0)) {
      safeNote.push('① 총매출: 간편장부의 판매 수입이나 판매 수익 계산의 예상 판매량을 넣어 주세요.');
    }
    if (!(p.direct > 0)) {
      safeNote.push('② 생산·판매 직접비: 간편장부에 비료·인건비·포장비 등을 적거나, 생산원가 계산을 저장해 주세요.');
    }
    if (!(p.fixed > 0)) {
      safeNote.push('③ 고정비·운영비: 전기·임차료·광고비 등을 장부에 적으면 여기에 들어갑니다.');
    }
    if (p.revenue > 0 && !(p.direct > 0) && !(p.fixed > 0)) {
      safeNote.push('지출 자료가 아직 없어 순이익이 실제보다 크게 계산되었습니다. 장부에 지출을 적으면 바로 줄어듭니다.');
    }

    var refs = [];
    p.costs.slice(0, 2).forEach(function (x) {
      var unit = x.c.unit === '기타' ? (x.c.unitCustom || '개') : (x.c.unit || '개');
      refs.push('생산원가: ' + FM.esc(x.c.product || '상품') + ' 1' + FM.esc(unit) + '당 ' +
        (x.r.perUnit === null ? '계산 불가' : FM.won(x.r.perUnit)) + '(자가노동 포함)');
    });
    p.margins.slice(0, 2).forEach(function (x) {
      refs.push('판매 수익: ' + FM.esc(x.m.product || '상품') + ' 1개당 이익 ' + FM.won(x.r.profit) +
        (x.r.qty > 0 ? ' · 예상 ' + FM.num(x.r.qty) + '개면 ' + FM.won(x.r.totalProfit) : ''));
    });

    return '<div class="pnl-box">' +
      '<div class="pnl-head">' +
        '<h3>🧮 진짜 남는 돈 — 자동 미니 손익계산서</h3>' +
        (p.profitRate === null ? '' : '<span class="pnl-badge ' + (p.profit < 0 ? 'minus' : '') + '">순이익률 ' + FM.pct(p.profitRate) + '</span>') +
      '</div>' +
      '<p class="pnl-cap">' + FM.esc(p.year) + '년 농장 운영 기록(개인생활 제외)으로 앱이 자동 계산했습니다. 숫자를 다시 넣지 않아도 됩니다.</p>' +
      row('①', '총매출', revSub, moneyOrNone(p.revenue, ''), 'rev') +
      row('②', '빼는 돈 · 생산·판매 직접비', directSub, p.direct > 0 ? '<span class="pnl-money minus">−' + FM.won(p.direct) + '</span>' : '<span class="pnl-none">자료 없음</span><span class="pnl-hint">비료·인건비·포장비·택배비 등을 장부에 적으면 채워집니다.</span>', '') +
      row('③', '빼는 돈 · 농장 고정비·운영비', fixedSub, p.fixed > 0 ? '<span class="pnl-money minus">−' + FM.won(p.fixed) + '</span>' : '<span class="pnl-none">자료 없음</span><span class="pnl-hint">전기·농기계·임차료·광고비 등을 적으면 채워집니다.</span>', '') +
      row('④', '진짜 남는 돈(순이익)', p.revenue > 0 ? '총매출 − ② − ③' : '매출 자료가 있어야 계산됩니다.', profitHtml, 'total') +
      (refs.length ? '<div class="pnl-ref">참고 · ' + refs.join(' / ') + '</div>' : '') +
      (safeNote.length ? '<div class="note">' + safeNote.map(function (s) { return FM.esc(s); }).join('<br>') + '</div>' : '') +
      '<div class="pnl-note">④는 장부에 적힌 수입·지출로 계산한 값입니다. 감가상각·세금처럼 장부에 없는 비용은 빠져 있어 실제 순이익과 다를 수 있고, 세무신고용 손익계산서가 아닙니다.</div>' +
    '</div>';
  };

  FM.miniPnlText = function () {
    var p = FM.miniPnl();
    var out = [];
    out.push('- 계산 기준: ' + p.year + '년 간편장부(농장 운영, 개인생활 제외)' +
      (p.revenueSource === 'margin' ? ' + 판매 수익 계산의 예상 판매량' : '') +
      (p.costSource === 'cost' ? ' + 생산원가 계산의 총생산비' : ''));
    if (!p.hasAny) {
      out.push('- 아직 계산할 자료가 없습니다(간편장부·생산원가·판매 수익 계산 모두 비어 있음).');
      return out;
    }
    out.push('- ① 총매출: ' + (p.revenue > 0 ? FM.won(p.revenue) + ' (면세 ' + FM.won(p.tax.exempt) +
      (p.tax.total > 0 ? ' ' + FM.pct(p.tax.exemptPct) : '') + ' / 과세 ' + FM.won(p.tax.taxable) +
      (p.tax.total > 0 ? ' ' + FM.pct(p.tax.taxablePct) : '') + ')' : '자료 없음'));
    out.push('- ② 생산·판매 직접비: ' + (p.direct > 0 ? FM.won(p.direct) + (p.costSource === 'cost' ? ' (생산원가 계산의 총생산비로 대체)' : '') : '자료 없음'));
    out.push('- ③ 농장 고정비·운영비: ' + (p.fixed > 0 ? FM.won(p.fixed) : '자료 없음'));
    out.push('- ④ 진짜 남는 돈(순이익): ' + (p.revenue > 0 ? FM.won(p.profit) + (p.profitRate === null ? '' : ' (순이익률 ' + FM.pct(p.profitRate) + ')') : '계산 전'));
    if (p.tax.taxable > 0) out.push('- 매출 중 과세(가공품·체험) 매출이 ' + FM.won(p.tax.taxable) + ' 있습니다. 부가세 신고 대상 여부를 확인해야 합니다.');
    if (p.receipt.total > 0) {
      out.push('- 증빙: 영수증 있는 지출 ' + FM.won(p.receipt.withReceipt) + ' · 증빙 없는 지출 ' + FM.won(p.receipt.missing) +
        (p.receipt.missingPct === null ? '' : '(' + FM.pct(p.receipt.missingPct) + ')'));
    }
    out.push('- ※ ④는 장부의 수입·지출로 계산한 참고값이며, 감가상각·세금 등이 빠져 있어 회계상 순이익과 다르고 세무신고용이 아닙니다.');
    return out;
  };

  /* ---------- 실습 예시 안내 박스 ---------- */
  function firstMargin() {
    var list = FM.load('margins', []) || [];
    return list.length ? { m: list[0], r: FM.marginCalc(list[0]) } : null;
  }
  function firstCost() {
    var list = FM.load('costs', []) || [];
    return list.length ? { c: list[0], r: FM.costCalc(list[0]) } : null;
  }

  var HINTS = {
    '': function () {
      var m = FM.monthSummary(FM.thisMonth());
      var diag = FM.latestDiagnosis();
      var lines = [];
      lines.push('이 화면은 여수에서 딸기·방울토마토를 짓는 <b>가상의 ‘햇살드림 농장’</b> 자료입니다. 내 농장 자료와 섞이지 않습니다.');
      lines.push('이번 달(12월) 수입 <b>' + FM.won(m.income) + '</b> · 지출 <b>' + FM.won(m.expense) + '</b>' +
        (diag && diag.scores && diag.scores.overall !== null ? ' · 경영진단 <b>' + diag.scores.overall + '점</b>' : '') +
        '이 들어 있습니다.');
      lines.push('10개 메뉴를 눌러 무엇을 하는 곳인지 본 뒤, 실제로 쓸 때는 위의 <b>‘실습 모드 나가기’</b>를 누르세요.');
      return lines;
    },
    diagnosis: function () {
      var d = FM.latestDiagnosis();
      var lines = [];
      lines.push('실습 농장은 24문항에 답한 결과 <b>' + (d && d.scores ? d.scores.overall + '점' : '–') + '</b>이 나온 상태입니다.');
      lines.push('맨 아래 <b>‘지난 진단 결과 → 결과 보기’</b>를 누르면 종합 진단 소견과 근거를 든 개선책 5개가 어떻게 나오는지 볼 수 있습니다.');
      lines.push('직접 눌러 답을 바꾸면 점수와 소견이 어떻게 달라지는지 비교해 보세요.');
      return lines;
    },
    ledger: function () {
      var p = FM.miniPnl();
      var lines = [];
      lines.push('실습 장부에는 11~12월 기록 <b>' + p.list.length + '건</b>이 들어 있습니다. 수입은 <b>면세(원물)/과세(가공품·체험)</b>, 지출은 <b>영수증 있음/없음</b>으로 나뉘어 있습니다.');
      lines.push('수입 매출 <b>' + FM.won(p.tax.exempt) + '(면세)</b> · <b>' + FM.won(p.tax.taxable) + '(과세)</b>, 증빙 없는 지출 <b>' + FM.won(p.receipt.missing) +
        (p.receipt.missingPct === null ? '' : '(' + FM.pct(p.receipt.missingPct) + ')') + '</b>을 확인해 보세요.');
      lines.push('아래 <b>‘진짜 남는 돈 — 자동 미니 손익계산서’</b>는 이 장부·생산원가·판매 수익 자료로 저절로 계산된 4줄 요약입니다.');
      return lines;
    },
    cost: function () {
      var x = firstCost();
      if (!x) return ['실습 생산원가 자료가 없습니다. ‘실습용 데이터 불러오기’를 먼저 눌러 주세요.'];
      var unit = x.c.unit === '기타' ? (x.c.unitCustom || '개') : (x.c.unit || '개');
      return [
        '실습 예시는 <b>' + FM.esc(x.c.product) + '</b>입니다. 한 작기 총생산비 <b>' + FM.won(x.r.totalWithSelf) +
          '</b>, 상품화율 <b>' + (x.r.commercialRate === null ? '–' : FM.pct(x.r.commercialRate)) + '</b>, 1' + FM.esc(unit) + '당 원가 <b>' +
          (x.r.perUnit === null ? '–' : FM.won(x.r.perUnit)) + '</b>이 들어 있습니다.',
        '<b>상품화율</b>은 “수확한 100kg 중 실제로 팔 수 있는 비율”입니다. 실습은 총수확 ' + FM.num(x.r.totalYield) + FM.esc(unit) + ' 중 ' +
          FM.num(x.r.sellable) + FM.esc(unit) + '을 팔 수 있다고 보았습니다(90%).',
        '<b>자가노동비</b>는 “내가 일한 시간 × 시급”입니다. 실습은 ' + FM.num(FM.toNum(x.c.selfHours)) + '시간 × ' +
          FM.won(FM.toNum(x.c.selfWage)) + ' = <b>' + FM.won(x.r.selfLabor) + '</b>으로 넣었습니다. 빼면 1' + FM.esc(unit) + '당 원가가 ' +
          (x.r.perUnitNoSelf === null ? '–' : FM.won(x.r.perUnitNoSelf)) + '까지 내려갑니다.'
      ];
    },
    margin: function () {
      var x = firstMargin();
      if (!x) return ['실습 판매 수익 자료가 없습니다. ‘실습용 데이터 불러오기’를 먼저 눌러 주세요.'];
      return [
        '실습 예시는 <b>' + FM.esc(x.m.product) + '</b>를 스마트스토어에서 ' + FM.won(x.r.price) + '에 파는 경우입니다.',
        '1개당 이익 <b>' + FM.won(x.r.profit) + '</b>' + (x.r.marginRate === null ? '' : '(' + FM.pct(x.r.marginRate) + ')') +
          '이 남습니다. 배송 ' + FM.won(FM.toNum(x.m.shipping)) + '·수수료 ' + FM.won(x.r.feeAmount) + '·포장 ' + FM.won(FM.toNum(x.m.packaging)) + '이 얼마나 깎는지 보세요.',
        '‘＋ 새 판매 수익 계산’에서 숫자를 바꾸면 오른쪽 계산 결과가 바로 바뀝니다.'
      ];
    },
    channels: function () {
      var d = FM.load('channels', null);
      if (!d || !d.rows) return ['실습 판매채널 자료가 없습니다. ‘실습용 데이터 불러오기’를 먼저 눌러 주세요.'];
      var rows = d.rows.filter(function (r) { return FM.toNum(r.price) > 0; }).map(function (r) { return { row: r, c: FM.channelCalc(r) }; });
      if (!rows.length) return ['실습 판매채널 자료가 없습니다. ‘실습용 데이터 불러오기’를 먼저 눌러 주세요.'];
      var sorted = rows.slice().sort(function (a, b) { return b.c.profit - a.c.profit; });
      return [
        '실습 예시는 같은 <b>' + FM.esc(d.product) + '</b>를 ' + rows.length + '개 채널에서 파는 경우입니다.',
        '1개당 이익이 <b>' + FM.esc(sorted[0].row.name) + ' ' + FM.won(sorted[0].c.profit) + '</b>부터 <b>' +
          FM.esc(sorted[sorted.length - 1].row.name) + ' ' + FM.won(sorted[sorted.length - 1].c.profit) + '</b>까지 차이가 납니다.',
        '수수료가 낮아도 시간이 많이 드는 채널은 손해일 수 있습니다. 아래 표의 <b>노동시간</b>까지 함께 보세요.'
      ];
    },
    sim: function () {
      var s = FM.load('sim', null);
      if (!s) return ['실습 시뮬레이션 자료가 없습니다. ‘실습용 데이터 불러오기’를 먼저 눌러 주세요.'];
      return [
        '실습 예시는 <b>판매가 1,000원 인상 + 광고비 400원 절감, 판매량 10개 감소</b>를 가정한 경우입니다.',
        '‘현재 조건’과 ‘변경 후 조건’을 나란히 놓고 이익이 늘었는지 줄었는지 확인해 보세요.',
        '가격을 올리면 판매량이 줄 수 있으니 두 숫자를 함께 바꿔 보는 연습을 하시면 좋습니다.'
      ];
    },
    ai: function () {
      var text = (typeof FM.buildAIText === 'function') ? FM.buildAIText() : '';
      return [
        '아래 미리 보기에는 실습 농장의 진단·장부·원가·수익·채널 숫자가 모두 들어 있습니다(현재 ' + text.length.toLocaleString('ko-KR') + '자).',
        '<b>‘AI 경영분석 자료 복사’</b>를 눌러 ChatGPT·제미나이·클로드·피클 대화창에 붙여 넣어 보세요.',
        '맨 앞의 <b>개선 필요 핵심 포인트</b>와 <b>미니 손익계산서</b>를 AI가 어떻게 활용하는지 비교해 보면 교육에 쓰기 좋습니다.'
      ];
    },
    report: function () {
      var p = FM.miniPnl();
      return [
        '실습 자료로 만든 종합보고서입니다. 2장에 진단 소견·개선책, 3장에 수입·지출과 매출 구분, <b>3-1장에 자동 미니 손익계산서</b>(순이익 ' +
          FM.won(p.profit) + ')가 들어 있습니다.',
        '맨 아래 <b>‘인쇄 / PDF로 저장’</b>을 누르면 인쇄 화면이 열립니다. 프린터 대신 ‘PDF로 저장’을 골라 보세요.',
        '교육생에게는 이 보고서 한 장으로 “진단 → 숫자 → 개선책”을 설명하면 됩니다.'
      ];
    }
  };

  FM.demoHintHTML = function (route) {
    if (FM.mode() !== 'demo') return '';
    var fn = HINTS[route === undefined || route === null ? '' : route];
    if (!fn) return '';
    var lines;
    try { lines = fn(); } catch (e) { lines = []; }
    if (!lines || !lines.length) return '';
    return '<aside class="demo-hint no-print" role="note">' +
      '<div class="dh-title">💡 실습 예시 보는 법 <span>— 가상의 ‘햇살드림 농장’ 자료</span></div>' +
      '<ul>' + lines.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>' +
      '<div class="dh-tip">내 농장 자료로 시작할 때는 맨 위 <b>‘실습 모드 나가기’</b>를 누르세요.</div>' +
    '</aside>';
  };
})();
