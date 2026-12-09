/* 3. 농장 간편장부 */
window.FM = window.FM || {};

(function () {
  'use strict';

  var S = null;
  function state() {
    if (!S) {
      S = {
        year: FM.thisYear(),
        month: FM.thisMonth(),
        type: '',
        scope: '',
        category: '',
        formOpen: false,
        editing: null,
        receiptRows: null
      };
    }
    return S;
  }

  function entries() { return FM.load('ledger', []) || []; }

  function saveEntries(list) { FM.store('ledger', list); }

  function catOptions(type, selected) {
    var cats = type === 'income' ? FM.INCOME_CATS : FM.EXPENSE_CATS;
    return cats.map(function (c) {
      return '<option value="' + FM.esc(c) + '"' + (c === selected ? ' selected' : '') + '>' + FM.esc(c) + '</option>';
    }).join('');
  }

  function yearsWithData() {
    var set = {};
    entries().forEach(function (e) { set[String(e.date || '').slice(0, 4)] = 1; });
    set[FM.thisYear()] = 1;
    return Object.keys(set).filter(Boolean).sort().reverse();
  }

  function filtered() {
    var s = state();
    return FM.ledgerFilter(entries(), {
      year: s.year || '',
      month: s.month || '',
      type: s.type || '',
      scope: s.scope || '',
      category: s.category || ''
    });
  }

  function periodLabel() {
    var s = state();
    if (s.month) return FM.monthLabel(s.month);
    return s.year + '년 전체';
  }

  /* ---------- 화면 ---------- */
  FM.renderLedger = function () {
    var s = state();
    var all = entries();
    var thisMonth = FM.monthSummary(FM.thisMonth());
    var thisList = FM.ledgerFilter(all, { month: FM.thisMonth(), scope: 'farm' });
    var thisTax = FM.taxSplit(thisList);
    var thisReceipt = FM.receiptCheck(thisList);
    var list = filtered();
    var totals = FM.ledgerTotals(list);
    var years = yearsWithData();

    var taxNote = '';
    if (thisTax.taxable > 0) {
      taxNote += '<div class="note">이번 달 <b>과세 매출 ' + FM.won(thisTax.taxable) + '</b>이 있습니다. 가공품·체험 매출은 부가세 신고 때 필요하니 매출 구분을 계속 남겨 주세요. (밭에서 난 원물을 그대로 판 면세 매출에는 부가세가 없습니다.)</div>';
    }
    var receiptNote = '';
    if (thisReceipt.missing > 0) {
      var receiptStrong = thisReceipt.missingPct !== null && thisReceipt.missingPct >= 20;
      receiptNote += '<div class="note ' + (receiptStrong ? 'warn' : '') + '">증빙 없는 지출이 <b>' + FM.won(thisReceipt.missing) +
        (thisReceipt.missingPct === null ? '' : ' (' + FM.pct(thisReceipt.missingPct) + ')') + '</b>입니다. ' +
        (receiptStrong
          ? '영수증이 없으면 비용으로 인정받지 못해 세금이 늘 수 있습니다. 현금으로 낸 비용은 현금영수증을, 거래처에는 계산서를 꼭 챙기세요.'
          : '지금은 비율이 높지 않지만, 현금으로 낸 비용은 현금영수증을 챙겨 두세요.') + '</div>';
    }

    var monthCards =
      '<div class="card">' +
        '<h2 class="card-title">' + FM.icons.ledger + ' <span>오늘의 수입·지출 기록 <span class="nb">(간편장부 · 재무회계)</span></span></h2>' +
        '<p class="card-sub">받은 돈과 쓴 돈을 그날그날 적으면, 이번 달 수입·지출과 남는 돈이 자동으로 계산됩니다.</p>' +
        '<div class="result-grid" style="margin-top:14px">' +
          '<div class="result-item"><div class="k">이번 달 수입</div><div class="v green">' + (thisMonth.income ? FM.won(thisMonth.income) : '자료 없음') + '</div></div>' +
          '<div class="result-item"><div class="k">이번 달 지출</div><div class="v red">' + (thisMonth.expense ? FM.won(thisMonth.expense) : '자료 없음') + '</div></div>' +
          '<div class="result-item wide"><div class="k">이번 달 수입·지출 차액</div><div class="v ' + (thisMonth.diff < 0 ? 'red' : 'green') + '">' + (thisMonth.income === 0 && thisMonth.expense === 0 ? '자료 없음' : FM.won(thisMonth.diff)) + '</div>' +
          '<div class="s">회계상 순이익이 아닙니다 · 농장 운영 기준(개인생활 비용 제외)</div></div>' +
          '<div class="result-item"><div class="k">이번 달 면세 매출(원물)</div><div class="v plain">' + (thisTax.exempt > 0 ? FM.won(thisTax.exempt) : '자료 없음') + '</div>' +
          '<div class="s">' + (thisTax.total > 0 ? FM.pct(thisTax.exemptPct) + ' · ' : '') + '부가세 없음</div></div>' +
          '<div class="result-item"><div class="k">이번 달 과세 매출(가공품·체험)</div><div class="v plain">' + (thisTax.taxable > 0 ? FM.won(thisTax.taxable) : '자료 없음') + '</div>' +
          '<div class="s">' + (thisTax.taxable > 0 ? FM.pct(thisTax.taxablePct) + ' · 부가세 신고 대상' : '과세 매출 없음') + '</div></div>' +
          '<div class="result-item wide"><div class="k">증빙 없는 지출 금액·비율</div><div class="v ' + (thisReceipt.missing > 0 ? 'red' : 'green') + '">' +
            (thisReceipt.total > 0 ? FM.won(thisReceipt.missing) + ' (' + FM.pct(thisReceipt.missingPct) + ')' : '자료 없음') + '</div>' +
            '<div class="s">영수증 없이 낸 지출 · 많으면 비용으로 인정받기 어렵습니다</div></div>' +
        '</div>' +
        taxNote + receiptNote +
        '<div class="note warn">수입과 지출의 차액을 <strong>농장 전체의 회계상 순이익이라고 단정할 수 없습니다.</strong> 이 장부는 경영관리용이며 공식 세무신고용 장부가 아닙니다. 세무 신고는 세무사·전문가와 상의해 주세요.</div>' +
      '</div>';

    var pnlCard = FM.miniPnlHTML();

    var cashFlow =
      '<div class="card section-gap">' +
        '<h3 class="card-title">현금 흐름과 받을 돈·줄 돈</h3>' +
        '<p class="card-sub">' + FM.esc(periodLabel()) + ' 기준 · 입금·지급 완료 여부를 반영합니다.</p>' +
        '<div class="result-grid" style="margin-top:12px">' +
          '<div class="result-item"><div class="k">실제 현금 유입</div><div class="v green">' + FM.won(totals.cashIn) + '</div><div class="s">입금 완료된 수입</div></div>' +
          '<div class="result-item"><div class="k">실제 현금 유출</div><div class="v red">' + FM.won(totals.cashOut) + '</div><div class="s">지급 완료된 지출</div></div>' +
          '<div class="result-item"><div class="k">아직 받지 못한 판매대금</div><div class="v plain">' + FM.won(totals.receivable) + '</div><div class="s">미수금 · 예: 받을 돈(외상으로 팔고 아직 못 받은 돈)</div></div>' +
          '<div class="result-item"><div class="k">아직 지급하지 않은 비용</div><div class="v plain">' + FM.won(totals.payable) + '</div><div class="s">미지급금 · 예: 갚을 돈(외상으로 사고 아직 안 낸 돈)</div></div>' +
        '</div>' +
      '</div>';

    var formCard = '<div id="ledger-form-wrap" class="' + (s.formOpen ? '' : 'hidden') + '">' + (s.formOpen ? ledgerFormHtml(s.editing) : '') + '</div>';

    var filters =
      '<div class="card section-gap">' +
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
          '<h3 class="card-title" style="flex:1">기록 목록</h3>' +
          '<button type="button" class="btn btn-primary btn-sm" data-act="add">＋ 기록 추가</button>' +
        '</div>' +
        '<div class="field-grid two" style="margin-top:14px">' +
          '<div class="field"><label for="flt-year">연도</label><select id="flt-year">' +
            years.map(function (y) { return '<option value="' + y + '"' + (y === s.year ? ' selected' : '') + '>' + y + '년</option>'; }).join('') +
          '</select></div>' +
          '<div class="field"><label for="flt-month">월</label><select id="flt-month">' +
            [['', '전체(1~12월)']].concat(Array.from({ length: 12 }, function (_, i) { var m = i + 1; return [FM.pad(m), m + '월']; })).map(function (o) {
              var val = o[0] === '' ? '' : s.year + '-' + o[0];
              var sel = o[0] === '' ? !s.month : s.month === val;
              return '<option value="' + o[0] + '"' + (sel ? ' selected' : '') + '>' + o[1] + '</option>';
            }).join('') +
          '</select></div>' +
          '<div class="field"><label for="flt-type">구분</label><select id="flt-type">' +
            '<option value="">전체</option><option value="income"' + (s.type === 'income' ? ' selected' : '') + '>수입</option><option value="expense"' + (s.type === 'expense' ? ' selected' : '') + '>지출</option>' +
          '</select></div>' +
          '<div class="field"><label for="flt-scope">농장·개인</label><select id="flt-scope">' +
            '<option value="">전체</option><option value="farm"' + (s.scope === 'farm' ? ' selected' : '') + '>농장 운영</option><option value="personal"' + (s.scope === 'personal' ? ' selected' : '') + '>개인생활</option>' +
          '</select></div>' +
        '</div>' +
        '<div style="margin-top:10px" class="small muted">' + FM.esc(periodLabel()) + ' · ' + list.length + '건 · 수입 ' + FM.won(totals.income) + ' · 지출 ' + FM.won(totals.expense) + ' · 차액 <b style="color:' + (totals.diff < 0 ? '#c0271f' : '#1f7a4a') + '">' + FM.won(totals.diff) + '</b></div>' +
        '<div class="list" id="ledger-list">' + (list.length ? list.map(logRowHtml).join('') : emptyHtml()) + '</div>' +
        '<div class="btn-row tight" style="margin-top:14px">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="csv">CSV로 내보내기</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="csv-all">전체 장부 CSV</button>' +
        '</div>' +
      '</div>';

    var agg = aggregationHtml();

    var receipt =
      '<details class="card section-gap">' +
        '<summary style="cursor:pointer;font-weight:800;font-size:17px;list-style:none">🤖 영수증·거래내역 AI 분석 도우미 <span class="muted small" style="font-weight:500">(눌러서 열기)</span></summary>' +
        '<p class="card-sub" style="margin-top:10px">영수증이나 거래내역 글자를 붙여 넣으면 날짜·금액·거래처·내용을 자동으로 뽑아 줍니다. <strong>반드시 날짜와 금액을 눈으로 확인한 뒤 저장</strong>해 주세요.</p>' +
        '<div class="field" style="margin-top:12px">' +
          '<label for="receipt-text">거래내역 붙여넣기</label>' +
          '<div class="desc">예) 2026-12-05 농협경제지주 비료 20포 168,000원 / 12/06 우체국택배 택배비 86,000원</div>' +
          '<textarea id="receipt-text" rows="5" placeholder="2026-12-05 농협경제지주 비료 20포 168,000원&#10;12/06 우체국택배 택배비 86,000원"></textarea>' +
        '</div>' +
        '<div class="btn-row tight"><button type="button" class="btn btn-soft" data-act="parse">내용 분석하기</button></div>' +
        '<div id="receipt-result"></div>' +
      '</details>';

    FM.byId('view').innerHTML =
      monthCards + cashFlow + pnlCard +
      '<div class="btn-row" style="margin-top:14px">' +
        '<button type="button" class="btn btn-primary" data-act="toggle-form">＋ 오늘 수입·지출 기록하기</button>' +
      '</div>' +
      formCard + filters + agg + receipt +
      '<p class="floor-note">입력한 장부는 이 기기의 브라우저에만 저장됩니다.</p>';

    wire();
  };

  function emptyHtml() {
    return '<div class="empty"><div class="big">🧾</div><p style="margin-top:6px">아직 기록이 없습니다.<br>‘＋ 기록 추가’로 첫 기록을 남겨 보세요.</p></div>';
  }

  function logRowHtml(e) {
    var isIn = e.type === 'income';
    return '<div class="list-item">' +
      '<div class="top">' +
        '<div style="min-width:0">' +
          '<div class="name">' + FM.esc(e.desc || e.category || '(내용 없음)') + '</div>' +
          '<div class="meta">' + FM.fmtDate(e.date) + ' · ' + FM.esc(e.category || '') + (e.vendor ? ' · ' + FM.esc(e.vendor) : '') + '</div>' +
          '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">' +
            '<span class="badge ' + (isIn ? 'green' : 'red') + '">' + (isIn ? '수입' : '지출') + '</span>' +
            (isIn ? '<span class="badge ' + (FM.entryTaxType(e) === 'taxable' ? 'amber' : 'gray') + '">' + (FM.entryTaxType(e) === 'taxable' ? '과세' : '면세') + '</span>' : '') +
            (!isIn && FM.entryReceipt(e) === 'no' ? '<span class="badge amber">증빙 없음</span>' : '') +
            (e.done ? '' : '<span class="badge amber">' + (isIn ? '미수금' : '미지급') + '</span>') +
            (e.scope === 'personal' ? '<span class="badge gray">개인생활</span>' : '') +
            (e.method ? '<span class="badge gray">' + FM.esc(e.method) + '</span>' : '') +
          '</div>' +
          (e.memo ? '<div class="meta">' + FM.esc(e.memo) + '</div>' : '') +
        '</div>' +
        '<div class="amount ' + (isIn ? 'in' : 'out') + '">' + (isIn ? '+' : '-') + FM.won(e.amount) + '</div>' +
      '</div>' +
      '<div class="actions">' +
        '<button type="button" class="btn btn-sm btn-ghost" data-edit="' + FM.esc(e.id) + '">수정</button>' +
        '<button type="button" class="btn btn-sm btn-danger" data-del="' + FM.esc(e.id) + '">삭제</button>' +
      '</div>' +
    '</div>';
  }

  /* ---------- 입력 폼 ---------- */
  function ledgerFormHtml(editing) {
    var d = editing || {
      date: FM.todayISO(), type: 'expense', vendor: '', desc: '', amount: '', category: FM.EXPENSE_CATS[0],
      method: '카드', done: true, scope: 'farm', memo: '', taxType: 'exempt', receipt: 'yes'
    };
    var draft = !editing ? FM.loadDraft('ledger') : null;
    if (draft && draft.data) d = Object.assign({}, d, draft.data);

    return '<div class="card" id="ledger-form">' +
      '<div style="display:flex;align-items:center;gap:10px">' +
        '<h3 class="card-title" style="flex:1">' + (editing ? '기록 수정' : '수입·지출 기록') + '</h3>' +
        '<button type="button" class="icon-btn" data-act="close-form">닫기 ✕</button>' +
      '</div>' +
      '<form id="ledger-form-el" novalidate style="margin-top:14px">' +
        '<div class="field">' +
          '<label>구분 <span class="req">*</span></label>' +
          '<div class="seg ' + (d.type === 'income' ? 'income' : 'expense') + '" id="seg-type">' +
            '<button type="button" data-type="income" class="' + (d.type === 'income' ? 'on' : '') + '">수입 (받은 돈)</button>' +
            '<button type="button" data-type="expense" class="' + (d.type === 'expense' ? 'on' : '') + '">지출 (쓴 돈)</button>' +
          '</div>' +
        '</div>' +
        '<div class="field" id="l-tax-wrap"' + (d.type === 'income' ? '' : ' style="display:none"') + '>' +
          '<label for="l-taxtype">매출 구분 <span class="req">*</span></label>' +
          '<div class="desc">밭에서 난 원물을 그대로 팔면 면세, 잼·체험처럼 만들거나 서비스하면 과세입니다.</div>' +
          '<select id="l-taxtype">' + FM.taxOptionsHTML(d.taxType || 'exempt') + '</select>' +
          '<div class="mini-help">예: 딸기·쌀처럼 그대로 파는 농산물 → 원물 판매(면세) / 딸기잼·체험 프로그램 → 가공품·체험(과세)</div>' +
        '</div>' +
        '<div class="field" id="l-receipt-wrap"' + (d.type === 'expense' ? '' : ' style="display:none"') + '>' +
          '<label for="l-receipt">증빙 챙김 <span class="req">*</span></label>' +
          '<div class="desc">카드·세금계산서·현금영수증이 있으면 나중에 비용으로 인정받기 쉽습니다.</div>' +
          '<select id="l-receipt">' + FM.receiptOptionsHTML(d.receipt || 'yes') + '</select>' +
          '<div class="mini-help">예: 카드로 낸 비료값 → 영수증 있음 / 현금으로 낸 운반비 → 영수증 없음(현금·계좌이체)</div>' +
        '</div>' +
        '<div class="field-grid two" style="margin-top:14px">' +
          '<div class="field" style="margin-top:0"><label for="l-date">거래일자 <span class="req">*</span></label>' +
            '<input type="date" id="l-date" value="' + FM.esc(d.date) + '">' +
            '<div class="field-error" id="err-date">거래일자를 골라 주세요.</div></div>' +
          '<div class="field" style="margin-top:0"><label for="l-amount">금액 <span class="req">*</span></label>' +
            '<div class="money-wrap"><input type="text" id="l-amount" data-money value="' + FM.esc(d.amount ? Number(d.amount).toLocaleString('ko-KR') : '') + '" placeholder="예: 168,000"></div>' +
            '<div class="field-error" id="err-amount">금액을 숫자로 적어 주세요.</div></div>' +
        '</div>' +
        '<div class="field"><label for="l-category">분류 <span class="req">*</span></label>' +
          '<div class="desc">돈이 들어온 곳이나 나간 곳에 가장 가까운 항목을 골라 주세요.</div>' +
          '<select id="l-category">' + catOptions(d.type, d.category) + '</select>' +
          '<div class="field-error" id="err-category">분류를 골라 주세요.</div></div>' +
        '<div class="field"><label for="l-vendor">거래처</label>' +
          '<div class="desc">돈을 주고받은 곳입니다. 없으면 비워 두세요.</div>' +
          '<input type="text" id="l-vendor" value="' + FM.esc(d.vendor || '') + '" placeholder="예: 농협경제지주"></div>' +
        '<div class="field"><label for="l-desc">거래내용</label>' +
          '<div class="desc">무엇을 사고팔았는지 간단히 적어 주세요.</div>' +
          '<input type="text" id="l-desc" value="' + FM.esc(d.desc || '') + '" placeholder="예: 비료 20포 구입"></div>' +
        '<div class="field-grid two" style="margin-top:14px">' +
          '<div class="field" style="margin-top:0"><label for="l-method">결제수단</label><select id="l-method">' +
            FM.PAY_METHODS.map(function (m) { return '<option' + (m === d.method ? ' selected' : '') + '>' + FM.esc(m) + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="field" style="margin-top:0"><label for="l-scope">농장·개인 구분</label><select id="l-scope">' +
            '<option value="farm"' + (d.scope !== 'personal' ? ' selected' : '') + '>농장 운영 비용·수입</option>' +
            '<option value="personal"' + (d.scope === 'personal' ? ' selected' : '') + '>개인생활 비용·수입</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="check-line"><input type="checkbox" id="l-done"' + (d.done ? ' checked' : '') + '><label for="l-done">입금(수입) 또는 지급(지출)이 이미 완료되었습니다</label></div>' +
        '<div class="field"><label for="l-memo">메모</label>' +
          '<input type="text" id="l-memo" value="' + FM.esc(d.memo || '') + '" placeholder="예: 12월 10일 입금 예정"></div>' +
        '<div class="draft-note" id="ledger-draft"></div>' +
        '<div class="btn-row">' +
          '<button type="submit" class="btn btn-primary">' + (editing ? '수정 저장' : '저장하기') + '</button>' +
          '<button type="button" class="btn btn-ghost" data-act="close-form">취소</button>' +
        '</div>' +
      '</form>' +
    '</div>';
  }

  /* ---------- 집계 ---------- */
  function aggScopeEntries() {
    var s = state();
    var want = s.scope === 'personal' ? 'personal' : 'farm';
    return entries().filter(function (e) { return e.scope === want; });
  }

  function aggregationHtml() {
    var s = state();
    var list = filtered();
    var scoped = aggScopeEntries();
    var series = FM.monthlySeries(scoped, s.year);
    var maxV = 1;
    series.forEach(function (m) { maxV = Math.max(maxV, m.income, m.expense); });
    var chart =
      '<div class="chart-card">' +
        '<h4>' + s.year + '년 월별 수입·지출 변화</h4>' +
        '<div class="chart-legend"><span><i style="background:#248a54"></i>수입</span><span><i style="background:#d98c8c"></i>지출</span></div>' +
        '<svg viewBox="0 0 340 170" style="width:100%;height:auto;margin-top:6px" role="img" aria-label="월별 수입 지출 막대 그래프">' +
          '<line x1="30" y1="140" x2="334" y2="140" stroke="#dfe9e2" stroke-width="1"/>' +
          series.map(function (m, i) {
            var x = 34 + i * 25;
            var hIn = Math.max(0, (m.income / maxV) * 110);
            var hOut = Math.max(0, (m.expense / maxV) * 110);
            var bars = '';
            if (m.income > 0) bars += '<rect x="' + x + '" y="' + (140 - hIn) + '" width="9" height="' + hIn + '" fill="#248a54" rx="2"/>';
            if (m.expense > 0) bars += '<rect x="' + (x + 10) + '" y="' + (140 - hOut) + '" width="9" height="' + hOut + '" fill="#d98c8c" rx="2"/>';
            return bars + '<text x="' + (x + 10) + '" y="' + 154 + '" font-size="9.5" text-anchor="middle" fill="#5f6f66">' + m.month + '</text>';
          }).join('') +
          '<text x="4" y="12" font-size="9" fill="#8a9690">최대 ' + FM.num(maxV) + '원</text>' +
        '</svg>' +
      '</div>';

    var cats = FM.expenseByCategory(FM.ledgerFilter(scoped, { year: s.year, month: s.month, type: s.type }));
    var catTotal = FM.sum(cats, function (c) { return c.amount; });
    var catBars = cats.length
      ? '<div class="bars">' + cats.map(function (c) {
          var pct = catTotal > 0 ? (c.amount / catTotal) * 100 : 0;
          return '<div class="bar-row"><span class="lab">' + FM.esc(c.category) + '</span>' +
            '<span class="bar-track"><span class="bar-fill" style="width:' + pct.toFixed(1) + '%"></span></span>' +
            '<span class="val">' + FM.won(c.amount) + '</span></div>';
        }).join('') + '</div>'
      : '<p class="muted small">이 기간에 기록된 지출이 없습니다.</p>';

    // 일별
    var daily = {};
    list.forEach(function (e) {
      var d = String(e.date || '');
      if (!daily[d]) daily[d] = { income: 0, expense: 0 };
      if (e.type === 'income') daily[d].income += FM.toNum(e.amount);
      else daily[d].expense += FM.toNum(e.amount);
    });
    var dayKeys = Object.keys(daily).sort().reverse();

    // 연도별
    var yearMap = {};
    scoped.forEach(function (e) {
      var y = String(e.date || '').slice(0, 4);
      if (!yearMap[y]) yearMap[y] = { income: 0, expense: 0 };
      if (e.type === 'income') yearMap[y].income += FM.toNum(e.amount);
      else yearMap[y].expense += FM.toNum(e.amount);
    });
    var yearKeys = Object.keys(yearMap).sort().reverse();

    return '<div class="card section-gap">' +
      '<h3 class="card-title">📊 자동 집계</h3>' +
      '<p class="card-sub">' + FM.esc(periodLabel()) + (s.scope === 'personal' ? ' · 개인생활 기준' : ' · 농장 운영 기준(개인생활 제외)') + '입니다.</p>' +
      chart +
      '<div class="chart-card"><h4>비용 항목별 지출금액과 비중</h4>' + catBars +
        (catTotal > 0 ? '<div class="small muted" style="margin-top:8px">지출 합계 ' + FM.won(catTotal) + '</div>' : '') +
      '</div>' +
      (dayKeys.length ? '<div class="chart-card"><h4>일별 수입·지출</h4><div class="table-scroll" style="max-height:300px;overflow-y:auto"><table class="data"><thead><tr><th>날짜</th><th class="num">수입</th><th class="num">지출</th><th class="num">차액</th></tr></thead><tbody>' +
        dayKeys.map(function (d) {
          var v = daily[d];
          return '<tr><td>' + FM.fmtDateShort(d) + ' (' + FM.weekday(d) + ')</td><td class="num">' + (v.income ? FM.won(v.income) : '–') + '</td><td class="num">' + (v.expense ? FM.won(v.expense) : '–') + '</td><td class="num">' + FM.won(v.income - v.expense) + '</td></tr>';
        }).join('') + '</tbody></table></div></div>' : '') +
      '<div class="chart-card"><h4>연도별 수입·지출</h4><div class="table-scroll"><table class="data"><thead><tr><th>연도</th><th class="num">수입</th><th class="num">지출</th><th class="num">차액</th></tr></thead><tbody>' +
        (yearKeys.length ? yearKeys.map(function (y) {
          var v = yearMap[y];
          return '<tr><td>' + y + '년</td><td class="num">' + FM.won(v.income) + '</td><td class="num">' + FM.won(v.expense) + '</td><td class="num">' + FM.won(v.income - v.expense) + '</td></tr>';
        }).join('') : '<tr><td colspan="4" class="muted">기록이 없습니다.</td></tr>') +
      '</tbody></table></div></div>' +
      '<div class="note">월별 차액은 그 달의 수입에서 지출을 뺀 금액입니다. 세금·감가상각 등이 반영되지 않았으므로 회계상 순이익과 다를 수 있습니다.</div>' +
    '</div>';
  }

  /* ---------- 이벤트 ---------- */
  function wire() {
    var s = state();
    var view = FM.byId('view');

    var addBtn = view.querySelector('[data-act="toggle-form"]');
    if (addBtn) addBtn.addEventListener('click', function () {
      s.formOpen = true; s.editing = null;
      FM.renderLedger();
      var el = FM.byId('ledger-form-wrap');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    var addBtn2 = view.querySelector('[data-act="add"]');
    if (addBtn2) addBtn2.addEventListener('click', function () {
      s.formOpen = true; s.editing = null;
      FM.renderLedger();
      var el = FM.byId('ledger-form');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else FM.scrollTop();
    });

    var fy = FM.byId('flt-year');
    if (fy) fy.addEventListener('change', function () {
      s.year = fy.value;
      if (s.month && s.month.slice(0, 4) !== s.year) s.month = '';
      FM.renderLedger();
    });
    var fm = FM.byId('flt-month');
    if (fm) fm.addEventListener('change', function () {
      s.month = fm.value ? s.year + '-' + fm.value : '';
      FM.renderLedger();
    });
    var ft = FM.byId('flt-type');
    if (ft) ft.addEventListener('change', function () { s.type = ft.value; FM.renderLedger(); });
    var fs = FM.byId('flt-scope');
    if (fs) fs.addEventListener('change', function () { s.scope = fs.value; FM.renderLedger(); });

    view.querySelectorAll('[data-edit]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-edit');
        var e = entries().filter(function (x) { return x.id === id; })[0];
        if (!e) return;
        s.editing = e; s.formOpen = true;
        FM.renderLedger();
        var el = FM.byId('ledger-form');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    view.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-del');
        var e = entries().filter(function (x) { return x.id === id; })[0];
        if (!e) return;
        FM.confirm({
          title: '이 기록을 삭제할까요?',
          message: FM.fmtDate(e.date) + ' · ' + (e.desc || e.category) + ' · ' + FM.won(e.amount) + '\n\n삭제한 기록은 되돌릴 수 없습니다.',
          okLabel: '삭제', danger: true
        }).then(function (ok) {
          if (!ok) return;
          saveEntries(entries().filter(function (x) { return x.id !== id; }));
          FM.toast('기록을 삭제했습니다.');
          FM.renderLedger();
        });
      });
    });

    view.querySelectorAll('[data-act="close-form"]').forEach(function (b) {
      b.addEventListener('click', function () {
        s.formOpen = false; s.editing = null;
        FM.renderLedger();
      });
    });

    var form = FM.byId('ledger-form-el');
    if (form) wireForm(form);

    var csvBtn = view.querySelector('[data-act="csv"]');
    if (csvBtn) csvBtn.addEventListener('click', function () { exportCSV(filtered(), '간편장부_' + FM.esc(fileStamp())); });
    var csvAllBtn = view.querySelector('[data-act="csv-all"]');
    if (csvAllBtn) csvAllBtn.addEventListener('click', function () { exportCSV(FM.sortByDateDesc(entries(), 'date'), '간편장부_전체_' + fileStamp()); });

    var parseBtn = view.querySelector('[data-act="parse"]');
    if (parseBtn) parseBtn.addEventListener('click', function () {
      var text = FM.byId('receipt-text').value;
      if (!text.trim()) { FM.toast('분석할 거래내역을 먼저 붙여 넣어 주세요.'); return; }
      s.receiptRows = parseReceipt(text);
      renderReceiptRows(s.receiptRows);
    });
  }

  function fileStamp() {
    return FM.todayISO().replace(/-/g, '');
  }

  function wireForm(form) {
    var s = state();
    FM.bindMoneyAll(form);
    var seg = FM.byId('seg-type');
    var catSel = FM.byId('l-category');
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-type]');
      if (!b) return;
      var type = b.getAttribute('data-type');
      seg.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
      seg.className = 'seg ' + (type === 'income' ? 'income' : 'expense');
      catSel.innerHTML = catOptions(type);
      var taxWrap = FM.byId('l-tax-wrap');
      var receiptWrap = FM.byId('l-receipt-wrap');
      if (taxWrap) taxWrap.style.display = type === 'income' ? '' : 'none';
      if (receiptWrap) receiptWrap.style.display = type === 'income' ? 'none' : '';
    });

    /* 분류를 고르면 매출 구분을 알맞게 맞춰 줍니다(사용자가 바꿀 수 있음) */
    catSel.addEventListener('change', function () {
      var isIncome = seg.querySelector('button.on').getAttribute('data-type') === 'income';
      if (!isIncome) return;
      var guess = FM.entryCategoryTaxDefault(catSel.value, 'income');
      var taxSel = FM.byId('l-taxtype');
      if (taxSel && guess) taxSel.value = guess;
    });

    var note = FM.byId('ledger-draft');
    var d = FM.loadDraft('ledger');
    if (d && d.at && !s.editing) note.innerHTML = '<span class="dot"></span> 임시저장된 내용을 불러왔습니다 · ' + FM.esc(d.at);

    function collect() {
      var isIncome = seg.querySelector('button.on').getAttribute('data-type') === 'income';
      var taxSel = FM.byId('l-taxtype');
      var receiptSel = FM.byId('l-receipt');
      return {
        date: FM.byId('l-date').value,
        type: isIncome ? 'income' : 'expense',
        vendor: FM.byId('l-vendor').value.trim(),
        desc: FM.byId('l-desc').value.trim(),
        amount: FM.moneyVal(FM.byId('l-amount')),
        category: catSel.value,
        method: FM.byId('l-method').value,
        done: FM.byId('l-done').checked,
        scope: FM.byId('l-scope').value,
        memo: FM.byId('l-memo').value.trim(),
        taxType: isIncome ? (taxSel ? taxSel.value : 'exempt') : '',
        receipt: isIncome ? '' : (receiptSel ? receiptSel.value : 'yes')
      };
    }
    if (!s.editing) FM.bindDraft(form, 'ledger', collect, note);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = collect();
      var ok = true;
      if (!data.date) { FM.byId('err-date').classList.add('show'); FM.byId('l-date').classList.add('invalid'); ok = false; }
      else { FM.byId('err-date').classList.remove('show'); FM.byId('l-date').classList.remove('invalid'); }
      if (!(data.amount > 0)) { FM.byId('err-amount').classList.add('show'); FM.byId('l-amount').classList.add('invalid'); ok = false; }
      else { FM.byId('err-amount').classList.remove('show'); FM.byId('l-amount').classList.remove('invalid'); }
      if (!data.category) { FM.byId('err-category').classList.add('show'); ok = false; }
      if (!ok) { FM.toast('빨간 표시된 항목을 확인해 주세요.'); return; }

      var list = entries();
      if (s.editing) {
        data.id = s.editing.id;
        list = list.map(function (x) { return x.id === s.editing.id ? data : x; });
      } else {
        data.id = FM.uid();
        list.push(data);
      }
      saveEntries(list);
      FM.clearDraft('ledger');
      s.formOpen = false; s.editing = null;
      FM.toast('장부에 저장했습니다.');
      FM.renderLedger();
    });
  }

  function exportCSV(list, name) {
    if (!list.length) { FM.toast('내보낼 기록이 없습니다.'); return; }
    var rows = [['거래일자', '구분', '거래처', '거래내용', '금액', '분류', '매출구분', '증빙', '결제수단', '완료여부', '농장/개인', '메모']];
    FM.sortByDateDesc(list, 'date').forEach(function (e) {
      rows.push([
        e.date, e.type === 'income' ? '수입' : '지출', e.vendor || '', e.desc || '',
        FM.toNum(e.amount), e.category || '',
        e.type === 'income' ? FM.taxShort(FM.entryTaxType(e)) : '',
        e.type === 'expense' ? (FM.entryReceipt(e) === 'no' ? '영수증 없음' : '영수증 있음') : '',
        e.method || '',
        e.done ? '완료' : (e.type === 'income' ? '미수' : '미지급'),
        e.scope === 'personal' ? '개인생활' : '농장', e.memo || ''
      ]);
    });
    FM.download(name + '.csv', FM.toCSV(rows), 'text/csv;charset=utf-8');
    FM.toast('CSV 파일을 저장했습니다.');
  }
  FM.exportLedgerCSV = exportCSV;

  /* ---------- 영수증 분석 ---------- */
  var CAT_KEYWORDS = [
    [/택배|배송비|운송/i, '택배비', 'expense'],
    [/포장|박스|비닐|완충재/i, '포장비', 'expense'],
    [/비료/i, '비료·농약비', 'expense'],
    [/농약|방제/i, '비료·농약비', 'expense'],
    [/종자|종묘|모종|묘목/i, '종자·종묘비', 'expense'],
    [/인건|일당|품삯|도우미|알바/i, '인건비', 'expense'],
    [/전기|수도|가스|연료|기름|난방/i, '전기·수도·연료비', 'expense'],
    [/임대|임차|지대/i, '임차료', 'expense'],
    [/광고|홍보|배너/i, '광고비', 'expense'],
    [/수수료/i, '판매수수료', 'expense'],
    [/농기계|트랙터|관리기|부품/i, '농기계 및 시설비', 'expense'],
    [/판매|정산|입금|매출|납품/i, '농산물 판매', 'income']
  ];

  function guessCategory(text) {
    for (var i = 0; i < CAT_KEYWORDS.length; i++) {
      if (CAT_KEYWORDS[i][0].test(text)) return { cat: CAT_KEYWORDS[i][1], type: CAT_KEYWORDS[i][2] };
    }
    return { cat: '기타 비용', type: 'expense' };
  }

  function parseReceipt(text) {
    var lines = String(text).split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
    var out = [];
    var year = FM.thisYear();
    lines.forEach(function (line) {
      var date = '';
      var dateSource = line;
      var m = line.match(/(20\d{2})[.\-\/년]\s*(\d{1,2})[.\-\/월]\s*(\d{1,2})/);
      if (m) {
        date = m[1] + '-' + FM.pad(Number(m[2])) + '-' + FM.pad(Number(m[3]));
        dateSource = line.replace(m[0], ' ');
      } else {
        var m2 = line.match(/(?:^|\s)(\d{1,2})[.\-\/](\d{1,2})(?:\s|일|$)/);
        if (m2) {
          date = year + '-' + FM.pad(Number(m2[1])) + '-' + FM.pad(Number(m2[2]));
          dateSource = line.replace(m2[0], ' ');
        }
      }
      var amounts = [];
      var re = /(\d{1,3}(?:,\d{3})+|\d{4,})\s*원?/g;
      var am;
      while ((am = re.exec(dateSource)) !== null) {
        var val = Number(am[1].replace(/,/g, ''));
        if (val >= 100 && val < 100000000) amounts.push({ val: val, raw: am[0], idx: am.index });
      }
      var amount = amounts.length ? amounts[amounts.length - 1].val : 0;

      var rest = dateSource.replace(/(\d{1,3}(?:,\d{3})+|\d{4,})\s*원?/g, ' ').replace(/\s+/g, ' ').trim();

      var g = guessCategory(line);
      var parts = rest.split(/\s+/);
      var vendor = parts.length > 1 ? parts.slice(0, 2).join(' ') : (parts[0] || '');
      var desc = parts.length > 2 ? parts.slice(2).join(' ') : rest;
      out.push({
        checked: amount > 0,
        date: date || FM.todayISO(),
        type: g.type,
        vendor: vendor.slice(0, 30),
        desc: (desc || vendor).slice(0, 60),
        amount: amount,
        category: g.cat,
        raw: line
      });
    });
    return out;
  }

  function renderReceiptRows(rows) {
    var box = FM.byId('receipt-result');
    if (!box) return;
    if (!rows.length) { box.innerHTML = '<div class="note warn">분석할 수 있는 줄이 없습니다. 날짜와 금액이 함께 있는 줄을 붙여 넣어 주세요.</div>'; return; }
    box.innerHTML =
      '<div class="note warn">자동으로 뽑은 내용입니다. <strong>날짜와 금액이 맞는지 꼭 확인</strong>하고 고칠 부분은 직접 고쳐 주세요. 저장 전에는 장부에 들어가지 않습니다.</div>' +
      '<div class="table-scroll"><table class="data"><thead><tr><th>저장</th><th>날짜</th><th>구분</th><th>거래처</th><th>내용</th><th>분류</th><th class="num">금액</th></tr></thead><tbody>' +
        rows.map(function (r, i) {
          return '<tr data-row="' + i + '">' +
            '<td><input type="checkbox" data-rc="' + i + '"' + (r.checked ? ' checked' : '') + ' style="width:22px;height:22px"></td>' +
            '<td><input type="date" data-rf="date" data-i="' + i + '" value="' + FM.esc(r.date) + '" style="min-width:140px;min-height:42px;font-size:14px"></td>' +
            '<td><select data-rf="type" data-i="' + i + '" style="min-width:80px;min-height:42px;font-size:14px"><option value="expense"' + (r.type === 'expense' ? ' selected' : '') + '>지출</option><option value="income"' + (r.type === 'income' ? ' selected' : '') + '>수입</option></select></td>' +
            '<td><input type="text" data-rf="vendor" data-i="' + i + '" value="' + FM.esc(r.vendor) + '" style="min-width:110px;min-height:42px;font-size:14px"></td>' +
            '<td><input type="text" data-rf="desc" data-i="' + i + '" value="' + FM.esc(r.desc) + '" style="min-width:130px;min-height:42px;font-size:14px"></td>' +
            '<td><select data-rf="category" data-i="' + i + '" style="min-width:120px;min-height:42px;font-size:14px">' +
              FM.INCOME_CATS.concat(FM.EXPENSE_CATS).map(function (c) { return '<option' + (c === r.category ? ' selected' : '') + '>' + FM.esc(c) + '</option>'; }).join('') +
            '</select></td>' +
            '<td><input type="text" data-rf="amount" data-i="' + i + '" data-money value="' + (r.amount ? r.amount.toLocaleString('ko-KR') : '') + '" style="min-width:100px;min-height:42px;font-size:14px;text-align:right"></td>' +
          '</tr>';
        }).join('') +
      '</tbody></table></div>' +
      '<div class="btn-row"><button type="button" class="btn btn-primary" data-act="save-receipt">확인했으니 장부에 저장하기</button></div>';

    FM.bindMoneyAll(box);

    box.querySelectorAll('[data-rf]').forEach(function (el) {
      el.addEventListener('input', function () {
        var i = Number(el.getAttribute('data-i'));
        var f = el.getAttribute('data-rf');
        state().receiptRows[i][f] = f === 'amount' ? FM.toNum(el.value) : el.value;
      });
      el.addEventListener('change', function () {
        var i = Number(el.getAttribute('data-i'));
        var f = el.getAttribute('data-rf');
        state().receiptRows[i][f] = f === 'amount' ? FM.toNum(el.value) : el.value;
      });
    });
    box.querySelectorAll('[data-rc]').forEach(function (el) {
      el.addEventListener('change', function () {
        state().receiptRows[Number(el.getAttribute('data-rc'))].checked = el.checked;
      });
    });
    box.querySelector('[data-act="save-receipt"]').addEventListener('click', function () {
      var rows2 = state().receiptRows || [];
      var chosen = rows2.filter(function (r) { return r.checked && r.amount > 0; });
      if (!chosen.length) { FM.toast('저장할 항목을 체크하고 금액을 확인해 주세요.'); return; }
      FM.confirm({
        title: chosen.length + '건을 장부에 저장할까요?',
        message: '날짜와 금액을 다시 한 번 확인해 주세요. 저장 후에도 목록에서 수정할 수 있습니다.',
        okLabel: '저장'
      }).then(function (ok) {
        if (!ok) return;
        var list = entries();
        chosen.forEach(function (r) {
          list.push({
            id: FM.uid(), date: r.date, type: r.type, vendor: r.vendor, desc: r.desc,
            amount: r.amount, category: r.category, method: '카드', done: true, scope: 'farm', memo: '영수증 분석으로 입력',
            taxType: r.type === 'income' ? FM.entryCategoryTaxDefault(r.category, 'income') : '',
            receipt: r.type === 'expense' ? 'yes' : ''
          });
        });
        saveEntries(list);
        FM.toast(chosen.length + '건을 장부에 저장했습니다.');
        state().receiptRows = null;
        FM.renderLedger();
      });
    });
  }
})();
