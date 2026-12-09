/* 기준 자료: 분류, 자가진단 문항, 계산식, 실습용 데이터 */
window.FM = window.FM || {};

(function () {
  'use strict';

  FM.INCOME_CATS = ['농산물 판매', '가공상품 판매', '체험 및 서비스 수입', '기타 수입'];
  FM.EXPENSE_CATS = [
    '종자·종묘비', '비료·농약비', '농자재비', '인건비', '전기·수도·연료비',
    '농기계 및 시설비', '포장비', '택배비', '판매수수료', '광고비', '임차료', '기타 비용'
  ];
  FM.PAY_METHODS = ['현금', '계좌이체', '카드', '휴대폰 간편결제', '외상(나중에 결제)', '기타'];

  FM.CHANNEL_NAMES = [
    '농장 방문 직거래', '전화 및 문자 주문', '네이버 스마트스토어', '기타 온라인 쇼핑몰',
    '로컬푸드 직매장', '농산물 도매시장', '식당 및 업체 납품', '기타 판매채널'
  ];

  FM.CHANNEL_PRESET = {
    '농장 방문 직거래': { feeRate: 0, shipping: 0, packaging: 500, hours: 10 },
    '전화 및 문자 주문': { feeRate: 0, shipping: 3000, packaging: 600, hours: 25 },
    '네이버 스마트스토어': { feeRate: 5.6, shipping: 2800, packaging: 700, hours: 20 },
    '기타 온라인 쇼핑몰': { feeRate: 8, shipping: 3000, packaging: 700, hours: 30 },
    '로컬푸드 직매장': { feeRate: 12, shipping: 800, packaging: 400, hours: 6 },
    '농산물 도매시장': { feeRate: 7, shipping: 1200, packaging: 300, hours: 8 },
    '식당 및 업체 납품': { feeRate: 0, shipping: 1500, packaging: 300, hours: 14 },
    '기타 판매채널': { feeRate: 0, shipping: 0, packaging: 0, hours: 0 }
  };

  /* ---------- 자가진단 ---------- */
  FM.DIAG_AREAS = [
    {
      key: 'plan', name: '경영계획', short: '경영계획',
      questions: [
        { q: '올해 농장의 매출·소득 목표를 숫자로 정해 두고 있습니까?', action: '올해 매출 목표와 소득 목표를 숫자로 정해 종이에 붙여 두기' },
        { q: '작목별로 생산계획과 판매계획을 미리 세워 두십니까?', action: '주요 작목 1~2개의 생산량·출하시기·판매처 계획을 한 장으로 정리하기' },
        { q: '한 달 또는 한 해가 끝날 때 계획 대비 실제 경영성과를 점검하십니까?', action: '월말에 이 앱의 간편장부와 보고서로 계획 대비 실적 점검하기' }
      ],
      tips: [
        '목표는 "매출 1억 원"처럼 큰 숫자 하나보다 "딸기 직거래 40%"처럼 방법까지 함께 정하면 실행이 쉬워집니다.',
        '생산계획에는 수확 시기와 예상 물량을, 판매계획에는 판매처별 물량을 적어 두세요.',
        '매달 마지막 날 30분만 내어 이 앱의 "농장 경영 종합보고서"를 열어 계획과 실적을 비교해 보세요.'
      ]
    },
    {
      key: 'production', name: '생산관리', short: '생산관리',
      questions: [
        { q: '생산량과 출하량을 기록해 두십니까?', action: '수확·출하 때마다 생산량과 출하량을 간편장부나 수첩에 기록하기' },
        { q: '상품화율(수확한 것 중 실제로 팔 수 있는 비율)을 파악하고 관리하십니까?', action: '작기마다 총수확량과 판매 가능 수량을 적어 상품화율 계산해 보기' },
        { q: '생산비와 자재 재고를 기록하고 관리하십니까?', action: '비료·농약·포장재의 구입과 사용량을 기록하고 남은 재고 확인하기' }
      ],
      tips: [
        '생산량 기록은 하루 한 번, 수확이 끝난 뒤 5분이면 충분합니다.',
        '상품화율이 낮다면 선별 기준·수확 시기·저장 방법 중 어디서 손실이 나는지 확인해 보세요.',
        '이 앱의 "생산원가 계산"에서 총수확량과 판매 가능 수량을 넣으면 상품화율이 자동으로 나옵니다.'
      ]
    },
    {
      key: 'finance', name: '재무·회계 관리', short: '재무회계',
      questions: [
        { q: '수입과 지출을 빠짐없이 기록하십니까?', action: '오늘부터 수입·지출이 생길 때마다 간편장부에 바로 기록하기' },
        { q: '주요 상품의 생산원가를 계산해 알고 있습니까?', action: '주력 상품 1개의 생산원가를 이 앱으로 계산해 보기' },
        { q: '실제 이익과 현금 흐름(돈이 들어오고 나가는 시기)을 확인하고 관리하십니까?', action: '미수금·미지급금을 확인하고 월별 현금 흐름을 점검하기' }
      ],
      tips: [
        '영수증은 그날 바로 기록하는 것이 가장 정확합니다. 이 앱의 영수증 AI 분석 도우미를 활용해 보세요.',
        '생산원가는 "총수확량"이 아니라 "실제로 팔 수 있는 수량"으로 나누어야 정확합니다.',
        '수입이 있어도 돈이 들어오지 않았다면 미수금입니다. 장부의 입금 완료 여부를 꼭 표시하세요.'
      ]
    },
    {
      key: 'product', name: '상품 경쟁력', short: '상품경쟁력',
      questions: [
        { q: '우리 상품이 다른 농가 상품과 어떻게 다른지 설명할 수 있습니까?', action: '우리 상품만의 장점(맛·재배방법·신선도·포장) 3가지를 문장으로 적어 보기' },
        { q: '적정 판매가격을 원가를 기준으로 정하십니까?', action: '생산원가와 판매비를 더해 최소 판매가격을 정하고 가격표 만들기' },
        { q: '상품 구성(등급·규격·세트 등)과 품질 관리를 하고 있습니까?', action: '등급·규격별 상품 구성을 정하고 선별 기준을 문서로 만들기' }
      ],
      tips: [
        '장점은 형용사보다 숫자로 말할 때 힘이 있습니다. "당도 12브릭스 이상"처럼 적어 보세요.',
        '가격은 감으로 정하지 말고 생산원가 + 판매비 + 남길 이익으로 계산하세요.',
        '크기·모양이 다른 상품은 등급을 나누어 다른 가격과 판매처로 보내면 손실을 줄일 수 있습니다.'
      ]
    },
    {
      key: 'sales', name: '판매 및 판로 관리', short: '판로관리',
      questions: [
        { q: '두 가지 이상의 판매채널을 이용하고 있습니까?', action: '지금 쓰는 판매처를 적고, 하나 이상 새로운 판로를 시험해 보기' },
        { q: '판매채널별로 실제 수익성을 비교해 알고 있습니까?', action: '이 앱의 "판매채널별 비교"로 채널별 상품당 이익을 확인하기' },
        { q: '특정 거래처에 대한 의존도를 관리하고 있습니까?', action: '매출의 절반 이상이 한 거래처에 몰려 있지 않은지 확인하고 대안 찾기' }
      ],
      tips: [
        '판매채널은 많을수록 좋은 것이 아니라, 관리할 수 있는 만큼이 좋습니다.',
        '수수료가 낮아도 노동시간이 긴 채널은 실제로 남는 것이 적을 수 있습니다.',
        '거래처 의존도가 높다면 가격 협상에서 불리해집니다. 작은 거래처라도 두 곳 이상 확보하세요.'
      ]
    },
    {
      key: 'customer', name: '고객관리', short: '고객관리',
      questions: [
        { q: '단골고객을 파악하고 관리하고 있습니까?', action: '단골고객 명단(이름·연락처·자주 사는 상품)을 만들어 두기' },
        { q: '재구매를 높이기 위한 방법(안내 문자, 감사 인사 등)을 하고 있습니까?', action: '출하 시기에 맞춰 단골고객에게 안내 문자 보내기' },
        { q: '고객 문의와 불만에 정해진 방식으로 대응하고 있습니까?', action: '문의·불만 대응 원칙(답장 시간, 환불 기준)을 정해 두기' }
      ],
      tips: [
        '새 고객을 한 명 구하는 것보다 단골고객을 유지하는 것이 훨씬 쉽고 저렴합니다.',
        '수확 직전 "이번 주에 딸기가 나옵니다"라는 문자 한 통이 재구매를 만듭니다.',
        '불만이 들어오면 먼저 사과하고, 같은 일이 반복되지 않도록 기록해 두세요.'
      ]
    },
    {
      key: 'marketing', name: '마케팅', short: '마케팅',
      questions: [
        { q: '상품 사진과 홍보 콘텐츠를 꾸준히 만들고 있습니까?', action: '이번 달 안에 상품 사진 5장과 짧은 소개 글 만들기' },
        { q: '네이버 플레이스·블로그 등 온라인에서 우리 농장이 검색되도록 관리하고 있습니까?', action: '네이버 플레이스와 블로그에 농장 정보·사진·판매처 정리하기' },
        { q: '홍보와 판매의 성과를 확인하고 다음에 반영하십니까?', action: '홍보 후 주문이 몇 건 늘었는지 간단히 기록하고 다음 홍보에 반영하기' }
      ],
      tips: [
        '사진은 밝은 자연광에서, 상품이 화면의 절반 이상 차게 찍으면 좋습니다.',
        '검색 노출은 "지역 + 품목 + 체험"으로 검색했을 때 나오는지 직접 확인해 보세요.',
        '홍보는 많이 하는 것보다, 무엇이 효과가 있었는지 기록하는 것이 중요합니다.'
      ]
    },
    {
      key: 'digital', name: '디지털 및 AI 활용', short: '디지털AI',
      questions: [
        { q: '스마트폰·컴퓨터로 장부, 주문, 홍보 등에 디지털 도구를 활용하십니까?', action: '장부·주문·홍보 중 한 가지를 스마트폰 앱으로 옮겨 보기' },
        { q: 'AI(챗봇 등)를 활용해 업무를 줄이고 있습니까?', action: 'AI에게 상품 소개 글, 고객 안내 문자 초안을 부탁해 보기' },
        { q: 'AI로 경영자료를 분석해 의사결정에 활용하십니까?', action: '이 앱의 "AI 농장 경영분석 자료"를 복사해 AI에게 분석 요청하기' }
      ],
      tips: [
        'AI는 어려운 기술이 아니라 "일을 대신 시키는 도구"입니다. 질문을 구체적으로 할수록 답이 좋아집니다.',
        '이 앱의 "AI 경영분석"에서 자료를 복사해 피클·ChatGPT·Gemini·클로드에 붙여 넣으면 맞춤 상담을 받을 수 있습니다.',
        '농장 경영정보를 AI에 넣을 때는 이름·연락처 같은 개인정보는 빼고 숫자 중심으로 넣으세요.'
      ]
    }
  ];

  /* ---------- 빈 자료 구조 ---------- */
  FM.blankInfo = function () {
    return { farmName: '', region: '', crops: '', area: '', annualYield: '', products: '', channels: '', staff: '', goal: '', difficulty: '', updatedAt: '' };
  };

  FM.COST_FIELDS = [
    { key: 'seed', label: '종자·종묘비', ex: '예: 모종 3,000포기 450,000원' },
    { key: 'fertilizer', label: '비료비', ex: '예: 밑거름·웃거름 구입비' },
    { key: 'pesticide', label: '농약비', ex: '예: 방제 약제 구입비' },
    { key: 'materials', label: '농자재비', ex: '예: 비닐, 부직포, 지주대, 점적호스' },
    { key: 'hired', label: '고용노동비', ex: '예: 수확 작업 도우미 인건비' },
    { key: 'family', label: '가족노동비', ex: '예: 가족이 일한 만큼 계산한 비용 (선택)' },
    { key: 'machinery', label: '농기계 사용비·감가상각비', ex: '올해 기간에 해당하는 사용료·감가상각비' },
    { key: 'facility', label: '시설 사용비·감가상각비', ex: '하우스·저온창고의 이번 작기 배분액' },
    { key: 'rent', label: '임차료', ex: '예: 하우스·농지 임대료' },
    { key: 'utilities', label: '전기·수도·연료비', ex: '예: 난방유, 전기요금' },
    { key: 'other', label: '기타 생산비', ex: '예: 토양검사비, 운반비' }
  ];

  FM.blankCost = function () {
    var c = { id: '', product: '', season: '', unit: 'kg', selfHours: '', selfWage: '', totalYield: '', sellable: '', unknown: [], selfUnknown: false, memo: '', savedAt: '' };
    FM.COST_FIELDS.forEach(function (f) { c[f.key] = ''; });
    return c;
  };

  FM.blankMargin = function () {
    return {
      id: '', product: '', price: '', unitCost: '', packaging: '', shipping: '',
      feeRate: '', payFeeRate: '', feeIncluded: true, ad: '', discount: '', returnCost: '', other: '',
      qty: '', memo: '', savedAt: ''
    };
  };

  FM.blankChannelRow = function (name) {
    var p = FM.CHANNEL_PRESET[name] || {};
    return {
      name: name, price: '', cost: '', packaging: p.packaging === undefined ? '' : p.packaging,
      shipping: p.shipping === undefined ? '' : p.shipping, feeRate: p.feeRate === undefined ? '' : p.feeRate,
      ad: '', other: '', qty: '', hours: p.hours === undefined ? '' : p.hours
    };
  };

  FM.blankPlan = function () {
    return { id: '', task: '', goal: '', method: '', cost: '', start: '', due: '', status: '시작 전', result: '', kpi: '', updatedAt: '' };
  };

  /* ---------- 계산식 ---------- */
  FM.costCalc = function (c) {
    c = c || {};
    var unknown = c.unknown || [];
    var known = 0, sumAll = 0;
    FM.COST_FIELDS.forEach(function (f) {
      var v = FM.toNum(c[f.key]);
      sumAll += v;
      if (unknown.indexOf(f.key) === -1) known += v;
    });
    var selfLabor = c.selfUnknown ? 0 : FM.toNum(c.selfHours) * FM.toNum(c.selfWage);
    var totalKnown = known;
    var totalWithSelf = known + selfLabor;
    var sellable = FM.toNum(c.sellable);
    var totalYield = FM.toNum(c.totalYield);
    var perUnit = sellable > 0 ? totalWithSelf / sellable : null;
    var perUnitNoSelf = sellable > 0 ? (totalWithSelf - selfLabor) / sellable : null;
    var commercialRate = totalYield > 0 ? (sellable / totalYield) * 100 : null;
    var unknownCount = unknown.length + (c.selfUnknown ? 1 : 0);
    return {
      knownTotal: totalKnown, selfLabor: selfLabor, totalWithSelf: totalWithSelf,
      perUnit: perUnit, perUnitNoSelf: perUnitNoSelf, commercialRate: commercialRate,
      sellable: sellable, totalYield: totalYield, unknownCount: unknownCount, unknown: unknown,
      selfUnknown: !!c.selfUnknown
    };
  };

  FM.marginCalc = function (m) {
    m = m || {};
    var price = FM.toNum(m.price);
    var unitCost = FM.toNum(m.unitCost);
    var packaging = FM.toNum(m.packaging);
    var shipping = FM.toNum(m.shipping);
    var ad = FM.toNum(m.ad);
    var discount = FM.toNum(m.discount);
    var returnCost = FM.toNum(m.returnCost);
    var other = FM.toNum(m.other);
    var feeRate = FM.toNum(m.feeRate);
    var payFeeRate = m.feeIncluded ? 0 : FM.toNum(m.payFeeRate);
    var feeAmount = price * feeRate / 100;
    var payFeeAmount = price * payFeeRate / 100;
    var salesCost = packaging + shipping + ad + discount + returnCost + other + feeAmount + payFeeAmount;
    var totalCost = unitCost + salesCost;
    var profit = price - totalCost;
    var marginRate = price > 0 ? (profit / price) * 100 : null;
    var qty = FM.toNum(m.qty);
    return {
      price: price, unitCost: unitCost, feeAmount: feeAmount, payFeeAmount: payFeeAmount,
      salesCost: salesCost, totalCost: totalCost, profit: profit, marginRate: marginRate,
      qty: qty, revenue: price * qty, totalCostAll: totalCost * qty, totalProfit: profit * qty
    };
  };

  FM.channelCalc = function (row) {
    var price = FM.toNum(row.price);
    var cost = FM.toNum(row.cost) + FM.toNum(row.packaging) + FM.toNum(row.shipping) +
      FM.toNum(row.ad) + FM.toNum(row.other) + price * FM.toNum(row.feeRate) / 100;
    var profit = price - cost;
    var qty = FM.toNum(row.qty);
    return {
      price: price, cost: cost, profit: profit,
      marginRate: price > 0 ? (profit / price) * 100 : null,
      revenue: price * qty, totalProfit: profit * qty, qty: qty,
      hours: FM.toNum(row.hours)
    };
  };

  /* ---------- 장부 집계 ---------- */
  FM.ledgerFilter = function (entries, opt) {
    opt = opt || {};
    return (entries || []).filter(function (e) {
      if (opt.year && String(e.date || '').slice(0, 4) !== String(opt.year)) return false;
      if (opt.month && String(e.date || '').slice(0, 7) !== String(opt.month)) return false;
      if (opt.type && e.type !== opt.type) return false;
      if (opt.scope && e.scope !== opt.scope) return false;
      if (opt.category && e.category !== opt.category) return false;
      return true;
    });
  };

  FM.ledgerTotals = function (entries) {
    var income = 0, expense = 0, cashIn = 0, cashOut = 0, receivable = 0, payable = 0;
    (entries || []).forEach(function (e) {
      var amt = FM.toNum(e.amount);
      if (e.type === 'income') {
        income += amt;
        if (e.done) cashIn += amt; else receivable += amt;
      } else {
        expense += amt;
        if (e.done) cashOut += amt; else payable += amt;
      }
    });
    return { income: income, expense: expense, diff: income - expense, cashIn: cashIn, cashOut: cashOut, receivable: receivable, payable: payable };
  };

  FM.monthlySeries = function (entries, year) {
    var out = [];
    for (var m = 1; m <= 12; m++) out.push({ month: m, ym: year + '-' + FM.pad(m), income: 0, expense: 0 });
    (entries || []).forEach(function (e) {
      var d = String(e.date || '');
      if (d.slice(0, 4) !== String(year)) return;
      var mi = Number(d.slice(5, 7)) - 1;
      if (mi < 0 || mi > 11) return;
      if (e.type === 'income') out[mi].income += FM.toNum(e.amount);
      else out[mi].expense += FM.toNum(e.amount);
    });
    return out;
  };

  FM.expenseByCategory = function (entries) {
    var map = {};
    (entries || []).forEach(function (e) {
      if (e.type !== 'expense') return;
      var k = e.category || '기타 비용';
      map[k] = (map[k] || 0) + FM.toNum(e.amount);
    });
    var rows = Object.keys(map).map(function (k) { return { category: k, amount: map[k] }; });
    rows.sort(function (a, b) { return b.amount - a.amount; });
    return rows;
  };

  /* ---------- 최근 상태 요약 ---------- */
  FM.latestDiagnosis = function () {
    var list = FM.load('diagnosis', []) || [];
    if (!list.length) return null;
    return list.slice().sort(function (a, b) { return String(a.date) < String(b.date) ? 1 : -1; })[0];
  };

  FM.monthSummary = function (ym) {
    var entries = FM.ledgerFilter(FM.load('ledger', []) || [], { month: ym, scope: 'farm' });
    return FM.ledgerTotals(entries);
  };

  FM.activePlans = function () {
    return (FM.load('plans', []) || []).filter(function (p) { return p.status === '진행 중' || p.status === '시작 전'; });
  };

  FM.planStatuses = ['시작 전', '진행 중', '완료', '보류'];
  FM.plannedStatusBadge = function (s) {
    if (s === '완료') return 'green';
    if (s === '진행 중') return 'blue';
    if (s === '보류') return 'amber';
    return 'gray';
  };

  /* ---------- 실습용 데이터 ---------- */
  FM.demoData = function () {
    var info = {
      farmName: '햇살드림 농장',
      region: '전라남도 여수시 돌산읍',
      crops: '딸기(설향), 방울토마토',
      area: '하우스 1,200평 (4동)',
      annualYield: '딸기 9,000kg, 방울토마토 12,000kg',
      products: '딸기 500g·1kg 박스, 방울토마토 1kg·2kg 박스',
      channels: '농장 직거래, 네이버 스마트스토어, 로컬푸드 직매장',
      staff: '대표 1명, 배우자 1명, 수확기 작업도우미 2명',
      goal: '올해 매출 1억 2천만 원, 딸기 직거래 비중 40%',
      difficulty: '출하 시기별 판매가격 변동이 커서 수익을 예측하기 어렵습니다. 온라인 판매를 늘리고 싶지만 사진·글 만드는 시간이 부족합니다.',
      updatedAt: '2026-11-18 09:20'
    };

    var diagAnswers = [
      '3', '3', '2',
      '4', '3', '3',
      '3', '2', '2',
      '4', '3', '3',
      '4', '2', '2',
      '4', '3', '3',
      '2', '3', '2',
      '2', '1', '1'
    ];
    var diag = [{
      id: 'demo-diag-1',
      date: '2026-11-20 20:15',
      answers: diagAnswers,
      scores: FM.diagScores(diagAnswers),
      memo: '실습용 첫 진단'
    }];

    var ledger = [
      { id: 'demo-l1', date: '2026-11-06', type: 'income', vendor: '스마트스토어 정산', desc: '딸기 1kg 20박스 판매', amount: 292000, category: '농산물 판매', method: '계좌이체', done: true, scope: 'farm', memo: '', taxType: 'exempt', receipt: '' },
      { id: 'demo-l2', date: '2026-11-06', type: 'expense', vendor: '농협경제지주', desc: '비료 20포 구입', amount: 168000, category: '비료·농약비', method: '카드', done: true, scope: 'farm', memo: '', taxType: '', receipt: 'yes' },
      { id: 'demo-l3', date: '2026-11-10', type: 'income', vendor: '로컬푸드 직매장', desc: '10월 정산금', amount: 1240000, category: '농산물 판매', method: '계좌이체', done: true, scope: 'farm', memo: '', taxType: 'exempt', receipt: '' },
      { id: 'demo-l4', date: '2026-11-12', type: 'expense', vendor: '하우스포장', desc: '포장 박스 400개', amount: 240000, category: '포장비', method: '카드', done: true, scope: 'farm', memo: '', taxType: '', receipt: 'yes' },
      { id: 'demo-l5', date: '2026-11-15', type: 'expense', vendor: '김정순 외 1명', desc: '수확 작업 도우미 인건비', amount: 900000, category: '인건비', method: '계좌이체', done: true, scope: 'farm', memo: '', taxType: '', receipt: 'no' },
      { id: 'demo-l6', date: '2026-11-20', type: 'expense', vendor: '한국전력', desc: '11월 전기요금', amount: 186000, category: '전기·수도·연료비', method: '계좌이체', done: true, scope: 'farm', memo: '', taxType: '', receipt: 'yes' },
      { id: 'demo-l7', date: '2026-11-22', type: 'income', vendor: '농장 직거래', desc: '현장 판매 15건', amount: 450000, category: '농산물 판매', method: '현금', done: true, scope: 'farm', memo: '', taxType: 'exempt', receipt: '' },
      { id: 'demo-l8', date: '2026-11-25', type: 'expense', vendor: '진주 도매시장', desc: '방울토마토 출하 운반비', amount: 120000, category: '기타 비용', method: '현금', done: true, scope: 'farm', memo: '', taxType: '', receipt: 'no' },
      { id: 'demo-l9', date: '2026-11-28', type: 'expense', vendor: '병원', desc: '개인 병원비', amount: 60000, category: '기타 비용', method: '카드', done: true, scope: 'personal', memo: '개인생활 비용', taxType: '', receipt: 'yes' },
      { id: 'demo-l10', date: '2026-12-01', type: 'expense', vendor: '김정순 외 1명', desc: '12월 첫째 주 인건비', amount: 450000, category: '인건비', method: '계좌이체', done: true, scope: 'farm', memo: '', taxType: '', receipt: 'no' },
      { id: 'demo-l11', date: '2026-12-02', type: 'income', vendor: '스마트스토어 정산', desc: '딸기 1kg 45박스 판매', amount: 657000, category: '농산물 판매', method: '계좌이체', done: true, scope: 'farm', memo: '', taxType: 'exempt', receipt: '' },
      { id: 'demo-l12', date: '2026-12-03', type: 'income', vendor: '로컬푸드 직매장', desc: '11월 정산금', amount: 986000, category: '농산물 판매', method: '계좌이체', done: true, scope: 'farm', memo: '', taxType: 'exempt', receipt: '' },
      { id: 'demo-l13', date: '2026-12-04', type: 'income', vendor: '여수 식당 (한울)', desc: '방울토마토 1kg 30박스 납품', amount: 540000, category: '농산물 판매', method: '외상(나중에 결제)', done: false, scope: 'farm', memo: '12월 10일 입금 예정', taxType: 'exempt', receipt: '' },
      { id: 'demo-l14', date: '2026-12-05', type: 'expense', vendor: '농협경제지주', desc: '농약 3종 구입', amount: 320000, category: '비료·농약비', method: '카드', done: true, scope: 'farm', memo: '', taxType: '', receipt: 'yes' },
      { id: 'demo-l15', date: '2026-12-05', type: 'expense', vendor: '우체국택배', desc: '12월 첫째 주 택배비', amount: 86000, category: '택배비', method: '카드', done: true, scope: 'farm', memo: '', taxType: '', receipt: 'yes' },
      { id: 'demo-l16', date: '2026-12-06', type: 'expense', vendor: '하우스포장', desc: '1kg 박스 300개', amount: 210000, category: '포장비', method: '외상(나중에 결제)', done: false, scope: 'farm', memo: '12월 15일 결제 예정', taxType: '', receipt: 'no' },
      { id: 'demo-l17', date: '2026-12-06', type: 'income', vendor: '농장 직거래', desc: '딸기잼 200개 판매(가공품)', amount: 600000, category: '가공상품 판매', method: '현금', done: true, scope: 'farm', memo: '가공품이라 과세 매출', taxType: 'taxable', receipt: '' }
    ];

    var costs = [
      {
        id: 'demo-c1', product: '딸기(설향) 1kg 박스', season: '2026년 겨울작기 (11월~2027년 3월)', unit: 'kg',
        seed: '1200000', fertilizer: '900000', pesticide: '700000', materials: '1600000',
        hired: '7600000', family: '', machinery: '1500000', facility: '2100000',
        rent: '2400000', utilities: '1300000', other: '600000',
        selfHours: '900', selfWage: '12000', selfUnknown: false,
        totalYield: '9000', sellable: '8100', unknown: ['family'], memo: '실습용 예시', savedAt: '2026-11-21 10:10'
      },
      {
        id: 'demo-c2', product: '방울토마토 1kg 박스', season: '2026년 봄작기 (3월~7월)', unit: 'kg',
        seed: '800000', fertilizer: '600000', pesticide: '450000', materials: '900000',
        hired: '3200000', family: '', machinery: '900000', facility: '1500000',
        rent: '1200000', utilities: '700000', other: '300000',
        selfHours: '520', selfWage: '12000', selfUnknown: false,
        totalYield: '12000', sellable: '10800', unknown: [], memo: '실습용 예시', savedAt: '2026-11-21 10:20'
      }
    ];

    var margins = [
      {
        id: 'demo-m1', product: '딸기(설향) 1kg 박스', price: '15900', unitCost: '3790',
        packaging: '700', shipping: '2800', feeRate: '5.6', payFeeRate: '', feeIncluded: true,
        ad: '1200', discount: '500', returnCost: '300', other: '0', qty: '120',
        memo: '스마트스토어 기준', savedAt: '2026-11-21 10:30'
      },
      {
        id: 'demo-m2', product: '방울토마토 1kg 박스', price: '6900', unitCost: '1555',
        packaging: '600', shipping: '2800', feeRate: '5.6', payFeeRate: '', feeIncluded: true,
        ad: '400', discount: '0', returnCost: '200', other: '0', qty: '80',
        memo: '스마트스토어 기준', savedAt: '2026-11-21 10:35'
      }
    ];

    var channels = {
      product: '딸기(설향) 1kg 박스',
      rows: [
        { name: '농장 방문 직거래', price: '16000', cost: '3790', packaging: '500', shipping: '0', feeRate: '0', ad: '0', other: '200', qty: '40', hours: '12' },
        { name: '전화 및 문자 주문', price: '15500', cost: '3790', packaging: '600', shipping: '3000', feeRate: '0', ad: '0', other: '300', qty: '25', hours: '20' },
        { name: '네이버 스마트스토어', price: '15900', cost: '3790', packaging: '700', shipping: '2800', feeRate: '5.6', ad: '1200', other: '300', qty: '120', hours: '25' },
        { name: '기타 온라인 쇼핑몰', price: '14900', cost: '3790', packaging: '700', shipping: '3000', feeRate: '8', ad: '1500', other: '300', qty: '30', hours: '18' },
        { name: '로컬푸드 직매장', price: '13300', cost: '3790', packaging: '400', shipping: '800', feeRate: '12', ad: '0', other: '200', qty: '60', hours: '8' },
        { name: '농산물 도매시장', price: '9400', cost: '3790', packaging: '300', shipping: '1200', feeRate: '7', ad: '0', other: '200', qty: '80', hours: '10' },
        { name: '식당 및 업체 납품', price: '12000', cost: '3790', packaging: '300', shipping: '1500', feeRate: '0', ad: '0', other: '0', qty: '50', hours: '14' },
        { name: '기타 판매채널', price: '', cost: '', packaging: '', shipping: '', feeRate: '', ad: '', other: '', qty: '', hours: '' }
      ]
    };

    var sim = {
      product: '딸기(설향) 1kg 박스',
      price: '15900', cost: '3790', packaging: '700', shipping: '2800', feeRate: '5.6', ad: '1200', qty: '120',
      newPrice: '16900', newCost: '3790', newPackaging: '700', newShipping: '2800', newFeeRate: '5.6', newAd: '800', newQty: '110',
      memo: '가격 1,000원 인상 + 광고비 400원 절감, 판매량 10박스 감소 가정'
    };

    var plans = [
      {
        id: 'demo-p1', task: '스마트스토어 상품 사진 다시 찍기', goal: '대표 상품 5종 사진 교체',
        method: '오전 자연광에서 흰 배경으로 촬영하고, 대표 사진을 첫 장으로 변경',
        cost: '0', start: '2026-12-08', due: '2026-12-14', status: '시작 전',
        result: '', kpi: '상품 클릭률, 주문 건수', updatedAt: '2026-12-05 21:00'
      },
      {
        id: 'demo-p2', task: '단골고객 안내 문자 보내기', goal: '단골고객 30명에게 출하 안내',
        method: '출하 하루 전 단골고객 명단으로 문자 발송, 주문 링크 포함',
        cost: '9000', start: '2026-12-01', due: '2026-12-31', status: '진행 중',
        result: '12월 첫째 주 안내 문자 30건 발송, 주문 7건 발생', kpi: '재구매 건수', updatedAt: '2026-12-06 19:30'
      },
      {
        id: 'demo-p3', task: '생산원가 다시 계산하기', goal: '딸기·방울토마토 원가 최신화',
        method: '이 앱의 생산원가 계산에서 상품화 수량 기준으로 다시 계산',
        cost: '0', start: '2026-11-20', due: '2026-11-30', status: '완료',
        result: '딸기 1kg당 3,790원으로 확인, 스마트스토어 판매가 적정성 점검', kpi: '상품당 이익', updatedAt: '2026-11-30 18:00'
      }
    ];

    var checklist = {
      weekly: {},
      monthly: {}
    };
    checklist.weekly[FM.thisWeekKey()] = [true, true, false, false];

    return {
      info: info,
      diagnosis: diag,
      ledger: ledger,
      costs: costs,
      margins: margins,
      channels: channels,
      sim: sim,
      plans: plans,
      checklist: checklist
    };
  };

  /* ---------- 진단 점수 ---------- */
  FM.diagScores = function (answers) {
    var areas = FM.DIAG_AREAS.map(function (area, ai) {
      var vals = [];
      var questions = [];
      area.questions.forEach(function (q, qi) {
        var idx = ai * 3 + qi;
        var v = answers[idx];
        var scored = (v === '1' || v === '2' || v === '3' || v === '4' || v === '5');
        questions.push({ idx: idx, value: v, scored: scored });
        if (scored) vals.push(Number(v));
      });
      var avg = vals.length ? FM.sum(vals) / vals.length : null;
      return {
        key: area.key, name: area.name, short: area.short,
        avg: avg, score: avg === null ? null : Math.round(avg * 20),
        questions: questions, answered: vals.length
      };
    });
    var allVals = [];
    areas.forEach(function (a) { a.questions.forEach(function (q) { if (q.scored) allVals.push(Number(q.value)); }); });
    var overallAvg = allVals.length ? FM.sum(allVals) / allVals.length : null;
    var excluded = 0, unknownCount = 0, unanswered = 0;
    (answers || []).forEach(function (v) {
      if (v === 'unknown') unknownCount++;
      else if (v === 'na') excluded++;
      else if (!v) unanswered++;
    });
    var missing = 24 - (answers || []).filter(function (v) { return !!v; }).length;
    return {
      overall: overallAvg === null ? null : Math.round(overallAvg * 20),
      overallAvg: overallAvg,
      areas: areas,
      scoredCount: allVals.length,
      unknown: unknownCount,
      excluded: excluded,
      unanswered: unanswered,
      missing: missing
    };
  };
})();
