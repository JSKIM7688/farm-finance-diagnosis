/* 메인 화면 */
window.FM = window.FM || {};

(function () {
  'use strict';

  FM.icons = {
    farm: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg>',
    diagnosis: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3.5h6"/><path d="m8.5 11 2 2 4-4"/><path d="M8.5 17h7"/></svg>',
    ledger: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v20H7.5A2.5 2.5 0 0 1 5 19.5z"/><path d="M5 17.5h14"/><path d="M9 7h6"/><path d="M9 11h6"/></svg>',
    cost: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="2.5" width="16" height="19" rx="2"/><path d="M8 7h8"/><path d="M8 11h2M12 11h2M16 11h.5"/><path d="M8 15h2M12 15h2M16 15h.5"/><path d="M8 19h6"/></svg>',
    margin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17.5 9 10l4 4 7-9"/><path d="M15 5h5v5"/></svg>',
    channel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/></svg>',
    sim: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17c3-6 6-9 9-7s4 5 9-3"/><path d="M17 7h4v4"/><circle cx="6" cy="19" r="1.2"/></svg>',
    ai: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3.2"/></svg>',
    plan: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/><path d="m8.5 14.5 1.8 1.8 3.4-3.6"/></svg>',
    report: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2.5h8l5 5v14H6z"/><path d="M14 2.5v5h5"/><path d="M9 13h7M9 17h7"/></svg>',
    data: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="5.5" rx="7" ry="3"/><path d="M5 5.5v13c0 1.7 3.1 3 7 3s7-1.3 7-3v-13"/><path d="M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/></svg>'
  };

  FM.MENU = [
    { route: 'info', label: '농장 기본정보', icon: 'farm' },
    { route: 'diagnosis', label: '농장 경영진단', icon: 'diagnosis' },
    { route: 'ledger', label: '간편장부 · 재무회계', icon: 'ledger' },
    { route: 'cost', label: '생산원가 계산', icon: 'cost' },
    { route: 'margin', label: '판매 수익 계산', icon: 'margin' },
    { route: 'channels', label: '판매채널 비교', icon: 'channel' },
    { route: 'sim', label: '수익 시뮬레이션', icon: 'sim' },
    { route: 'ai', label: 'AI 경영분석', icon: 'ai' },
    { route: 'plan', label: '경영 개선계획', icon: 'plan' },
    { route: 'report', label: '경영 종합보고서', icon: 'report' }
  ];

  FM.renderHome = function () {
    var ym = FM.thisMonth();
    var summary = FM.monthSummary(ym);
    var diag = FM.latestDiagnosis();
    var margins = FM.load('margins', []) || [];
    var plans = FM.activePlans();

    var diagValue = diag && diag.scores && diag.scores.overall !== null && diag.scores.overall !== undefined
      ? diag.scores.overall + '점'
      : '자료 없음';
    var diagSub = diag ? '진단일 ' + String(diag.date).slice(0, 10) : '경영진단을 해 보세요';

    var diffClass = summary.diff < 0 ? 'minus' : '';
    var diffText = summary.income === 0 && summary.expense === 0 ? '자료 없음' : FM.won(summary.diff);

    var repMargin = null;
    if (margins.length) {
      var sorted = FM.sortByDateDesc(margins, 'savedAt');
      repMargin = sorted[0];
    }
    var repCalc = repMargin ? FM.marginCalc(repMargin) : null;
    var repText = repCalc ? (repCalc.profit >= 0 ? '+' : '') + FM.won(repCalc.profit) : '자료 없음';
    var repSub = repMargin ? repMargin.product + ' 1개 기준' : '판매 수익을 계산해 보세요';

    var planText = plans.length ? plans.length + '건' : '자료 없음';
    var planSub = plans.length ? plans[0].task : '개선과제를 등록해 보세요';

    var html =
      '<section class="hero">' +
        '<h1>🌱 AI 농장 경영관리 도우미</h1>' +
        '<p>우리 농장의 경영을 한눈에</p>' +
      '</section>' +

      '<div class="summary-wrap">' +
        '<p class="summary-label">' + (FM.mode() === 'demo' ? '실습용 가상 농장의 화면 예시' : FM.esc(FM.monthLabel(ym)) + ' 현황 · 입력한 자료 기준') + '</p>' +
        '<div class="summary-grid">' +
          '<div class="summary-cell"><div class="k">최근 경영진단 점수</div><div class="v' + (diagValue === '자료 없음' ? ' none' : '') + '">' + FM.esc(diagValue) + '</div><div class="s">' + FM.esc(diagSub) + '</div></div>' +
          '<div class="summary-cell"><div class="k">이번 달 수입</div><div class="v' + (summary.income === 0 ? ' none' : '') + '">' + (summary.income === 0 ? '자료 없음' : FM.won(summary.income)) + '</div><div class="s">농장 운영 기준</div></div>' +
          '<div class="summary-cell"><div class="k">이번 달 지출</div><div class="v' + (summary.expense === 0 ? ' none' : '') + '">' + (summary.expense === 0 ? '자료 없음' : FM.won(summary.expense)) + '</div><div class="s">농장 운영 기준</div></div>' +
          '<div class="summary-cell"><div class="k">수입·지출 차액</div><div class="v ' + diffClass + (diffText === '자료 없음' ? ' none' : '') + '">' + FM.esc(diffText) + '</div><div class="s">회계상 순이익이 아닙니다</div></div>' +
        '</div>' +
        '<div class="mini-summary">' +
          '<div class="summary-cell"><div class="k">대표 상품 계산 이익</div><div class="v' + (repCalc ? (repCalc.profit < 0 ? ' minus' : '') : ' none') + '">' + FM.esc(repText) + '</div><div class="s">' + FM.esc(repSub) + '</div></div>' +
          '<div class="summary-cell"><div class="k">진행 중인 개선과제</div><div class="v' + (plans.length ? '' : ' none') + '">' + FM.esc(planText) + '</div><div class="s">' + FM.esc(planSub) + '</div></div>' +
        '</div>' +
      '</div>' +

      '<nav class="menu-grid" aria-label="주요 메뉴">' +
        FM.MENU.map(function (m) {
          return '<a class="menu-btn" href="#/' + m.route + '">' + (FM.icons[m.icon] || '') + '<span>' + FM.esc(m.label) + '</span></a>';
        }).join('') +
      '</nav>' +

      '<div class="home-foot">' +
        '<div>입력한 자료는 이 기기의 브라우저에만 저장되며 외부로 전송되지 않습니다.</div>' +
        '<div class="links">' +
          '<button type="button" class="link-btn" data-act="load-demo">실습용 데이터 불러오기</button>' +
          '<span aria-hidden="true">·</span>' +
          '<button type="button" class="link-btn" data-act="go-data">데이터 관리(백업·CSV)</button>' +
        '</div>' +
      '</div>';

    var view = FM.byId('view');
    view.innerHTML = html;
    view.querySelector('[data-act="load-demo"]').addEventListener('click', function () { FM.loadDemoData(); });
    view.querySelector('[data-act="go-data"]').addEventListener('click', function () { location.hash = '#/data'; });
  };
})();
