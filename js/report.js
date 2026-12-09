/* 10. 농장 경영 종합보고서 */
window.FM = window.FM || {};

(function () {
  'use strict';

  function moneyBarChart(series, maxV) {
    return '<svg viewBox="0 0 340 150" style="width:100%;height:auto" role="img" aria-label="월별 수입 지출 막대 그래프">' +
      '<line x1="28" y1="124" x2="334" y2="124" stroke="#dfe9e2"/>' +
      series.map(function (m, i) {
        var x = 32 + i * 25;
        var hIn = Math.max(0, (m.income / maxV) * 96);
        var hOut = Math.max(0, (m.expense / maxV) * 96);
        return (m.income ? '<rect x="' + x + '" y="' + (124 - hIn) + '" width="9" height="' + hIn + '" fill="#248a54" rx="2"/>' : '') +
          (m.expense ? '<rect x="' + (x + 10) + '" y="' + (124 - hOut) + '" width="9" height="' + hOut + '" fill="#d98c8c" rx="2"/>' : '') +
          '<text x="' + (x + 10) + '" y="137" font-size="9" text-anchor="middle" fill="#5f6f66">' + m.month + '</text>';
      }).join('') +
    '</svg>';
  }

  FM.renderReport = function () {
    var info = FM.load('info', FM.blankInfo()) || FM.blankInfo();
    var diag = FM.latestDiagnosis();
    var entries = FM.load('ledger', []) || [];
    var ym = FM.thisMonth();
    var year = FM.thisYear();
    var cur = FM.ledgerTotals(FM.ledgerFilter(entries, { month: ym, scope: 'farm' }));
    var yTot = FM.ledgerTotals(FM.ledgerFilter(entries, { year: year, scope: 'farm' }));
    var series = FM.monthlySeries(entries.filter(function (e) { return e.scope === 'farm'; }), year);
    var maxV = 1;
    series.forEach(function (m) { maxV = Math.max(maxV, m.income, m.expense); });
    var cats = FM.expenseByCategory(FM.ledgerFilter(entries, { year: year, scope: 'farm' }));
    var catTotal = FM.sum(cats, function (c) { return c.amount; });
    var yEntries = FM.ledgerFilter(entries, { year: year, scope: 'farm' });
    var yTax = FM.taxSplit(yEntries);
    var yReceipt = FM.receiptCheck(yEntries);
    var costs = FM.load('costs', []) || [];
    var margins = FM.load('margins', []) || [];
    var channelData = FM.load('channels', null);
    var plans = FM.load('plans', []) || [];
    var check = FM.load('checklist', null) || { weekly: {}, monthly: {} };
    var wkArr = check.weekly[FM.thisWeekKey()] || [];
    var moArr = check.monthly[ym] || [];

    function kv(rows) {
      return '<dl class="kv">' + rows.map(function (r) {
        return '<dt>' + FM.esc(r[0]) + '</dt><dd>' + (r[1] && String(r[1]).trim() ? FM.esc(r[1]) : '<span class="muted">자료 없음</span>') + '</dd>';
      }).join('') + '</dl>';
    }

    var diagHtml = (diag ?
      '<p><b>전체 점수: ' + (diag.scores.overall === null ? '자료 없음' : diag.scores.overall + '점') + '</b> / 100점 · ' + FM.esc(String(diag.date).slice(0, 10)) + ' 진단</p>' +
      FM.radarSVG(diag.scores.areas) +
      '<div class="table-scroll"><table class="data"><thead><tr><th>영역</th><th class="num">점수</th></tr></thead><tbody>' +
        diag.scores.areas.map(function (a) { return '<tr><td>' + FM.esc(a.name) + '</td><td class="num">' + (a.score === null ? '–' : a.score) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' +
      '<p class="small muted">이 점수는 전문기관의 공식 경영평가가 아닌 자가진단 결과입니다.</p>'
      : '<p class="muted">경영진단 결과가 없습니다. ‘농장 경영진단’에서 24문항 진단을 해 주세요.</p>') +
      '<h3>종합 진단 소견</h3>' +
      '<p class="small muted">진단 점수와 장부·원가·마진·채널 숫자를 함께 읽어 쉬운 말로 풀어 쓴 소견입니다.</p>' +
      (typeof FM.narrativeSummaryHTML === 'function' ? FM.narrativeSummaryHTML(diag) : '') +
      '<h3>근거를 든 향후 개선책</h3>' +
      '<p class="small muted">우선순위 순서로, ‘무엇이 문제인가(근거) → 왜 중요한가 → 어떻게 고칠 것인가’를 정리했습니다.</p>' +
      (typeof FM.narrativeActionsHTML === 'function' ? FM.narrativeActionsHTML() : '');

    var costRows = costs.length ?
      '<div class="table-scroll"><table class="data"><thead><tr><th>상품</th><th class="num">한 작기 총생산비</th><th class="num">상품화율</th><th class="num">1개당 원가(자가노동 포함)</th><th class="num">1개당 원가(제외)</th></tr></thead><tbody>' +
        costs.map(function (c) {
          var r = FM.costCalc(c);
          var u = c.unit === '기타' ? (c.unitCustom || '개') : (c.unit || '개');
          return '<tr><td>' + FM.esc(c.product || '(상품명 없음)') + '<div class="small muted">' + FM.esc(u) + ' 기준' + (r.unknownCount ? ' · 미확인 비용 ' + r.unknownCount + '개' : '') + '</div></td>' +
            '<td class="num">' + FM.won(r.totalWithSelf) + '</td><td class="num">' + (r.commercialRate === null ? '–' : FM.pct(r.commercialRate)) + '</td>' +
            '<td class="num">' + (r.perUnit === null ? '–' : FM.won(r.perUnit)) + '</td><td class="num">' + (r.perUnitNoSelf === null ? '–' : FM.won(r.perUnitNoSelf)) + '</td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<p class="muted">생산원가 계산 결과가 없습니다.</p>';

    var marginRows = margins.length ?
      '<div class="table-scroll"><table class="data"><thead><tr><th>상품</th><th class="num">판매가</th><th class="num">1개당 총원가</th><th class="num">1개당 이익</th><th class="num">이익률</th><th class="num">예상 총이익</th></tr></thead><tbody>' +
        margins.map(function (m) {
          var r = FM.marginCalc(m);
          return '<tr><td>' + FM.esc(m.product || '') + '</td><td class="num">' + FM.won(r.price) + '</td><td class="num">' + FM.won(r.totalCost) + '</td>' +
            '<td class="num" style="color:' + (r.profit < 0 ? '#c0271f' : '#1f7a4a') + '">' + FM.won(r.profit) + '</td><td class="num">' + (r.marginRate === null ? '–' : FM.pct(r.marginRate)) + '</td><td class="num">' + FM.won(r.totalProfit) + '</td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<p class="muted">판매 수익 계산 결과가 없습니다.</p>';

    var chRows = '';
    if (channelData && channelData.rows) {
      var rows = channelData.rows.filter(function (r) { return FM.toNum(r.price) > 0; });
      chRows = rows.length ?
        '<div class="table-scroll"><table class="data"><thead><tr><th>판매채널</th><th class="num">1개당 이익</th><th class="num">이익률</th><th class="num">예상 총이익</th><th class="num">노동시간</th></tr></thead><tbody>' +
          rows.map(function (row) {
            var c = FM.channelCalc(row);
            return '<tr><td>' + FM.esc(row.name) + '</td><td class="num">' + FM.won(c.profit) + '</td><td class="num">' + (c.marginRate === null ? '–' : FM.pct(c.marginRate)) + '</td><td class="num">' + FM.won(c.totalProfit) + '</td><td class="num">' + FM.num(c.hours) + '시간</td></tr>';
          }).join('') + '</tbody></table></div>'
        : '<p class="muted">판매채널 비교 자료가 없습니다.</p>';
    }

    var planRows = plans.length ?
      '<div class="table-scroll"><table class="data"><thead><tr><th>개선과제</th><th>상태</th><th>완료 목표일</th><th>실천 결과</th></tr></thead><tbody>' +
        plans.map(function (p) {
          return '<tr><td>' + FM.esc(p.task) + '</td><td>' + FM.esc(p.status) + '</td><td>' + FM.esc(p.due || '–') + '</td><td>' + FM.esc(p.result || '–') + '</td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<p class="muted">등록된 개선과제가 없습니다.</p>';

    var catRows = cats.length ?
      '<div class="table-scroll"><table class="data"><thead><tr><th>비용 항목</th><th class="num">금액</th><th class="num">비중</th></tr></thead><tbody>' +
        cats.map(function (c) {
          return '<tr><td>' + FM.esc(c.category) + '</td><td class="num">' + FM.won(c.amount) + '</td><td class="num">' + (catTotal > 0 ? FM.pct((c.amount / catTotal) * 100) : '–') + '</td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<p class="muted">지출 기록이 없습니다.</p>';

    FM.byId('view').innerHTML =
      '<div class="report card">' +
        '<div class="report-cover">' +
          '<h1>농장 경영 종합보고서</h1>' +
          '<p>' + FM.esc(info.farmName || '농장명 미입력') + ' · 작성일 ' + FM.fmtDate(FM.todayISO()) + '</p>' +
        '</div>' +

        '<h2>1. 농장 기본정보</h2>' +
        kv([
          ['농장명', info.farmName], ['소재 지역', info.region], ['주요 생산 품목', info.crops],
          ['재배면적', info.area], ['연간 생산량', info.annualYield], ['주요 판매 상품', info.products],
          ['주요 판매채널', info.channels], ['운영 인원', info.staff], ['올해 경영 목표', info.goal],
          ['현재 가장 어려운 점', info.difficulty]
        ]) +

        '<h2>2. 경영진단 요약과 종합 진단 소견</h2>' + diagHtml +

        '<h2>3. 수입·지출 현황</h2>' +
        '<h3>' + FM.monthLabel(ym) + '</h3>' +
        '<p>수입 <b>' + FM.won(cur.income) + '</b> · 지출 <b>' + FM.won(cur.expense) + '</b> · 차액 <b>' + FM.won(cur.diff) + '</b></p>' +
        '<h3>' + year + '년 누계 (농장 운영)</h3>' +
        '<p>수입 <b>' + FM.won(yTot.income) + '</b> · 지출 <b>' + FM.won(yTot.expense) + '</b> · 차액 <b>' + FM.won(yTot.diff) + '</b></p>' +
        '<p>실제 현금 유입 ' + FM.won(yTot.cashIn) + ' · 현금 유출 ' + FM.won(yTot.cashOut) + ' · 미수금 ' + FM.won(yTot.receivable) + ' · 미지급금 ' + FM.won(yTot.payable) + '</p>' +
        '<h3>매출 구분 — 면세(원물)와 과세(가공품·체험)</h3>' +
        '<p>면세 매출 <b>' + FM.won(yTax.exempt) + '</b>' + (yTax.total > 0 ? ' (' + FM.pct(yTax.exemptPct) + ')' : '') +
          ' · 과세 매출 <b>' + FM.won(yTax.taxable) + '</b>' + (yTax.total > 0 ? ' (' + FM.pct(yTax.taxablePct) + ')' : '') + '</p>' +
        (yTax.taxable > 0
          ? '<p class="small">과세 매출이 있어 부가세 신고 때 이 금액이 과세표준 자료로 쓰입니다. 매출 구분을 계속 남겨 주세요. 밭에서 난 원물을 그대로 판 면세 매출에는 부가세가 없습니다.</p>'
          : '<p class="small muted">올해 기록된 과세(가공품·체험) 매출이 없습니다.</p>') +
        '<h3>증빙 챙김 — 영수증 있는 지출과 없는 지출</h3>' +
        '<p>영수증 있는 지출 ' + FM.won(yReceipt.withReceipt) + ' · 증빙 없는 지출 <b>' + FM.won(yReceipt.missing) + '</b>' +
          (yReceipt.total > 0 ? ' (' + FM.pct(yReceipt.missingPct) + ')' : '') + '</p>' +
        (yReceipt.total > 0 && yReceipt.missingPct !== null && yReceipt.missingPct >= 20
          ? '<p class="small"><b>증빙 없는 지출 비율이 높습니다.</b> 영수증(카드·계산서·현금영수증)이 없으면 비용으로 인정받지 못해 세금이 늘 수 있습니다.</p>'
          : '') +
        moneyBarChart(series, maxV) +
        '<h3>비용 항목별 지출 (' + year + '년)</h3>' + catRows +
        '<p class="small muted">수입과 지출의 차액은 회계상 순이익이 아니며, 이 장부는 공식 세무신고용 장부가 아닙니다.</p>' +

        '<div class="report-pnl">' +
          '<h2>3-1. 자동 미니 손익계산서</h2>' +
          '<p class="small muted">간편장부·생산원가·판매 수익 계산 자료로 앱이 자동 계산한 4줄 요약입니다. 숫자를 다시 넣지 않아도 됩니다.</p>' +
          FM.miniPnlHTML() +
        '</div>' +

        '<h2>4. 생산원가</h2>' + costRows +

        '<h2>5. 판매 수익성</h2>' + marginRows +

        '<h2>6. 판매채널별 비교</h2>' + chRows +
        '<p class="small muted">상품당 이익이 높은 채널이 반드시 최선은 아니며, 판매 가능량·노동시간·거래 안정성을 함께 고려해야 합니다.</p>' +

        '<h2>7. 경영 개선과제</h2>' + planRows +

        '<h2>8. 경영관리 체크리스트</h2>' +
        '<p>주간 체크리스트: ' + wkArr.filter(Boolean).length + ' / 4 완료 (' + FM.esc(FM.thisWeekKey()) + ')<br>월간 체크리스트: ' + moArr.filter(Boolean).length + ' / 5 완료 (' + FM.monthLabel(ym) + ')</p>' +

        '<h2>9. 안내</h2>' +
        '<p>이 보고서는 농장 스스로 경영 상태를 점검하기 위한 자료입니다. 공식 경영평가나 세무신고 자료가 아니며, 모든 숫자는 입력한 자료를 바탕으로 계산한 참고값입니다.</p>' +
        '<p class="small muted">자료 기준일: ' + FM.fmtDate(FM.todayISO()) + ' · AI 농장 경영관리 도우미</p>' +
      '</div>' +
      '<div class="btn-row no-print">' +
        '<button type="button" class="btn btn-primary" data-act="print">🖨 인쇄 / PDF로 저장</button>' +
        '<button type="button" class="btn btn-ghost" data-act="home">메인으로</button>' +
      '</div>' +
      '<div class="note no-print">인쇄 화면에서 프린터 대신 <b>‘PDF로 저장’</b>을 고르면 파일로 보관할 수 있습니다. 스마트폰에서는 인쇄 버튼을 누른 뒤 ‘PDF로 저장’을 선택하세요.</div>' +
      '<p class="floor-note no-print">보고서는 이 기기에서만 만들어지며 외부로 전송되지 않습니다.</p>';

    FM.byId('view').querySelector('[data-act="print"]').addEventListener('click', function () {
      window.print();
    });
    FM.byId('view').querySelector('[data-act="home"]').addEventListener('click', function () { location.hash = '#/'; });
  };
})();
