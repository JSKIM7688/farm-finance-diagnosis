/* 8. AI 농장 경영분석 */
window.FM = window.FM || {};

(function () {
  'use strict';

  function infoLines() {
    var info = FM.load('info', FM.blankInfo()) || FM.blankInfo();
    var fields = [
      ['농장명', info.farmName], ['소재 지역', info.region], ['주요 생산 품목', info.crops],
      ['재배면적', info.area], ['연간 생산량', info.annualYield], ['주요 판매 상품', info.products],
      ['주요 판매채널', info.channels], ['운영 인원', info.staff], ['올해 경영 목표', info.goal],
      ['현재 가장 어려운 점', info.difficulty]
    ];
    var lines = fields.map(function (f) {
      return '- ' + f[0] + ': ' + (f[1] && String(f[1]).trim() ? String(f[1]).trim() : '정보 부족(추가 확인 필요)');
    });
    return { lines: lines, missing: fields.filter(function (f) { return !f[1] || !String(f[1]).trim(); }).map(function (f) { return f[0]; }) };
  }

  function diagnosisBlock() {
    var d = FM.latestDiagnosis();
    if (!d) return { lines: ['- 저장된 경영진단 결과가 없습니다. 정보 부족(추가 확인 필요)'], missing: true };
    var s = d.scores;
    var lines = [];
    lines.push('- 진단일: ' + d.date);
    lines.push('- 전체 점수: ' + (s.overall === null ? '–' : s.overall + '점') + ' (100점 기준, 공식 평가 아님)');
    lines.push('- 영역별 점수: ' + s.areas.map(function (a) { return a.name + ' ' + (a.score === null ? '–' : a.score + '점'); }).join(', '));
    var scored = s.areas.filter(function (a) { return a.score !== null; }).slice().sort(function (a, b) { return b.score - a.score; });
    if (scored.length) {
      lines.push('- 강점 영역: ' + scored.slice(0, 2).map(function (a) { return a.name + '(' + a.score + '점)'; }).join(', '));
      lines.push('- 약한 영역: ' + scored.slice(-2).map(function (a) { return a.name + '(' + a.score + '점)'; }).join(', '));
    }
    lines.push('- 점수 제외: 잘 모르겠다 ' + s.unknown + '개, 해당 없음 ' + s.excluded + '개, 미응답 ' + s.unanswered + '개');
    var lowQ = [];
    s.areas.forEach(function (a, ai) {
      a.questions.forEach(function (q) {
        if (q.scored && Number(q.value) <= 2) {
          var def = FM.DIAG_AREAS[ai];
          lowQ.push(def.name + ' - "' + def.questions[q.idx % 3].q + '" (' + q.value + '점)');
        }
      });
    });
    if (lowQ.length) lines.push('- 특히 낮은 문항: ' + lowQ.slice(0, 8).join(' / '));
    return { lines: lines, missing: false };
  }

  function ledgerBlock() {
    var entries = FM.load('ledger', []) || [];
    if (!entries.length) return { lines: ['- 장부 기록이 없습니다. 정보 부족(추가 확인 필요)'], missing: true };
    var ym = FM.thisMonth();
    var cur = FM.ledgerTotals(FM.ledgerFilter(entries, { month: ym, scope: 'farm' }));
    var year = FM.thisYear();
    var y = FM.ledgerTotals(FM.ledgerFilter(entries, { year: year, scope: 'farm' }));
    var lines = [];
    lines.push('- 기록 건수: ' + entries.length + '건 (최근 기록일 ' + String(FM.sortByDateDesc(entries, 'date')[0].date) + ')');
    lines.push('- ' + FM.monthLabel(ym) + ': 수입 ' + FM.won(cur.income) + ', 지출 ' + FM.won(cur.expense) + ', 차액 ' + FM.won(cur.diff));
    lines.push('- ' + year + '년 누계(농장): 수입 ' + FM.won(y.income) + ', 지출 ' + FM.won(y.expense) + ', 차액 ' + FM.won(y.diff));
    lines.push('- 현금 흐름(' + year + '년): 실제 유입 ' + FM.won(y.cashIn) + ', 실제 유출 ' + FM.won(y.cashOut) + ', 미수금 ' + FM.won(y.receivable) + ', 미지급금 ' + FM.won(y.payable));
    var cats = FM.expenseByCategory(FM.ledgerFilter(entries, { year: year, scope: 'farm' }));
    if (cats.length) {
      var total = FM.sum(cats, function (c) { return c.amount; });
      lines.push('- 비용 항목별(' + year + '년): ' + cats.slice(0, 8).map(function (c) {
        return c.category + ' ' + FM.won(c.amount) + '(' + (total > 0 ? ((c.amount / total) * 100).toFixed(1) : 0) + '%)';
      }).join(', '));
    }
    var monthly = FM.monthlySeries(entries.filter(function (e) { return e.scope === 'farm'; }), year).filter(function (m) { return m.income || m.expense; });
    if (monthly.length) {
      lines.push('- 월별 수입/지출: ' + monthly.map(function (m) {
        return m.month + '월 ' + FM.num(m.income) + '/' + FM.num(m.expense);
      }).join(', '));
    }
    var yTax = FM.taxSplit(FM.ledgerFilter(entries, { year: year, scope: 'farm' }));
    var yRc = FM.receiptCheck(FM.ledgerFilter(entries, { year: year, scope: 'farm' }));
    lines.push('- 매출 구분(' + year + '년): 면세(원물) ' + FM.won(yTax.exempt) + (yTax.total > 0 ? '(' + FM.pct(yTax.exemptPct) + ')' : '') +
      ', 과세(가공품·체험) ' + FM.won(yTax.taxable) + (yTax.total > 0 ? '(' + FM.pct(yTax.taxablePct) + ')' : '') +
      (yTax.taxable > 0 ? ' — 과세 매출이 있어 부가세 신고 대상 여부를 확인해야 함' : ' — 과세 매출 없음'));
    lines.push('- 증빙(' + year + '년): 영수증 있는 지출 ' + FM.won(yRc.withReceipt) + ', 증빙 없는 지출 ' + FM.won(yRc.missing) +
      (yRc.total > 0 ? '(' + FM.pct(yRc.missingPct) + ')' : '') +
      (yRc.missing > 0 ? ' — 증빙이 없으면 비용으로 인정받지 못해 세금이 늘 수 있음' : ''));
    lines.push('- ※ 수입·지출 차액은 회계상 순이익이 아니며, 이 장부는 세무신고용이 아닙니다.');
    return { lines: lines, missing: false };
  }

  function costBlock() {
    var list = FM.load('costs', []) || [];
    if (!list.length) return { lines: ['- 생산원가 계산 결과가 없습니다. 정보 부족(추가 확인 필요)'], missing: true };
    var lines = list.map(function (c) {
      var r = FM.costCalc(c);
      var u = c.unit === '기타' ? (c.unitCustom || '개') : (c.unit || '개');
      var season = c.season ? ' (' + c.season + ')' : '';
      return '- ' + (c.product || '(상품명 없음)') + season + ': 한 작기 총생산비 ' + FM.won(r.totalWithSelf) +
        ', 상품화율 ' + (r.commercialRate === null ? '–' : FM.pct(r.commercialRate)) +
        ', 1' + u + '당 원가 ' + (r.perUnit === null ? '계산 불가' : FM.won(r.perUnit)) + '(자가노동비 포함) / ' +
        (r.perUnitNoSelf === null ? '–' : FM.won(r.perUnitNoSelf)) + '(제외)' +
        (r.unknownCount ? ', 미확인 비용 ' + r.unknownCount + '개(총생산비가 실제보다 낮을 수 있음)' : '');
    });
    return { lines: lines, missing: false };
  }

  function marginBlock() {
    var list = FM.load('margins', []) || [];
    if (!list.length) return { lines: ['- 판매 수익·마진 계산 결과가 없습니다. 정보 부족(추가 확인 필요)'], missing: true };
    var lines = list.map(function (m) {
      var r = FM.marginCalc(m);
      return '- ' + (m.product || '(상품명 없음)') + ': 판매가 ' + FM.won(r.price) + ', 1개당 총원가 ' + FM.won(r.totalCost) +
        ', 1개당 이익 ' + FM.won(r.profit) + (r.marginRate === null ? '' : ' (' + FM.pct(r.marginRate) + ')') +
        ', 예상 판매량 ' + FM.num(r.qty) + '개, 예상 총이익 ' + FM.won(r.totalProfit);
    });
    return { lines: lines, missing: false };
  }

  function channelBlock() {
    var d = FM.load('channels', null);
    if (!d || !d.rows || !d.rows.some(function (r) { return FM.toNum(r.price) > 0; })) {
      return { lines: ['- 판매채널 비교 자료가 없습니다. 정보 부족(추가 확인 필요)'], missing: true };
    }
    var lines = ['- 대상 상품: ' + (d.product || '정보 부족(추가 확인 필요)')];
    d.rows.forEach(function (row) {
      if (!(FM.toNum(row.price) > 0)) return;
      var c = FM.channelCalc(row);
      lines.push('  · ' + row.name + ': 1개당 이익 ' + FM.won(c.profit) + (c.marginRate === null ? '' : ' (' + FM.pct(c.marginRate) + ')') +
        ', 예상 판매량 ' + FM.num(c.qty) + '개, 예상 총이익 ' + FM.won(c.totalProfit) + ', 노동시간 ' + FM.num(c.hours) + '시간');
    });
    return { lines: lines, missing: false };
  }

  function planBlock() {
    var plans = FM.load('plans', []) || [];
    if (!plans.length) return { lines: ['- 등록된 경영 개선과제가 없습니다.'], missing: false };
    return {
      lines: plans.map(function (p) {
        return '- [' + p.status + '] ' + (p.task || '(과제 없음)') + (p.goal ? ' / 목표: ' + p.goal : '') +
          (p.due ? ' / 완료목표일: ' + p.due : '') + (p.result ? ' / 실천결과: ' + p.result : '');
      }), missing: false
    };
  }

  function pnlBlock() {
    if (typeof FM.miniPnlText !== 'function') return { lines: ['- 미니 손익계산서를 만들지 못했습니다.'], missing: true };
    var p = FM.miniPnl();
    return { lines: FM.miniPnlText(), missing: !p.hasAny };
  }

  FM.buildAIText = function () {
    var info = infoLines();
    var diag = diagnosisBlock();
    var ledger = ledgerBlock();
    var cost = costBlock();
    var margin = marginBlock();
    var channel = channelBlock();
    var plan = planBlock();
    var pnl = pnlBlock();

    var missing = [];
    if (info.missing.length) missing.push('기본정보 일부(' + info.missing.join(', ') + ')');
    if (diag.missing) missing.push('경영진단');
    if (ledger.missing) missing.push('간편장부');
    if (pnl.missing) missing.push('미니 손익계산서(장부·원가·수익 자료)');
    if (cost.missing) missing.push('생산원가');
    if (margin.missing) missing.push('판매 수익성');
    if (channel.missing) missing.push('판매채널 비교');

    var bottleneck = (typeof FM.narrativeBottleneckLines === 'function') ? FM.narrativeBottleneckLines() : ['- 병목 요약을 만들지 못했습니다.']; 

    var out = [];
    out.push('아래는 우리 농장의 경영관리 자료입니다. 이 자료를 바탕으로 농장 경영을 분석해 주세요.');
    out.push('');
    out.push('중요: 이 농장의 강점 요약은 3줄 이내로 간단히 하고, 가장 시급히 개선해야 할 문제점·수익 저하 원인·실행 가능한 개선책을 중점적으로 분석해 주세요. 모든 판단에는 아래 제공된 숫자와 진단 문항을 근거로 그대로 인용하고, 아래에 없는 숫자는 절대 지어내지 마세요.');
    out.push('');
    out.push('※ 자료 중 "정보 부족(추가 확인 필요)"라고 적힌 항목은 확인되지 않은 내용이므로, 절대 임의로 추측하거나 만들어내지 말고 추가로 확인해야 할 항목으로 알려 주세요.');
    out.push('※ 이 장부의 수입·지출 차액은 회계상 순이익이 아니며, 세무신고용 장부가 아닙니다.');
    out.push('');
    out.push('■ 0. 개선 필요 핵심 포인트·병목 자동 요약 (앱이 계산한 내용 — 이 항목들을 놓치지 말고 집중해서 파고들 것)');
    out.push(bottleneck.join('\n'));
    out.push('');
    out.push('■ 1. 농장 기본정보');
    out.push(info.lines.join('\n'));
    out.push('');
    out.push('■ 2. 농장 경영 자가진단 (100점 기준, 공식 평가 아님)');
    out.push(diag.lines.join('\n'));
    out.push('');
    out.push('■ 3. 간편장부 (경영관리용)');
    out.push(ledger.lines.join('\n'));
    out.push('');
    out.push('■ 4. 자동 미니 손익계산서 (간편장부·생산원가·판매 수익 자료로 앱이 계산)');
    out.push(pnl.lines.join('\n'));
    out.push('');
    out.push('■ 5. 농산물 생산원가');
    out.push(cost.lines.join('\n'));
    out.push('');
    out.push('■ 6. 판매 수익 및 마진');
    out.push(margin.lines.join('\n'));
    out.push('');
    out.push('■ 7. 판매채널별 수익성');
    out.push(channel.lines.join('\n'));
    out.push('');
    out.push('■ 8. 현재 등록된 경영 개선과제');
    out.push(plan.lines.join('\n'));
    out.push('');
    out.push('■ 9. 정보가 부족한 항목');
    out.push(missing.length ? '- ' + missing.join('\n- ') : '- 없음');
    out.push('');
    out.push('■ 10. 요청 사항 (강점은 짧게, 아래 4가지에 답변의 대부분을 쓰고 5번은 선택으로 답해 주세요)');
    out.push('');
    out.push('1) 가장 시급히 개선해야 할 문제 3가지와 근거');
    out.push('   - 각 문제마다 위 자료의 숫자(진단 문항 점수, 장부·원가·마진·채널 수치)를 그대로 인용하고, 왜 그 숫자가 문제인지 설명');
    out.push('   - 줄일 수 있는 비용이나 늘릴 수 있는 이익이 있으면 금액으로 계산해 제시');
    out.push('2) 비용·원가·마진 병목의 원인과 해결책');
    out.push('   - 상위 지출 항목의 비중, 미확인 원가, 상품화율 손실, 판매비(배송·수수료·포장) 비중을 근거로 원인과 실행안 제시');
    out.push('   - 증빙 없는 지출 비율과 면세·과세 매출 구성을 근거로, 세금·증빙에서 새는 부분도 집어 줌');
    out.push('3) 판매채널·가격 재조정 제안');
    out.push('   - 채널별 1개당 이익·시간당 이익 격차를 근거로 늘릴 채널, 줄일 채널, 상품별 가격 조정안을 제시');
    out.push('4) 당장 30일 실천 계획');
    out.push('   - 1주차~4주차로 나누어 실행 항목·담당·확인할 숫자를 표로 정리');
    out.push('5) 추가로 확인해야 할 자료 (선택)');
    out.push('   - 위 자료에서 비어 있거나 미확인인 항목 중, 분석 정확도를 높이기 위해 먼저 채워야 할 것');
    out.push('');
    out.push('답변 형식: 각 항목마다 [근거 숫자] → [원인] → [실행안] 순서로 쓰고, 표와 목록을 섞어 농업인이 바로 실행할 수 있게 쉬운 말로 써 주세요. 칭찬이나 일반적인 조언으로 분량을 채우지 말고, 이 농장의 숫자에 맞춘 구체적인 내용을 써 주세요.');
    return out.join('\n');
  };

  FM.renderAI = function () {
    var text = FM.buildAIText();
    var info = infoLines();
    var completeness = [
      { label: '기본정보', ok: info.missing.length < 5 },
      { label: '경영진단', ok: !diagnosisBlock().missing },
      { label: '간편장부', ok: !ledgerBlock().missing },
      { label: '생산원가', ok: !costBlock().missing },
      { label: '판매 수익성', ok: !marginBlock().missing },
      { label: '판매채널 비교', ok: !channelBlock().missing }
    ];
    var doneCount = completeness.filter(function (c) { return c.ok; }).length;

    FM.byId('view').innerHTML =
      '<div class="card">' +
        '<h2 class="card-title">' + FM.icons.ai + ' AI 농장 경영분석</h2>' +
        '<p class="card-sub">지금까지 입력한 기본정보·진단·장부·원가·수익성·채널 자료를 하나의 문서로 묶고, 개선이 필요한 병목을 맨 앞에 정리해 드립니다. 복사해서 <strong>피클·ChatGPT·Gemini·클로드</strong> 등 여러 AI에 붙여 넣으면 서로 다른 관점의 경영 상담을 받을 수 있습니다.</p>' +
        '<div class="result-panel" style="margin-top:12px">' +
          '<h3>분석 자료 준비 상태 <span class="badge ' + (doneCount >= 4 ? 'green' : 'amber') + '">' + doneCount + ' / 6</span></h3>' +
          '<div class="chip-row">' + completeness.map(function (c) {
            return '<span class="chip ' + (c.ok ? 'on' : '') + '" style="cursor:default">' + (c.ok ? '✓ ' : '· ') + c.label + '</span>';
          }).join('') + '</div>' +
          (doneCount < 6 ? '<div class="note" style="margin-top:10px">자료가 없는 항목은 "정보 부족(추가 확인 필요)"으로 표시되어 AI가 함부로 지어내지 않도록 했습니다. 자료를 더 넣으면 분석이 더 정확해집니다.</div>' : '') +
        '</div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-primary" data-act="copy">AI 경영분석 자료 복사</button>' +
          '<button type="button" class="btn btn-ghost" data-act="download">텍스트 파일로 저장</button>' +
        '</div>' +
        '<div class="note">이 앱은 유료 AI API를 쓰지 않습니다. 복사한 글을 평소 쓰시는 AI 대화창에 붙여 넣기만 하면 됩니다. <strong>농장 이름·연락처 등 개인정보는 넣지 말고</strong> 숫자 중심으로 상담하세요.</div>' +
      '</div>' +
      '<div class="card section-gap">' +
        '<h3 class="card-title">분석 자료 미리 보기</h3>' +
        '<p class="card-sub">아래 글이 그대로 복사됩니다. 필요 없는 줄은 복사한 뒤 지워도 됩니다.</p>' +
        '<pre class="ai-text" id="ai-preview">' + FM.esc(text) + '</pre>' +
        '<div class="small muted" style="margin-top:8px">글자 수 ' + text.length.toLocaleString('ko-KR') + '자</div>' +
      '</div>' +
      '<div class="card section-gap">' +
        '<h3 class="card-title">이렇게 쓰세요</h3>' +
        '<ol style="margin:8px 0 0;padding-left:20px;font-size:15px;line-height:1.8">' +
          '<li>위의 <b>AI 경영분석 자료 복사</b> 버튼을 누릅니다.</li>' +
          '<li>피클·ChatGPT·Gemini·클로드 대화창에 붙여 넣습니다.</li>' +
          '<li>AI가 개선 문제 3가지와 근거, 비용·원가·마진 병목, 채널·가격 재조정, 30일 계획 순서로 분석해 줍니다.</li>' +
          '<li>그중 실행할 것을 골라 <b>나의 경영 개선계획</b>에 등록합니다.</li>' +
        '</ol>' +
      '</div>' +
      '<p class="floor-note">자료는 이 기기에서만 만들어지며, 복사 버튼을 누르기 전에는 외부로 나가지 않습니다.</p>';

    FM.byId('view').querySelector('[data-act="copy"]').addEventListener('click', function () {
      FM.copyText(text).then(function (ok) {
        if (ok) FM.toast('AI 경영분석 자료를 복사했습니다. AI 대화창에 붙여 넣으세요.');
        else FM.toast('복사하지 못했습니다. 미리 보기 글을 길게 눌러 직접 복사해 주세요.');
      });
    });
    FM.byId('view').querySelector('[data-act="download"]').addEventListener('click', function () {
      FM.download('AI농장경영분석자료_' + FM.todayISO() + '.txt', text, 'text/plain;charset=utf-8');
      FM.toast('텍스트 파일로 저장했습니다.');
    });
  };
})();
