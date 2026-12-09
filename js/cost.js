/* 4. 농산물 생산원가 계산 */
window.FM = window.FM || {};

(function () {
  'use strict';

  var S = { open: false, editing: null };

  function records() { return FM.load('costs', []) || []; }
  function save(list) { FM.store('costs', list); }

  function unitLabel(c) {
    return c.unit === '기타' ? (c.unitCustom || '개') : (c.unit || '개');
  }

  FM.renderCost = function () {
    var list = FM.sortByDateDesc(records(), 'savedAt');
    var view = FM.byId('view');

    view.innerHTML =
      '<div class="card">' +
        '<h2 class="card-title">' + FM.icons.cost + ' 농산물 생산원가 계산</h2>' +
        '<p class="card-sub">상품 하나를 만드는 데 실제로 얼마가 들었는지 계산합니다. <strong>판매 가능한 상품화 수량</strong>을 기준으로 1개(1kg·1박스)당 원가를 냅니다.</p>' +
        '<div class="note">농기계·시설은 구입비 전액을 한 번에 넣지 말고, <strong>이번 작기에 해당하는 사용료·감가상각비</strong>만 넣어 주세요. 모르는 비용은 ‘미확인’에 체크하시면 0원으로 계산하지 않고 따로 표시합니다.</div>' +
        '<div class="btn-row"><button type="button" class="btn btn-primary" data-act="new">＋ 새 생산원가 계산</button></div>' +
      '</div>' +
      '<div id="cost-form-wrap">' + (S.open ? costFormHtml(S.editing) : '') + '</div>' +
      (list.length ?
        '<div class="card section-gap"><h3 class="card-title">저장된 생산원가</h3><div class="list">' +
          list.map(function (c) {
            var r = FM.costCalc(c);
            var u = unitLabel(c);
            return '<div class="list-item">' +
              '<div class="top"><div style="min-width:0"><div class="name">' + FM.esc(c.product || '(상품명 없음)') + '</div>' +
              '<div class="meta">' + FM.esc(c.season || '작기 미입력') + ' · 저장 ' + FM.esc(String(c.savedAt || '').slice(0, 10)) + '</div>' +
              '<div class="meta">총생산비 <b>' + FM.won(r.totalWithSelf) + '</b>' + (r.commercialRate !== null ? ' · 상품화율 ' + FM.pct(r.commercialRate) : '') + '</div>' +
              '<div class="meta" style="color:#1f7a4a;font-weight:700">1' + FM.esc(u) + '당 ' + (r.perUnit !== null ? FM.won(r.perUnit) : '계산 불가') + ' <span style="color:#8a9690;font-weight:500">(자가노동비 포함)</span></div>' +
              (r.unknownCount ? '<div class="meta" style="color:#946200">미확인 비용 ' + r.unknownCount + '개 — 실제 원가는 더 높을 수 있습니다</div>' : '') +
              '</div></div>' +
              '<div class="actions">' +
                '<button type="button" class="btn btn-sm btn-soft" data-margin="' + FM.esc(c.id) + '">판매 수익 계산에 쓰기</button>' +
                '<button type="button" class="btn btn-sm btn-ghost" data-edit="' + FM.esc(c.id) + '">수정</button>' +
                '<button type="button" class="btn btn-sm btn-danger" data-del="' + FM.esc(c.id) + '">삭제</button>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div></div>'
        : '<div class="card section-gap"><div class="empty"><div class="big">📄</div><p style="margin-top:6px">아직 계산한 생산원가가 없습니다.<br>‘＋ 새 생산원가 계산’을 눌러 시작해 보세요.</p></div></div>') +
      '<p class="floor-note">입력한 자료는 이 기기의 브라우저에만 저장됩니다.</p>';

    wire();
  };

  function costFormHtml(editing) {
    var c = editing ? Object.assign({}, editing) : FM.blankCost();
    var draft = !editing ? FM.loadDraft('cost') : null;
    if (draft && draft.data) c = Object.assign(FM.blankCost(), draft.data);
    var unknown = c.unknown || [];
    var units = ['kg', '개', '박스', '포기', '단', '기타'];

    var costFields = FM.COST_FIELDS.map(function (f) {
      var isUnknown = unknown.indexOf(f.key) !== -1;
      return '<div class="field">' +
        '<label for="c-' + f.key + '">' + FM.esc(f.label) + '</label>' +
        '<div class="desc">' + FM.esc(f.ex) + '</div>' +
        '<div class="money-wrap"><input type="text" id="c-' + f.key + '" data-money data-cost="' + f.key + '" value="' + (c[f.key] !== '' && c[f.key] !== undefined ? Number(FM.toNum(c[f.key])).toLocaleString('ko-KR') : '') + '" placeholder="예: 450,000"></div>' +
        '<div class="check-line" style="margin-top:6px"><input type="checkbox" id="u-' + f.key + '" data-unknown="' + f.key + '"' + (isUnknown ? ' checked' : '') + '><label for="u-' + f.key + '">이 비용은 아직 모르겠습니다(미확인)</label></div>' +
      '</div>';
    }).join('');

    return '<div class="card section-gap" id="cost-form">' +
      '<div style="display:flex;align-items:center;gap:10px">' +
        '<h3 class="card-title" style="flex:1">' + (editing ? '생산원가 수정' : '새 생산원가') + '</h3>' +
        '<button type="button" class="icon-btn" data-act="close">닫기 ✕</button>' +
      '</div>' +
      '<form id="cost-form-el" novalidate style="margin-top:14px">' +
        '<div class="form-section">' +
          '<h3>기본 정보</h3>' +
          '<div class="field"><label for="c-product">상품명 <span class="req">*</span></label>' +
            '<div class="desc">원가를 계산할 상품을 적어 주세요.</div>' +
            '<input type="text" id="c-product" value="' + FM.esc(c.product) + '" placeholder="예: 딸기(설향) 1kg 박스">' +
            '<div class="field-error" id="err-product">상품명을 적어 주세요.</div></div>' +
          '<div class="field"><label for="c-season">생산기간 또는 작기</label>' +
            '<div class="desc">어느 기간에 생산한 것인지 적어 주세요.</div>' +
            '<input type="text" id="c-season" value="' + FM.esc(c.season) + '" placeholder="예: 2026년 겨울작기 (11월~2027년 3월)"></div>' +
        '</div>' +
        '<div class="form-section">' +
          '<h3>생산비 항목</h3>' +
          '<p class="hint">금액을 모르는 항목은 ‘미확인’에 체크해 주세요. 0원으로 계산하지 않고 따로 표시합니다.</p>' +
          costFields +
        '</div>' +
        '<div class="form-section">' +
          '<h3>자가노동비 (내가 일한 값)</h3>' +
          '<p class="hint">내가 일한 시간을 값으로 계산해 넣으면 실제 원가를 더 정확히 알 수 있습니다. 넣지 않아도 계산됩니다.</p>' +
          '<div class="mini-help">예: 내가 900시간 일했고 시간당 12,000원이면 10,800,000원입니다. 이 값을 빼면 원가가 실제보다 낮게 보입니다.</div>' +
          '<div class="field-grid two">' +
            '<div class="field" style="margin-top:0"><label for="c-hours">노동시간</label>' +
              '<div class="unit-suffix"><input type="text" id="c-hours" data-money value="' + FM.esc(c.selfHours || '') + '" placeholder="예: 900"><span class="sfx">시간</span></div></div>' +
            '<div class="field" style="margin-top:0"><label for="c-wage">시간당 노동단가</label>' +
              '<div class="money-wrap"><input type="text" id="c-wage" data-money value="' + (c.selfWage !== '' && c.selfWage !== undefined ? Number(FM.toNum(c.selfWage)).toLocaleString('ko-KR') : '') + '" placeholder="예: 12,000"></div></div>' +
          '</div>' +
          '<div class="check-line"><input type="checkbox" id="c-self-unknown"' + (c.selfUnknown ? ' checked' : '') + '><label for="c-self-unknown">자가노동비는 아직 계산하지 않았습니다(미확인)</label></div>' +
        '</div>' +
        '<div class="form-section">' +
          '<h3>수확량과 상품화 수량</h3>' +
          '<p class="hint">생산원가는 총수확량이 아니라 <strong>실제로 팔 수 있는 상품화 수량</strong>으로 나눕니다.</p>' +
          '<div class="mini-help">상품화율(%) = 판매 가능한 수량 ÷ 총수확량. 예: 수확한 100kg 중 실제로 팔 수 있는 것이 85kg이면 상품화율 85%입니다(보통 80~90%).</div>' +
          '<div class="field-grid two">' +
            '<div class="field" style="margin-top:0"><label for="c-totalYield">총수확량 <span class="req">*</span></label>' +
              '<div class="desc">수확한 전체 양</div>' +
              '<input type="text" id="c-totalYield" data-money value="' + FM.esc(c.totalYield ? Number(FM.toNum(c.totalYield)).toLocaleString('ko-KR') : '') + '" placeholder="예: 9,000"></div>' +
            '<div class="field" style="margin-top:0"><label for="c-sellable">판매 가능한 상품화 수량 <span class="req">*</span></label>' +
              '<div class="desc">선별 후 실제로 팔 수 있는 양 (예: 수확 100kg 중 85kg)</div>' +
              '<input type="text" id="c-sellable" data-money value="' + FM.esc(c.sellable ? Number(FM.toNum(c.sellable)).toLocaleString('ko-KR') : '') + '" placeholder="예: 8,100"></div>' +
          '</div>' +
          '<div class="field"><label for="c-unit">생산량 단위</label>' +
            '<select id="c-unit">' + units.map(function (u) { return '<option' + (u === c.unit ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></div>' +
          '<div class="field" id="unit-custom-wrap"' + (c.unit === '기타' ? '' : ' style="display:none"') + '><label for="c-unit-custom">단위 직접 입력</label>' +
            '<input type="text" id="c-unit-custom" value="' + FM.esc(c.unitCustom || '') + '" placeholder="예: 3kg 박스"></div>' +
        '</div>' +
        '<div id="cost-live"></div>' +
        '<div class="draft-note" id="cost-draft"></div>' +
        '<div class="btn-row">' +
          '<button type="submit" class="btn btn-primary">' + (editing ? '수정 저장' : '저장하기') + '</button>' +
          '<button type="button" class="btn btn-ghost" data-act="close">취소</button>' +
        '</div>' +
      '</form>' +
    '</div>';
  }

  function collectCost(form, editing) {
    var c = editing ? Object.assign({}, editing) : { id: '' };
    c.product = FM.byId('c-product').value.trim();
    c.season = FM.byId('c-season').value.trim();
    FM.COST_FIELDS.forEach(function (f) {
      c[f.key] = String(FM.moneyVal(FM.byId('c-' + f.key)));
    });
    c.selfHours = String(FM.toNum(FM.byId('c-hours').value));
    c.selfWage = String(FM.toNum(FM.byId('c-wage').value));
    c.selfUnknown = FM.byId('c-self-unknown').checked;
    c.totalYield = String(FM.toNum(FM.byId('c-totalYield').value));
    c.sellable = String(FM.toNum(FM.byId('c-sellable').value));
    c.unit = FM.byId('c-unit').value;
    c.unitCustom = FM.byId('c-unit-custom') ? FM.byId('c-unit-custom').value.trim() : '';
    c.unknown = [];
    form.querySelectorAll('[data-unknown]').forEach(function (el) {
      if (el.checked) c.unknown.push(el.getAttribute('data-unknown'));
    });
    return c;
  }

  function liveHtml(c) {
    var r = FM.costCalc(c);
    var u = unitLabel(c);
    var warn = '';
    if (r.unknownCount) {
      warn += '<div class="note warn">미확인 비용이 ' + r.unknownCount + '개 있습니다. 총생산비와 1' + FM.esc(u) + '당 원가가 실제보다 <strong>낮게</strong> 보일 수 있습니다.</div>';
    }
    if (!(r.sellable > 0)) {
      warn += '<div class="note alert">판매 가능한 상품화 수량을 적어야 1' + FM.esc(u) + '당 생산원가를 계산할 수 있습니다.</div>';
    }
    if (r.commercialRate !== null && r.commercialRate > 100) {
      warn += '<div class="note warn">상품화 수량이 총수확량보다 많습니다. 숫자를 다시 확인해 주세요.</div>';
    }
    return '<div class="result-panel">' +
      '<h3>계산 결과 <span class="small muted" style="font-weight:500">(입력하는 대로 바로 계산됩니다)</span></h3>' +
      '<div class="result-grid">' +
        '<div class="result-item"><div class="k">총생산비 (자가노동비 포함)</div><div class="v plain">' + FM.won(r.totalWithSelf) + '</div></div>' +
        '<div class="result-item"><div class="k">상품화율</div><div class="v plain">' + (r.commercialRate === null ? '–' : FM.pct(r.commercialRate)) + '</div><div class="s">예: 100kg 중 85kg이면 85%</div></div>' +
        '<div class="result-item"><div class="k">1' + FM.esc(u) + '당 생산원가 (자가노동비 포함)</div><div class="v green">' + (r.perUnit === null ? '계산 불가' : FM.won(r.perUnit)) + '</div><div class="s">상품화 수량 기준</div></div>' +
        '<div class="result-item"><div class="k">1' + FM.esc(u) + '당 생산원가 (자가노동비 제외)</div><div class="v plain">' + (r.perUnitNoSelf === null ? '계산 불가' : FM.won(r.perUnitNoSelf)) + '</div><div class="s">내 노동의 값 ' + FM.won(r.selfLabor) + '을 빼면 이만큼 낮게 보입니다</div></div>' +
        '<div class="result-item wide"><div class="k">총수확량 / 상품화 수량</div><div class="v plain" style="font-size:17px">' + FM.num(r.totalYield) + ' ' + FM.esc(u) + ' / ' + FM.num(r.sellable) + ' ' + FM.esc(u) + '</div>' +
        '<div class="s">총생산비 ' + FM.won(r.totalWithSelf) + ' 중 자가노동비는 ' + FM.won(r.selfLabor) + '입니다</div></div>' +
      '</div>' + warn +
      '<div class="note">1' + FM.esc(u) + '당 원가는 <strong>총수확량이 아니라 판매 가능한 상품화 수량</strong>으로 나눈 값입니다. 버려지거나 팔리지 않은 양까지 원가에 포함되어 실제 판매 원가에 가깝습니다.</div>' +
    '</div>';
  }

  function wire() {
    var view = FM.byId('view');
    var newBtn = view.querySelector('[data-act="new"]');
    if (newBtn) newBtn.addEventListener('click', function () {
      S.open = true; S.editing = null;
      FM.renderCost();
      var el = FM.byId('cost-form');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    view.querySelectorAll('[data-edit]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-edit');
        var c = records().filter(function (x) { return x.id === id; })[0];
        if (c) { S.open = true; S.editing = c; FM.renderCost(); var el = FM.byId('cost-form'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      });
    });
    view.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-del');
        var c = records().filter(function (x) { return x.id === id; })[0];
        if (!c) return;
        FM.confirm({
          title: '이 생산원가를 삭제할까요?',
          message: (c.product || '(상품명 없음)') + '\n삭제한 자료는 되돌릴 수 없습니다.',
          okLabel: '삭제', danger: true
        }).then(function (ok) {
          if (!ok) return;
          save(records().filter(function (x) { return x.id !== id; }));
          FM.toast('삭제했습니다.');
          FM.renderCost();
        });
      });
    });
    view.querySelectorAll('[data-margin]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-margin');
        var c = records().filter(function (x) { return x.id === id; })[0];
        if (!c) return;
        var r = FM.costCalc(c);
        if (r.perUnit === null) { FM.toast('상품화 수량이 있어야 판매 수익 계산에 쓸 수 있습니다.'); return; }
        FM.marginPreset = { product: c.product, unitCost: Math.round(r.perUnit), unit: unitLabel(c) };
        location.hash = '#/margin';
      });
    });

    var form = FM.byId('cost-form-el');
    if (!form) return;
    FM.bindMoneyAll(form);
    var live = FM.byId('cost-live');

    function refresh() {
      var c = collectCost(form, S.editing);
      live.innerHTML = liveHtml(c);
    }
    refresh();

    form.addEventListener('input', refresh);
    form.addEventListener('change', function () {
      var unitSel = FM.byId('c-unit');
      FM.byId('unit-custom-wrap').style.display = unitSel.value === '기타' ? '' : 'none';
      refresh();
    });

    var note = FM.byId('cost-draft');
    var draft = FM.loadDraft('cost');
    if (draft && draft.at && !S.editing) note.innerHTML = '<span class="dot"></span> 임시저장된 내용을 불러왔습니다 · ' + FM.esc(draft.at);
    if (!S.editing) FM.bindDraft(form, 'cost', function () { return collectCost(form, S.editing); }, note);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var c = collectCost(form, S.editing);
      var ok = true;
      if (!c.product) { FM.byId('err-product').classList.add('show'); FM.byId('c-product').classList.add('invalid'); ok = false; }
      else { FM.byId('err-product').classList.remove('show'); FM.byId('c-product').classList.remove('invalid'); }
      if (!ok) { FM.toast('상품명을 적어 주세요.'); return; }
      var calc = FM.costCalc(c);
      if (!(calc.sellable > 0)) {
        FM.toast('판매 가능한 상품화 수량을 적어 주세요.');
        FM.byId('c-sellable').classList.add('invalid');
        FM.byId('c-sellable').scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      c.savedAt = FM.nowStamp();
      var list = records();
      if (S.editing) {
        c.id = S.editing.id;
        list = list.map(function (x) { return x.id === c.id ? c : x; });
      } else {
        c.id = FM.uid();
        list.push(c);
      }
      save(list);
      FM.clearDraft('cost');
      S.open = false; S.editing = null;
      FM.toast('생산원가를 저장했습니다.');
      FM.renderCost();
    });

    form.querySelectorAll('[data-act="close"]').forEach(function (b) {
      b.addEventListener('click', function () { S.open = false; S.editing = null; FM.renderCost(); });
    });
  }
})();
