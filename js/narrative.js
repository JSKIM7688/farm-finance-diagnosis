/* 서술형 경영진단 소견 · 근거 기반 개선책 · AI 병목 요약 */
window.FM = window.FM || {};

(function () {
  'use strict';

  /* ---------- 문항·영역 도우미 ---------- */
  function areaAt(idx) { return FM.DIAG_AREAS[Math.floor(idx / 3)]; }

  function qText(idx) {
    var area = areaAt(idx);
    return area && area.questions[idx % 3] ? area.questions[idx % 3].q : ('문항 ' + (idx + 1));
  }

  function qAction(idx) {
    var area = areaAt(idx);
    return area && area.questions[idx % 3] ? area.questions[idx % 3].action : '';
  }

  function areaDef(key) {
    var hit = null;
    FM.DIAG_AREAS.forEach(function (d) { if (d.key === key) hit = d; });
    return hit;
  }

  function fieldLabel(key) {
    var label = key;
    FM.COST_FIELDS.forEach(function (f) { if (f.key === key) label = f.label; });
    return label;
  }

  function p(html) { return '<p class="narr-p">' + html + '</p>'; }

  function won(n) { return FM.won(n); }
  function pct(n) { return FM.pct(n); }

  var WHY = {
    plan: '목표와 계획이 없으면 열심히 일해도 남는 것이 줄어드는 이유를 찾기 어렵습니다. 목표가 있어야 지출과 판매를 견주어 고칠 수 있습니다.',
    production: '생산량과 상품화율을 모르면 원가가 실제보다 낮게 보이고, 팔 수 없는 손실을 그냥 지나치게 됩니다.',
    finance: '기록이 없으면 남는 돈이 얼마인지, 어디서 새는지 알 수 없습니다. 원가와 현금 흐름은 가격과 지출을 정하는 기준입니다.',
    product: '원가보다 싸게 팔거나 다른 농가와 구별되지 않으면 가격 경쟁에서 밀립니다. 원가를 알아야 최소 판매가를 정할 수 있습니다.',
    sales: '채널마다 남는 이익과 드는 시간이 다릅니다. 수수료가 낮아도 시간이 많이 드는 채널은 실제로 남는 것이 적습니다.',
    customer: '새 고객을 구하는 것보다 단골을 유지하는 것이 쉽고 비용도 적게 듭니다. 재구매가 안정적인 매출을 만듭니다.',
    marketing: '상품이 좋아도 고객이 찾지 못하면 팔리지 않습니다. 사진과 검색 노출이 온라인 판매의 첫 관문입니다.',
    digital: '기록·홍보·정산을 손으로 하면 시간이 새고 실수가 늘어납니다. 스마트폰과 AI 도구는 그 시간을 줄여 줍니다.'
  };

  var DIY_TITLE = {
    plan: '숫자로 된 목표와 월말 점검 만들기',
    production: '생산량·상품화율 기록을 습관으로 만들기',
    finance: '수입·지출과 원가 기록을 매일 남기기',
    product: '원가에 기반한 가격과 상품 등급 정리하기',
    sales: '판매채널별 수익성을 비교해 판로 정리하기',
    customer: '단골고객 명단과 재구매 안내 만들기',
    marketing: '상품 사진과 온라인 검색 노출 관리 시작하기',
    digital: '스마트폰·AI 도구를 장부와 홍보에 붙이기'
  };

  var EXTRA_HOW = {
    plan: '이번 주 안에 올해 매출 목표와 소득 목표를 숫자로 적어 눈에 보이는 곳에 붙이세요.',
    production: '이번 작기 수확량과 판매 가능 수량을 한 장에 적어 상품화율을 직접 계산해 보세요.',
    finance: '오늘부터 수입·지출이 생길 때마다 그날 바로 장부에 기록하세요.',
    product: '주력 상품의 생산원가에 판매비와 남길 이익을 더해 최소 판매가격을 정해 보세요.',
    sales: '지금 쓰는 판매처를 모두 적고, 그중 한 곳은 다른 채널로 바꿔 시험해 보세요.',
    customer: '단골고객 20명의 이름·연락처·자주 사는 상품을 적은 명단을 만드세요.',
    marketing: '이번 주에 상품 사진 5장을 찍어 네이버 플레이스와 블로그에 올려 보세요.',
    digital: '이 앱의 AI 경영분석 자료를 복사해 AI에 붙여 넣고, 나온 제안 중 하나를 이번 주에 실행해 보세요.'
  };

  var CAT_ADVICE = {
    '인건비': '수확·선별·포장 작업 시간을 나눠 기록해 가장 오래 걸리는 작업을 찾고, 작업이 몰리는 시기에만 도우미를 투입하세요. 반복 작업은 간단한 도구나 작업대 배치로 줄일 수 있습니다.',
    '비료·농약비': '작기별 사용량을 기록해 지나친 시비를 줄이고, 토양검사 결과에 맞춰 비료를 고르세요. 농약은 방제 시기를 맞춰 횟수를 줄이면 비용과 품질에 모두 도움이 됩니다.',
    '포장비': '규격별 박스를 통일하고 소량 구매를 대량 구매로 바꾸면 단가가 내려갑니다. 포장재 재고를 한 달에 한 번 확인해 남는 재고를 줄이세요.',
    '택배비': '묶음 배송·정기 배송으로 건당 택배비를 낮추고, 계약 택배 단가를 다른 곳과 비교하세요. 판매가에 배송비를 반영해 실제로 남는 이익을 확인해야 합니다.',
    '판매수수료': '수수료율이 다른 채널의 실제 이익을 나란히 비교해, 수수료가 높아도 많이 파는 채널과 수수료가 낮아도 시간이 많이 드는 채널을 구분하세요.',
    '전기·수도·연료비': '난방·냉방 가동 시간과 온도를 작기별로 기록해 불필요한 가동을 줄이세요. 지난해 같은 달 사용량과 비교하면 새는 곳을 찾기 쉽습니다.',
    '광고비': '광고비를 쓴 뒤 주문이 몇 건 늘었는지 기록해 효과가 없는 광고를 줄이고, 효과가 있는 채널에 집중하세요.',
    '농기계 및 시설비': '감가상각과 수리비를 작기별로 나눠 보고, 자주 고장 나는 설비는 교체 시기를 미리 정해 두세요.',
    '임차료': '임차 면적 대비 생산량을 확인해, 생산성이 낮은 땅이나 시설은 임차를 줄이는 것도 방법입니다.'
  };

  /* ---------- 자료 모으기 ---------- */
  function loadContext() {
    var info = FM.load('info', FM.blankInfo()) || FM.blankInfo();
    var entries = FM.load('ledger', []) || [];
    var diag = FM.latestDiagnosis();
    var costs = FM.load('costs', []) || [];
    var margins = FM.load('margins', []) || [];
    var chRaw = FM.load('channels', null);

    var farmEntries = entries.filter(function (e) { return e.scope === 'farm'; });
    var year = FM.thisYear();
    var hasThisYear = farmEntries.some(function (e) { return String(e.date || '').slice(0, 4) === year; });
    if (!hasThisYear) {
      var years = [];
      farmEntries.forEach(function (e) {
        var y = String(e.date || '').slice(0, 4);
        if (/^\d{4}$/.test(y) && years.indexOf(y) === -1) years.push(y);
      });
      years.sort();
      if (years.length) year = years[years.length - 1];
    }

    var yearEntries = FM.ledgerFilter(entries, { year: year, scope: 'farm' });
    var totals = FM.ledgerTotals(yearEntries);
    var cats = FM.expenseByCategory(yearEntries);
    var catTotal = FM.sum(cats, function (c) { return c.amount; });

    var costRows = costs.map(function (c) {
      return { c: c, r: FM.costCalc(c) };
    });

    var marginRows = margins.map(function (m) {
      return { m: m, r: FM.marginCalc(m) };
    });

    var channelRows = [];
    if (chRaw && chRaw.rows) {
      chRaw.rows.forEach(function (row) {
        if (FM.toNum(row.price) > 0) channelRows.push({ row: row, c: FM.channelCalc(row) });
      });
    }

    var missing = [];
    if (!diag) missing.push({ label: '경영진단', menu: '농장 경영진단' });
    if (!farmEntries.length) missing.push({ label: '간편장부', menu: '간편장부 · 재무회계' });
    if (!costs.length) missing.push({ label: '생산원가', menu: '생산원가 계산' });
    if (!margins.length) missing.push({ label: '판매 수익성', menu: '판매 수익 계산' });
    if (!channelRows.length) missing.push({ label: '판매채널 비교', menu: '판매채널 비교' });

    return {
      info: info,
      diag: diag,
      ledger: {
        has: farmEntries.length > 0,
        year: year,
        totals: totals,
        cats: cats,
        catTotal: catTotal
      },
      costs: costRows,
      margins: marginRows,
      channels: { product: chRaw ? (chRaw.product || '') : '', rows: channelRows },
      missing: missing
    };
  }

  /* ---------- 진단 사실 정리 ---------- */
  function diagFacts(diag) {
    var s = diag.scores;
    var areas = s.areas || [];
    var scoredAreas = areas.filter(function (a) { return a.score !== null; });
    var byHigh = scoredAreas.slice().sort(function (a, b) { return b.score - a.score; });
    var byLow = scoredAreas.slice().sort(function (a, b) { return a.score - b.score; });
    var lowQs = [], highQs = [], unknownQs = [];

    areas.forEach(function (a) {
      (a.questions || []).forEach(function (q) {
        if (q.scored) {
          var v = Number(q.value);
          var item = { value: v, idx: q.idx, area: a.name, key: a.key, text: qText(q.idx) };
          if (v <= 2) lowQs.push(item);
          if (v >= 4) highQs.push(item);
        } else if (q.value === 'unknown') {
          unknownQs.push({ idx: q.idx, area: a.name, text: qText(q.idx) });
        }
      });
    });
    lowQs.sort(function (a, b) { return a.value - b.value; });
    highQs.sort(function (a, b) { return b.value - a.value; });

    return {
      s: s, areas: areas, scoredAreas: scoredAreas,
      byHigh: byHigh, byLow: byLow,
      lowQs: lowQs, highQs: highQs, unknownQs: unknownQs
    };
  }

  function gradeSentence(overall) {
    if (overall === null) return '';
    if (overall >= 80) return '‘매우 잘 관리하고 있습니다’ 단계입니다';
    if (overall >= 65) return '‘기본은 갖추고 있고, 몇 가지만 보완하면 좋습니다’ 단계입니다';
    if (overall >= 50) return '‘절반은 하고 있습니다. 우선순위 3가지를 정해 시작해 보세요’ 단계입니다';
    return '‘기록과 점검이 필요합니다. 작은 것부터 시작해 보세요’ 단계입니다';
  }

  function areaList(areas) {
    return areas.map(function (a) {
      return FM.esc(a.name) + '(' + a.score + '점)';
    }).join(', ');
  }

  function diagParagraphs(diag) {
    var f = diagFacts(diag);
    var out = [];
    var overall = f.s.overall;

    if (overall === null) {
      out.push(p('저장된 진단에서 점수를 낼 수 있는 응답이 ' + (f.s.scoredCount || 0) + '개뿐이라 전체 점수를 계산하지 못했습니다. 24문항을 채우면 이 소견이 더 정확해집니다.'));
    } else {
      out.push(p('우리 농장의 경영진단 전체 점수는 100점 만점에 <b>' + overall + '점</b>입니다. ' + FM.esc(gradeSentence(overall)) + '.'));
    }

    if (f.byHigh.length) {
      var tops = f.byHigh.filter(function (a) { return a.score >= 60; }).slice(0, 3);
      if (tops.length) {
        var s1 = '가장 잘하고 있는 영역은 ' + areaList(tops) + '입니다.';
        if (f.highQs.length) {
          s1 += ' 특히 ' + f.highQs.slice(0, 2).map(function (q) {
            return '‘' + FM.esc(q.text) + '’에 ' + q.value + '점';
          }).join(', ') + '을 주셨습니다.';
        }
        out.push(p(s1));
      } else if (f.byHigh[0].score >= 50) {
        out.push(p('8개 영역 가운데 가장 높은 곳은 ' + FM.esc(f.byHigh[0].name) + '(' + f.byHigh[0].score + '점)이지만, 아직 60점을 넘는 영역은 없습니다.'));
      } else {
        out.push(p('아직 60점을 넘는 영역이 없습니다. 모든 영역을 한 단계씩 끌어올리는 것이 먼저입니다.'));
      }
    }

    var weak = f.byLow.filter(function (a) { return a.score < 60; });
    var s2 = '';
    if (weak.length) {
      s2 += '보완이 필요한 영역은 ' + areaList(weak.slice(0, 3)) + '입니다.';
    } else if (f.scoredAreas.length) {
      s2 += '모든 영역이 60점 이상으로, 기본은 갖추어져 있습니다.';
    }
    if (f.lowQs.length) {
      s2 += ' 24문항 중 <b>' + f.lowQs.length + '개 문항</b>이 1~2점이고, 가장 낮은 문항은 ' +
        f.lowQs.slice(0, 2).map(function (q) {
          return '‘' + FM.esc(q.text) + '’(' + q.value + '점)';
        }).join(', ') + '입니다.';
    } else if (f.scoredAreas.length) {
      s2 += ' 1~2점으로 답한 문항은 없습니다.';
    }
    if (s2) out.push(p(s2));

    var skip = [];
    if (f.unknownQs.length) {
      skip.push('‘잘 모르겠다’로 답한 ' + f.unknownQs.length + '개 문항(' +
        f.unknownQs.slice(0, 2).map(function (q) { return '‘' + FM.esc(q.text) + '’'; }).join(', ') +
        (f.unknownQs.length > 2 ? ' 등' : '') + ')은 기록이 없다는 뜻으로 보고 점수에서 빼고 판단하지 않았습니다.');
    }
    if (f.s.unanswered > 0) {
      skip.push('미응답 ' + f.s.unanswered + '개 문항도 점수에서 빠졌습니다.');
    }
    if (skip.length) out.push(p(skip.join(' ')));

    return out;
  }

  /* ---------- 숫자로 본 경영 상태 ---------- */
  function ledgerParagraph(ctx) {
    var L = ctx.ledger;
    if (!L.has) return '';
    var parts = [];
    parts.push('간편장부(' + L.year + '년, 농장 운영 기준)를 보면 수입 <b>' + won(L.totals.income) + '</b>, 지출 <b>' + won(L.totals.expense) + '</b>, 차액 <b>' + won(L.totals.diff) + '</b>입니다.');
    if (L.totals.diff < 0) {
      parts.push('지출이 수입보다 ' + won(-L.totals.diff) + ' 많습니다. 이 상태가 이어지면 농자재와 인건비를 낼 현금이 부족해질 수 있습니다.');
    } else if (L.totals.income > 0) {
      parts.push('수입 대비 차액 비율은 ' + pct(L.totals.diff / L.totals.income * 100) + '입니다.');
    }
    if (L.cats.length && L.catTotal > 0) {
      var top = L.cats.slice(0, 3).map(function (c) {
        return FM.esc(c.category) + ' ' + won(c.amount) + '(' + pct(c.amount / L.catTotal * 100) + ')';
      });
      parts.push('지출에서 가장 큰 항목은 ' + top.join(', ') + '입니다.');
    }
    var cash = [];
    if (L.totals.receivable > 0) {
      cash.push('아직 받지 못한 미수금 ' + won(L.totals.receivable) + (L.totals.income > 0 ? '(' + pct(L.totals.receivable / L.totals.income * 100) + ')' : ''));
    }
    if (L.totals.payable > 0) {
      cash.push('나중에 갚을 미지급금 ' + won(L.totals.payable) + (L.totals.expense > 0 ? '(' + pct(L.totals.payable / L.totals.expense * 100) + ')' : ''));
    }
    if (cash.length) parts.push('현금 흐름에서는 ' + cash.join(', ') + '이 있습니다.');
    return p(parts.join(' '));
  }

  function costParagraphs(ctx) {
    if (!ctx.costs.length) return [];
    var out = [];
    ctx.costs.slice(0, 3).forEach(function (x) {
      var r = x.r;
      var name = x.c.product || '상품';
      var unit = x.c.unit === '기타' ? (x.c.unitCustom || '개') : (x.c.unit || '개');
      var season = x.c.season ? ' (' + FM.esc(x.c.season) + ')' : '';
      var s = '‘' + FM.esc(name) + '’' + season + ' 한 작기 총생산비는 ' + won(r.totalWithSelf) +
        ', 상품화율 ' + (r.commercialRate === null ? '미입력' : pct(r.commercialRate)) +
        ', 1' + FM.esc(unit) + '당 원가 ' + (r.perUnit === null ? '계산 불가' : won(r.perUnit)) + '입니다.';
      if (r.unknownCount) {
        var labels = (r.unknown || []).map(fieldLabel);
        if (r.selfUnknown) labels.push('자가노동비');
        s += ' ' + labels.join('·') + ' ' + r.unknownCount + '개 항목이 미확인이라 총생산비가 실제보다 낮게 잡혀 있을 수 있습니다.';
      }
      if (r.totalWithSelf > 0 && r.selfLabor > 0 && r.perUnitNoSelf !== null) {
        s += ' 자가노동비 ' + won(r.selfLabor) + '이 총생산비의 ' + pct(r.selfLabor / r.totalWithSelf * 100) +
          '여서, 자가노동비를 빼고 본 1' + FM.esc(unit) + '당 ' + won(r.perUnitNoSelf) +
          '만 기준으로 삼으면 실제 원가를 ' + won(r.perUnit - r.perUnitNoSelf) + ' 낮게 보게 됩니다.';
      }
      if (r.commercialRate !== null && r.commercialRate < 95 && r.totalYield > 0) {
        s += ' 수확한 ' + FM.num(r.totalYield) + FM.esc(unit) + ' 가운데 ' +
          FM.num(r.totalYield - r.sellable) + FM.esc(unit) + '(' + pct(100 - r.commercialRate) + ')은 팔지 못한 것으로 계산됩니다.';
      }
      out.push(p(s));
    });
    return out;
  }

  function marginParagraphs(ctx) {
    if (!ctx.margins.length) return [];
    var rows = ctx.margins.slice(0, 3);
    var items = rows.map(function (x) {
      var r = x.r;
      var name = x.m.product || '상품';
      var s = FM.esc(name) + '는 판매가 ' + won(r.price) + ', 1개당 이익 ' + won(r.profit);
      if (r.marginRate !== null) s += '(' + pct(r.marginRate) + ')';
      if (r.price > 0) {
        s += ', 판매비 ' + won(r.salesCost) + '이 판매가의 ' + pct(r.salesCost / r.price * 100);
      }
      return s;
    });
    var out = [p('판매 수익성을 보면 ' + items.join(' / ') + '입니다.')];

    var worst = null;
    ctx.margins.forEach(function (x) {
      if (x.r.price <= 0) return;
      if (!worst || x.r.profit < worst.r.profit) worst = x;
    });
    if (worst && worst.r.marginRate !== null && worst.r.marginRate < 25) {
      out.push(p('가장 주의할 상품은 ‘' + FM.esc(worst.m.product || '상품') + '’입니다. 1개당 이익이 ' + won(worst.r.profit) +
        '으로, 판매비(배송·수수료·포장 등)가 판매가의 ' + pct(worst.r.salesCost / worst.r.price * 100) +
        '를 차지합니다. 값이 조금만 내려가거나 반품이 생겨도 이익이 사라질 수 있는 구조입니다.'));
    }
    return out;
  }

  function channelParagraph(ctx) {
    var rows = ctx.channels.rows;
    if (!rows.length) return '';
    var byProfit = rows.slice().sort(function (a, b) { return b.c.profit - a.c.profit; });
    var best = byProfit[0];
    var worst = byProfit[byProfit.length - 1];
    var gap = best.c.profit - worst.c.profit;
    var name = ctx.channels.product || '대표 상품';

    if (rows.length === 1 || gap <= 0) {
      return p('판매채널은 지금 ' + rows.length + '곳을 비교하고 있습니다. 채널을 두 곳 이상 넣으면 어디서 더 남는지 보여 드립니다.');
    }

    var s = '판매채널별로는 같은 ‘' + FM.esc(name) + '’를 팔아도 1개당 이익이 ' +
      FM.esc(best.row.name) + ' ' + won(best.c.profit) + '부터 ' +
      FM.esc(worst.row.name) + ' ' + won(worst.c.profit) + '까지 ' + won(gap) + ' 차이가 납니다.';

    var withHours = rows.filter(function (x) { return x.c.hours > 0 && x.c.totalProfit !== 0; });
    if (withHours.length >= 2) {
      var byHour = withHours.slice().sort(function (a, b) {
        return (b.c.totalProfit / b.c.hours) - (a.c.totalProfit / a.c.hours);
      });
      var hBest = byHour[0], hWorst = byHour[byHour.length - 1];
      var hb = hBest.c.totalProfit / hBest.c.hours;
      var hw = hWorst.c.totalProfit / hWorst.c.hours;
      if (hb > hw) {
        var times = hw > 0 ? (hb / hw) : null;
        s += ' 노동시간까지 따진 시간당 이익은 ' + FM.esc(hBest.row.name) + ' ' + won(hb) + '인 반면 ' +
          FM.esc(hWorst.row.name) + ' ' + won(hw) + (times && times >= 1.5 ? '으로 ' + times.toFixed(1) + '배 차이' : '') + '입니다.';
      }
    }
    return p(s);
  }

  function missingNote(ctx, exclude) {
    var list = ctx.missing.filter(function (m) {
      return !(exclude && exclude.indexOf(m.label) !== -1);
    });
    if (!list.length) return '';
    var items = list.map(function (m) {
      return FM.esc(m.label) + ' (‘' + FM.esc(m.menu) + '’ 메뉴에서 입력 가능)';
    });
    return '<div class="note narr-missing"><b>아직 입력된 자료가 없어 판단하지 않은 부분:</b> ' +
      items.join(', ') + '. 해당 자료를 입력하면 이 소견과 개선책에 바로 반영됩니다.</div>';
  }

  /* ---------- 공개: 종합 소견 ---------- */
  FM.narrativeSummaryHTML = function (diag) {
    var ctx = loadContext();
    var out = [];
    if (diag && diag.scores) {
      out = out.concat(diagParagraphs(diag));
    } else {
      out.push(p('아직 저장된 경영진단 결과가 없어 진단 점수에 대한 소견은 만들지 못했습니다. ‘농장 경영진단’에서 24문항 진단을 하면 이곳에 소견이 나옵니다.'));
    }
    var lp = ledgerParagraph(ctx);
    if (lp) out.push(lp);
    out = out.concat(costParagraphs(ctx));
    out = out.concat(marginParagraphs(ctx));
    var cp = channelParagraph(ctx);
    if (cp) out.push(cp);
    var exclude = (diag && diag.scores) ? null : ['경영진단'];
    return out.join('') + missingNote(ctx, exclude) +
      '<p class="small muted narr-basis">※ 위 소견은 입력하신 진단 응답과 장부·원가·마진·채널 숫자를 앱이 계산해 쉬운 말로 풀어 쓴 참고 의견입니다. 전문가의 공식 경영평가를 대신하지 않습니다.</p>';
  };

  /* ---------- 개선책 후보 만들기 ---------- */
  function diagActions(diag) {
    var out = [];
    if (!diag) return out;
    var f = diagFacts(diag);
    f.scoredAreas.forEach(function (a) {
      var scoredQs = (a.questions || []).filter(function (q) { return q.scored; });
      if (!scoredQs.length) return;
      var minQ = scoredQs.slice().sort(function (x, y) { return Number(x.value) - Number(y.value); })[0];
      var minVal = Number(minQ.value);
      if (!(a.score < 60 || minVal <= 2)) return;

      var def = areaDef(a.key);
      var how = [];
      var act = qAction(minQ.idx);
      if (act) how.push(FM.esc(act) + '.');
      if (def && def.tips) {
        def.tips.forEach(function (t) {
          if (how.length >= 3) return;
          if (/(하세요|보세요|하십시오)/.test(t)) how.push(FM.esc(t));
        });
      }
      if (how.length < 2 && EXTRA_HOW[a.key]) how.push(FM.esc(EXTRA_HOW[a.key]));

      var problem = '‘' + FM.esc(a.name) + '’ 영역이 100점 만점에 <b>' + a.score + '점</b>으로 ' +
        (a.score < 60 ? '기준선(60점)에 미치지 못합니다' : '조금 더 보완할 여지가 있습니다') +
        '. 이 영역에서 가장 낮은 문항은 ‘' + FM.esc(qText(minQ.idx)) + '’로 <b>' + minVal + '점</b>입니다.';

      out.push({
        source: '진단',
        severity: (60 - a.score) * 0.9 + (minVal <= 2 ? 10 : 0) + (minVal === 1 ? 8 : 0),
        title: DIY_TITLE[a.key] || (a.name + ' 보완하기'),
        problem: problem,
        why: FM.esc(WHY[a.key] || '이 영역이 약하면 다른 영역의 노력도 성과로 이어지기 어렵습니다.'),
        how: how.slice(0, 3),
        evidence: '경영진단 ' + FM.esc(String(diag.date).slice(0, 10)) + ' · ' + FM.esc(a.name) + ' ' + a.score + '점, 해당 문항 ' + minVal + '점'
      });
    });
    return out;
  }

  function ledgerActions(ctx) {
    var out = [];
    var L = ctx.ledger;
    if (!L.has) return out;
    var t = L.totals;
    var income = t.income, expense = t.expense;

    if (income > 0 && t.diff < 0) {
      out.push({
        source: '장부',
        severity: 58,
        title: '지출이 수입보다 큰 구조부터 바로잡기',
        problem: L.year + '년 장부에서 수입 ' + won(income) + '보다 지출 ' + won(expense) + '이 ' + won(-t.diff) + ' 많습니다.',
        why: '이 상태가 몇 달 이어지면 빚이나 미지급금으로 버티게 되고, 다음 작기의 종자·비료를 살 현금이 부족해집니다.',
        how: [
          '이번 달 지출 내역에서 줄일 수 있는 항목 2개를 골라 다음 달 예산을 정하세요.',
          '수입이 큰 달과 지출이 큰 달을 장부의 월별 그래프로 확인해, 지출을 수입이 있는 달로 옮길 수 있는지 보세요.',
          '판매가가 원가보다 낮은 상품이 있는지 판매 수익 계산에서 확인하세요.'
        ],
        evidence: '간편장부 ' + L.year + '년 누계 · 수입 ' + won(income) + ', 지출 ' + won(expense)
      });
    }

    if (t.receivable > 0 && income > 0) {
      var rRatio = t.receivable / income * 100;
      if (rRatio >= 10 || t.receivable >= 300000) {
        out.push({
          source: '장부',
          severity: 10 + rRatio * 1.5,
          title: '미수금 회수 일정 만들기',
          problem: '수입 ' + won(income) + ' 가운데 <b>' + won(t.receivable) + '</b>(' + pct(rRatio) + ')이 아직 들어오지 않은 미수금입니다.',
          why: '장부에 이익이 잡혀 있어도 돈이 들어오지 않으면 인건비·농자재를 낼 현금이 부족해집니다. 미수금이 커지면 거래처가 늦게 갚을수록 농장이 손해를 보게 됩니다.',
          how: [
            '입금 예정일이 지난 거래처부터 목록을 만들어 전화나 문자로 입금 일정을 확인하세요.',
            '앞으로 외상으로 팔 때는 입금 예정일을 장부 메모에 적고, 입금이 확인되면 ‘입금 완료’로 바꿔 두세요.',
            '자주 늦는 거래처는 선금이나 계약금을 받는 조건으로 바꾸는 것도 방법입니다.'
          ],
          evidence: '간편장부 ' + L.year + '년 · 미수금 ' + won(t.receivable) + ' (수입의 ' + pct(rRatio) + ')'
        });
      }
    }

    if (t.payable > 0 && expense > 0) {
      var pRatio = t.payable / expense * 100;
      if (pRatio >= 15 || t.payable >= 300000) {
        out.push({
          source: '장부',
          severity: 8 + pRatio * 1.2,
          title: '미지급금 결제일 미리 확보하기',
          problem: '지출 ' + won(expense) + ' 가운데 <b>' + won(t.payable) + '</b>(' + pct(pRatio) + ')은 아직 갚지 않은 미지급금입니다.',
          why: '결제일이 겹치면 다른 지출을 미루게 되고, 외상값이 쌓이면 다음 거래에서 불리해질 수 있습니다.',
          how: [
            '미지급금의 결제일을 달력에 표시하고, 그날 들어올 수입과 견줘 보세요.',
            '결제일이 몰려 있으면 거래처와 결제일을 나눠 조정하세요.',
            '외상 구매는 다음 달 결제로 넘어가는 만큼, 이번 달 쓸 수 있는 현금으로 착각하지 마세요.'
          ],
          evidence: '간편장부 ' + L.year + '년 · 미지급금 ' + won(t.payable) + ' (지출의 ' + pct(pRatio) + ')'
        });
      }
    }

    if (L.cats.length && L.catTotal > 0) {
      var top = L.cats[0];
      var share = top.amount / L.catTotal * 100;
      if (share >= 30) {
        out.push({
          source: '장부',
          severity: 12 + (share - 30) * 1.2,
          title: '‘' + FM.esc(top.category) + '’ 지출 비중 줄이기',
          problem: '올해 지출 ' + won(L.catTotal) + ' 가운데 ‘' + FM.esc(top.category) + '’가 <b>' + won(top.amount) + '(' + pct(share) + ')</b>로 가장 큰 비중을 차지합니다.',
          why: '한 항목이 지출의 절반 가까이 되면 그 항목의 값이 조금만 올라도 전체 이익이 크게 줄어듭니다.',
          how: [
            FM.esc(CAT_ADVICE[top.category] || '이 항목의 월별 지출을 장부에서 확인해 갑자기 늘어난 달과 이유를 찾으세요.'),
            '다음 달 같은 항목의 지출 목표 금액을 정하고, 장부에서 목표와 실제를 비교하세요.'
          ],
          evidence: '간편장부 ' + L.year + '년 · ' + top.category + ' ' + won(top.amount) + ' (지출의 ' + pct(share) + ')'
        });
      }
    }
    return out;
  }

  function costActions(ctx) {
    if (!ctx.costs.length) return [];
    var unknownNames = [];
    var unknownCount = 0;
    var maxSelf = null;
    var worstRate = null;
    var names = [];

    ctx.costs.forEach(function (x) {
      var r = x.r;
      var name = x.c.product || '상품';
      names.push(name);
      if (r.unknownCount) {
        var labels = (r.unknown || []).map(fieldLabel);
        if (r.selfUnknown) labels.push('자가노동비');
        if (labels.length) unknownNames.push(name + '의 ' + labels.join('·'));
        unknownCount += r.unknownCount;
      }
      if (r.totalWithSelf > 0 && r.selfLabor > 0 && r.perUnit !== null && r.perUnitNoSelf !== null) {
        var sh = r.selfLabor / r.totalWithSelf * 100;
        if (!maxSelf || sh > maxSelf.share) {
          maxSelf = { x: x, share: sh };
        }
      }
      if (r.commercialRate !== null && r.totalYield > 0) {
        if (!worstRate || r.commercialRate < worstRate.r.commercialRate) worstRate = x;
      }
    });

    var badRate = (worstRate && worstRate.r.commercialRate !== null && worstRate.r.commercialRate < 95);
    var badSelf = (maxSelf && maxSelf.share >= 25);
    if (!unknownCount && !badRate && !badSelf) return [];

    var problemBits = [];
    if (unknownCount) {
      problemBits.push('원가에서 ' + FM.esc(unknownNames.join(', ')) + ' 등 <b>' + unknownCount + '개 항목</b>이 미확인으로 표시되어 있습니다.');
    }
    if (badSelf) {
      var x = maxSelf.x, r = x.r;
      var unit = x.c.unit === '기타' ? (x.c.unitCustom || '개') : (x.c.unit || '개');
      problemBits.push('‘' + FM.esc(x.c.product || '상품') + '’의 자가노동비는 ' + won(r.selfLabor) + '으로 총생산비의 <b>' + pct(maxSelf.share) + '</b>를 차지합니다. 자가노동비를 빼면 1' + FM.esc(unit) + '당 원가가 ' + won(r.perUnitNoSelf) + '으로 계산되어 실제보다 ' + won(r.perUnit - r.perUnitNoSelf) + ' 낮게 보입니다.');
    }
    if (badRate) {
      var w = worstRate, wr = w.r;
      var wu = w.c.unit === '기타' ? (w.c.unitCustom || '개') : (w.c.unit || '개');
      problemBits.push('‘' + FM.esc(w.c.product || '상품') + '’의 상품화율은 ' + pct(wr.commercialRate) + '로, 수확한 ' + FM.num(wr.totalYield) + FM.esc(wu) + ' 가운데 ' + FM.num(wr.totalYield - wr.sellable) + FM.esc(wu) + '(' + pct(100 - wr.commercialRate) + ')을 팔지 못한 것으로 계산됩니다.');
    }

    var sev = 18 + unknownCount * 5 + (badSelf ? 10 : 0) + (badRate ? 8 : 0);

    return [{
      source: '원가',
      severity: sev,
      title: '원가를 실제에 가깝게 다시 계산하기',
      problem: problemBits.join(' '),
      why: '원가가 실제보다 낮게 보이면 판매가를 낮게 정해 이익이 줄고, 미확인 비용은 나중에 예상하지 못한 지출로 나타납니다. 내 노동의 값까지 넣어야 남는 장사인지 알 수 있습니다.',
      how: [
        '생산원가 계산에서 미확인으로 표시한 항목(가족노동비 등)의 실제 지출을 채워 넣으세요.',
        '자가노동비는 실제 작업시간 × 시급으로 넣고, 판매가를 정할 때 자가노동비 포함 원가를 기준으로 삼으세요.',
        '상품화율이 낮은 작기는 선별·수확 시기·저장 방법을 기록해 어느 단계에서 손실이 나는지 찾으세요.'
      ],
      evidence: '생산원가 계산 · ' + FM.esc(names.join(', ')) + (unknownCount ? ' (미확인 ' + unknownCount + '개)' : '')
    }];
  }

  function marginActions(ctx) {
    if (!ctx.margins.length) return [];
    var worst = null;
    ctx.margins.forEach(function (x) {
      if (x.r.price <= 0) return;
      if (!worst || x.r.profit < worst.r.profit) worst = x;
    });
    if (!worst) return [];
    var r = worst.r;
    var share = r.price > 0 ? r.salesCost / r.price * 100 : 0;
    var rate = r.marginRate;
    if (r.profit > 0 && (rate === null || rate >= 25) && share < 50) return [];

    var parts = [];
    parts.push('‘' + FM.esc(worst.m.product || '상품') + '’는 판매가 ' + won(r.price) + '에서 1개당 총원가 ' + won(r.totalCost) + '을 빼면 이익이 <b>' + won(r.profit) + '</b>' + (rate === null ? '' : '(' + pct(rate) + ')') + '뿐입니다.');
    if (r.price > 0 && r.salesCost > 0) {
      parts.push('판매비(배송·수수료·포장 등)가 ' + won(r.salesCost) + '으로 판매가의 ' + pct(share) + '를 차지합니다.');
      var shipShare = FM.toNum(worst.m.shipping) / r.price * 100;
      var feeShare = r.feeAmount / r.price * 100;
      var packShare = FM.toNum(worst.m.packaging) / r.price * 100;
      var detail = [];
      if (FM.toNum(worst.m.shipping) > 0) detail.push('택배비 ' + won(FM.toNum(worst.m.shipping)) + '(' + pct(shipShare) + ')');
      if (r.feeAmount > 0) detail.push('수수료 ' + won(r.feeAmount) + '(' + pct(feeShare) + ')');
      if (FM.toNum(worst.m.packaging) > 0) detail.push('포장비 ' + won(FM.toNum(worst.m.packaging)) + '(' + pct(packShare) + ')');
      if (detail.length) parts.push('그중 ' + detail.join(', ') + '이 큽니다.');
    }

    var how = [];
    if (FM.toNum(worst.m.shipping) > 0 && r.price > 0) {
      how.push('택배비가 판매가의 ' + pct(FM.toNum(worst.m.shipping) / r.price * 100) + '이므로, 2~3상자 묶음 판매나 정기 배송으로 건당 배송비를 낮추세요.');
    }
    how.push('판매가를 올리거나 소포장·세트 상품으로 단가를 높여, 판매비 비중을 판매가의 50% 아래로 낮추는 목표를 세우세요.');
    how.push('광고비·할인·반품비를 월별로 기록해 효과가 없는 비용부터 줄이세요.');

    return [{
      source: '마진',
      severity: r.profit <= 0 ? 60 : (25 - (rate === null ? 0 : rate)) * 1.2 + (share >= 50 ? 18 : 8),
      title: '‘' + FM.esc(worst.m.product || '상품') + '’의 판매비 비중 낮추기',
      problem: parts.join(' '),
      why: '판매비가 판매가의 절반을 넘으면 값이 조금만 내려가거나 반품이 한 건 생겨도 이익이 사라집니다. 판매량을 늘려도 남는 돈이 적어 일한 만큼 벌지 못합니다.',
      how: how,
      evidence: '판매 수익 계산 · ' + FM.esc(worst.m.product || '상품') + ' 이익률 ' + (rate === null ? '–' : pct(rate)) + ', 판매비 ' + won(r.salesCost) + '(' + pct(share) + ')'
    }];
  }

  function channelActions(ctx) {
    var rows = ctx.channels.rows;
    if (rows.length < 2) return [];
    var byProfit = rows.slice().sort(function (a, b) { return b.c.profit - a.c.profit; });
    var best = byProfit[0];
    var worst = byProfit[byProfit.length - 1];
    var gap = best.c.profit - worst.c.profit;
    if (gap < 2000) return [];

    var withHours = rows.filter(function (x) { return x.c.hours > 0 && x.c.totalProfit !== 0; });
    var hourSentence = '';
    var hourRatio = null;
    if (withHours.length >= 2) {
      var byHour = withHours.slice().sort(function (a, b) {
        return (b.c.totalProfit / b.c.hours) - (a.c.totalProfit / a.c.hours);
      });
      var hBest = byHour[0], hWorst = byHour[byHour.length - 1];
      var hb = hBest.c.totalProfit / hBest.c.hours;
      var hw = hWorst.c.totalProfit / hWorst.c.hours;
      if (hb > hw) {
        hourRatio = hw > 0 ? hb / hw : null;
        hourSentence = ' 노동시간까지 따지면 시간당 이익이 ' + FM.esc(hBest.row.name) + ' ' + won(hb) + ', ' +
          FM.esc(hWorst.row.name) + ' ' + won(hw) +
          (hourRatio ? '으로 ' + hourRatio.toFixed(1) + '배 차이입니다.' : '입니다.');
      }
    }

    var sev = Math.min(42, 12 + gap / 400 + (hourRatio && hourRatio >= 2 ? 6 : 0));
    var how = [
      '1개당 이익이 낮은 ' + FM.esc(worst.row.name) + ' 물량을 줄이고, 이익이 높은 ' + FM.esc(best.row.name) + ' 쪽으로 옮길 수 있는 양을 정하세요.',
      '수수료가 낮아도 시간이 많이 드는 채널은 시간당 이익으로 다시 비교해 우선순위를 정하세요.',
      '옮기기 어려운 채널은 포장을 간소화하거나 묶음 판매로 1개당 판매비를 낮추세요.'
    ];

    return [{
      source: '채널',
      severity: sev,
      title: '판매채널별 물량과 시간 다시 나누기',
      problem: '같은 ‘' + FM.esc(ctx.channels.product || '대표 상품') + '’를 팔아도 1개당 이익이 ' +
        FM.esc(best.row.name) + ' ' + won(best.c.profit) + '과 ' +
        FM.esc(worst.row.name) + ' ' + won(worst.c.profit) + '으로 <b>' + won(gap) + '</b> 차이가 납니다.' + hourSentence,
      why: '이익이 낮은 채널에 물량과 시간을 쓰면 같은 노동으로 버는 돈이 줄어듭니다. 파는 곳을 바꾸는 것만으로 추가 비용 없이 이익을 늘릴 수 있습니다.',
      how: how,
      evidence: '판매채널 비교 · 1개당 이익 격차 ' + won(gap) + (hourRatio ? ', 시간당 이익 ' + hourRatio.toFixed(1) + '배 차이' : '')
    }];
  }

  function buildActions(ctx) {
    var diag = diagActions(ctx.diag);
    var fin = [].concat(ledgerActions(ctx), costActions(ctx), marginActions(ctx), channelActions(ctx));

    diag.sort(function (a, b) { return b.severity - a.severity; });
    fin.sort(function (a, b) { return b.severity - a.severity; });

    var picked = [];
    if (diag.length) picked.push(diag.shift());
    fin.slice(0, 4).forEach(function (a) { picked.push(a); });

    var di = 0, fi = 4;
    while (picked.length < 5 && (di < diag.length || fi < fin.length)) {
      if (di < diag.length) picked.push(diag[di++]);
      else if (fi < fin.length) picked.push(fin[fi++]);
    }

    picked = picked.filter(function (a, i, arr) {
      return arr.indexOf(a) === i;
    });
    picked.sort(function (a, b) { return b.severity - a.severity; });
    return picked.slice(0, 5);
  }

  function actionCard(a, i) {
    return '<div class="narr-action">' +
      '<div class="narr-head"><span class="badge green">' + (i + 1) + '순위</span><span>' + FM.esc(a.title) + '</span></div>' +
      '<div class="narr-part"><span class="narr-label problem">무엇이 문제인가 · 근거</span><p>' + a.problem + '</p></div>' +
      '<div class="narr-part"><span class="narr-label why">왜 중요한가</span><p>' + a.why + '</p></div>' +
      '<div class="narr-part"><span class="narr-label how">어떻게 고칠 것인가</span><ol>' +
        a.how.map(function (h) { return '<li>' + h + '</li>'; }).join('') +
      '</ol></div>' +
      '<div class="narr-evidence">근거: ' + a.evidence + '</div>' +
    '</div>';
  }

  /* ---------- 공개: 근거 기반 개선책 ---------- */
  FM.narrativeActionsHTML = function () {
    var ctx = loadContext();
    var list = buildActions(ctx);
    if (!list.length) {
      var msg = '지금 입력된 자료에서는 급하게 고칠 문제가 크게 나타나지 않았습니다.';
      if (ctx.missing.length) {
        msg += ' 다만 ' + ctx.missing.map(function (m) { return '‘' + m.menu + '’'; }).join(', ') +
          ' 자료가 없어 그 부분은 판단하지 못했습니다. 자료를 입력하면 우선순위와 함께 개선책을 다시 만들어 드립니다.';
      } else {
        msg += ' 지금 상태를 유지하면서 진단을 한 달 뒤에 다시 해 보세요.';
      }
      return '<p class="narr-p muted">' + FM.esc(msg) + '</p>';
    }
    return '<div class="narr-actions">' + list.map(actionCard).join('') + '</div>' +
      '<p class="small muted narr-basis">※ 위 개선책은 입력하신 숫자와 진단 문항을 근거로 앱이 만든 제안입니다. 농장 사정에 맞게 골라 실행해 주세요.</p>';
  };

  /* ---------- 공개: AI 병목 요약 ---------- */
  FM.narrativeBottleneckLines = function () {
    var ctx = loadContext();
    var lines = [];
    var d = ctx.diag;

    if (d) {
      var f = diagFacts(d);
      var weak = f.byLow.filter(function (a) { return a.score < 60; });
      lines.push('- [진단] 전체 ' + (f.s.overall === null ? '점수 없음' : f.s.overall + '점') +
        (weak.length ? ' · 60점 미만 영역: ' + weak.map(function (a) { return a.name + ' ' + a.score + '점'; }).join(', ') : ' · 60점 미만 영역 없음'));
      if (f.lowQs.length) {
        lines.push('- [진단] 1~2점 취약 문항 ' + f.lowQs.length + '개: ' + f.lowQs.map(function (q) {
          return '"' + q.text + '" ' + q.value + '점(' + q.area + ')';
        }).join(' / '));
      } else {
        lines.push('- [진단] 1~2점 취약 문항 없음');
      }
      if (f.unknownQs.length) {
        lines.push('- [진단] ‘잘 모르겠다’ 응답 ' + f.unknownQs.length + '개(점수 제외): ' + f.unknownQs.map(function (q) {
          return '"' + q.text + '"(' + q.area + ')';
        }).join(' / '));
      } else {
        lines.push('- [진단] ‘잘 모르겠다’ 응답 없음');
      }
      if (f.s.unanswered > 0) lines.push('- [진단] 미응답 ' + f.s.unanswered + '개 문항은 점수에서 제외됨');
    } else {
      lines.push('- [진단] 저장된 경영진단 결과 없음 — 진단 문항 병목은 판단하지 않음');
    }

    var L = ctx.ledger;
    if (L.has) {
      lines.push('- [장부/' + L.year + '년] 수입 ' + won(L.totals.income) + ' · 지출 ' + won(L.totals.expense) +
        ' · 차액 ' + won(L.totals.diff) +
        (L.totals.income > 0 ? ' (차액률 ' + pct(L.totals.diff / L.totals.income * 100) + ')' : ''));
      lines.push('- [장부] 미수금 ' + won(L.totals.receivable) +
        (L.totals.income > 0 ? '(수입의 ' + pct(L.totals.receivable / L.totals.income * 100) + ')' : '') +
        ' · 미지급금 ' + won(L.totals.payable) +
        (L.totals.expense > 0 ? '(지출의 ' + pct(L.totals.payable / L.totals.expense * 100) + ')' : ''));
      if (L.cats.length && L.catTotal > 0) {
        lines.push('- [장부] 상위 지출: ' + L.cats.slice(0, 4).map(function (c) {
          return c.category + ' ' + won(c.amount) + '(' + pct(c.amount / L.catTotal * 100) + ')';
        }).join(', '));
      }
    } else {
      lines.push('- [장부] 기록 없음 — 수입·지출·미수금·미지급금 병목은 판단하지 않음');
    }

    if (ctx.costs.length) {
      ctx.costs.forEach(function (x) {
        var r = x.r;
        var name = x.c.product || '상품';
        var unit = x.c.unit === '기타' ? (x.c.unitCustom || '개') : (x.c.unit || '개');
        var season = x.c.season ? ' (' + x.c.season + ')' : '';
        var bits = ['- [원가] ' + name + season + ': 한 작기 총생산비 ' + won(r.totalWithSelf) +
          ', 상품화율 ' + (r.commercialRate === null ? '미입력' : pct(r.commercialRate)) +
          ', 1' + unit + '당 원가 ' + (r.perUnit === null ? '계산 불가' : won(r.perUnit)) + '(자가노동비 포함) / ' +
          (r.perUnitNoSelf === null ? '–' : won(r.perUnitNoSelf)) + '(제외)'];
        if (r.unknownCount) {
          var labels = (r.unknown || []).map(fieldLabel);
          if (r.selfUnknown) labels.push('자가노동비');
          bits.push('미확인 비용 ' + r.unknownCount + '개(' + labels.join('·') + ' — 총생산비가 실제보다 낮을 수 있음)');
        }
        if (r.totalWithSelf > 0 && r.selfLabor > 0) {
          bits.push('자가노동비 ' + won(r.selfLabor) + ' = 총생산비의 ' + pct(r.selfLabor / r.totalWithSelf * 100));
        }
        if (r.commercialRate !== null && r.totalYield > 0 && r.commercialRate < 100) {
          bits.push('팔지 못한 수량 ' + FM.num(r.totalYield - r.sellable) + unit + '(' + pct(100 - r.commercialRate) + ')');
        }
        lines.push(bits.join(', '));
      });
    } else {
      lines.push('- [원가] 생산원가 계산 결과 없음 — 원가·상품화율 병목은 판단하지 않음');
    }

    if (ctx.margins.length) {
      ctx.margins.forEach(function (x) {
        var r = x.r;
        var name = x.m.product || '상품';
        var bits = ['- [마진] ' + name + ': 판매가 ' + won(r.price) + ', 1개당 이익 ' + won(r.profit) +
          (r.marginRate === null ? '' : '(' + pct(r.marginRate) + ')') +
          ', 판매비 ' + won(r.salesCost) + (r.price > 0 ? '(판매가의 ' + pct(r.salesCost / r.price * 100) + ')' : '')];
        if (r.price > 0) {
          var det = [];
          if (FM.toNum(x.m.shipping) > 0) det.push('배송 ' + won(FM.toNum(x.m.shipping)) + ' ' + pct(FM.toNum(x.m.shipping) / r.price * 100));
          if (r.feeAmount > 0) det.push('수수료 ' + won(r.feeAmount) + ' ' + pct(r.feeAmount / r.price * 100));
          if (FM.toNum(x.m.packaging) > 0) det.push('포장 ' + won(FM.toNum(x.m.packaging)) + ' ' + pct(FM.toNum(x.m.packaging) / r.price * 100));
          if (FM.toNum(x.m.ad) > 0) det.push('광고 ' + won(FM.toNum(x.m.ad)) + ' ' + pct(FM.toNum(x.m.ad) / r.price * 100));
          if (det.length) bits.push('판매비 구성: ' + det.join(', '));
        }
        lines.push(bits.join(', '));
      });
    } else {
      lines.push('- [마진] 판매 수익 계산 결과 없음 — 마진·판매비 병목은 판단하지 않음');
    }

    if (ctx.channels.rows.length) {
      var rows = ctx.channels.rows;
      var byProfit = rows.slice().sort(function (a, b) { return b.c.profit - a.c.profit; });
      var b = byProfit[0], w = byProfit[byProfit.length - 1];
      lines.push('- [채널] ' + (ctx.channels.product || '대표 상품') + ' 1개당 이익 최고 ' + b.row.name + ' ' + won(b.c.profit) +
        ' ↔ 최저 ' + w.row.name + ' ' + won(w.c.profit) + ' (격차 ' + won(b.c.profit - w.c.profit) + ')');
      var wh = rows.filter(function (x) { return x.c.hours > 0 && x.c.totalProfit !== 0; });
      if (wh.length >= 2) {
        var byHour = wh.slice().sort(function (a, b) { return (b.c.totalProfit / b.c.hours) - (a.c.totalProfit / a.c.hours); });
        var hb = byHour[0], hw = byHour[byHour.length - 1];
        var vb = hb.c.totalProfit / hb.c.hours;
        var vw = hw.c.totalProfit / hw.c.hours;
        lines.push('- [채널] 시간당 이익 최고 ' + hb.row.name + ' ' + won(vb) + ' ↔ 최저 ' + hw.row.name + ' ' + won(vw) +
          (vw > 0 ? ' (' + (vb / vw).toFixed(1) + '배 차이)' : ''));
      }
      lines.push('- [채널] 총이익 기준: ' + rows.slice().sort(function (a, c) { return c.c.totalProfit - a.c.totalProfit; }).slice(0, 3).map(function (x) {
        return x.row.name + ' ' + won(x.c.totalProfit);
      }).join(', '));
    } else {
      lines.push('- [채널] 판매채널 비교 자료 없음 — 채널별 격차는 판단하지 않음');
    }

    return lines;
  };

  /* 내부 함수도 필요하면 쓸 수 있게 노출 */
  FM.narrative = {
    loadContext: loadContext,
    buildActions: function () { return buildActions(loadContext()); }
  };
})();
