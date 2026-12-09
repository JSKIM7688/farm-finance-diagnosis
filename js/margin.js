/* 5. 농산물 판매 수익 및 마진 계산 */
window.FM = window.FM || {};

(function () {
  'use strict';

  var S = { open: false, editing: null };

  function records() { return FM.load('margins', []) || []; }
  function save(list) { FM.store('margins', list); }

  FM.renderMargin = function () {
    var list = FM.sortByDateDesc(records(), 'savedAt');
    var preset = FM.marginPreset;
    var view = FM.byId('view');

    view.innerHTML =
      '<div class="card">' +
        '<h2 class="card-title">' + FM.icons.margin + ' 얼마나 남는지 계산하기</h2>' +
        '<p class="card-sub">판매가격에서 생산원가와 판매비(포장·배송·수수료·광고 등)를 빼서 <strong>상품 하나에 얼마가 남는지</strong> 계산합니다.</p>' +
        (preset ? '<div class="note">생산원가 계산에서 불러온 상품: <strong>' + FM.esc(preset.product) + '</strong> · 1' + FM.esc(preset.unit || '개') + '당 ' + FM.won(preset.unitCost) + '. 아래 ‘새 계산’을 누르면 자동으로 채워집니다.</div>' : '') +
        '<div class="btn-row"><button type="button" class="btn btn-primary" data-act="new">＋ 새 판매 수익 계산</button></div>' +
      '</div>' +
      '<div id="margin-form-wrap">' + (S.open ? marginFormHtml(S.editing) : '') + '</div>' +
      (list.length ?
        '<div class="card section-gap"><h3 class="card-title">저장된 판매 수익 계산</h3><div class="list">' +
          list.map(function (m) {
            var r = FM.marginCalc(m);
            return '<div class="list-item">' +
              '<div class="top"><div style="min-width:0">' +
                '<div class="name">' + FM.esc(m.product || '(상품명 없음)') + '</div>' +
                '<div class="meta">판매가 ' + FM.won(r.price) + ' · 생산원가 ' + FM.won(r.unitCost) + ' · 판매비 ' + FM.won(r.salesCost) + '</div>' +
                '<div class="meta" style="font-weight:700;color:' + (r.profit < 0 ? '#c0271f' : '#1f7a4a') + '">1개당 ' + (r.profit >= 0 ? '+' : '') + FM.won(r.profit) + (r.marginRate === null ? '' : ' · 이익률 ' + FM.pct(r.marginRate)) + '</div>' +
                '<div class="meta">예상 판매량 ' + FM.num(r.qty) + '개 · 예상 총이익 <b>' + FM.won(r.totalProfit) + '</b></div>' +
              '</div></div>' +
              '<div class="actions">' +
                '<button type="button" class="btn btn-sm btn-soft" data-sim="' + FM.esc(m.id) + '">시뮬레이션에 쓰기</button>' +
                '<button type="button" class="btn btn-sm btn-ghost" data-edit="' + FM.esc(m.id) + '">수정</button>' +
                '<button type="button" class="btn btn-sm btn-danger" data-del="' + FM.esc(m.id) + '">삭제</button>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div></div>'
        : '<div class="card section-gap"><div class="empty"><div class="big">💹</div><p style="margin-top:6px">아직 계산한 판매 수익이 없습니다.<br>‘＋ 새 판매 수익 계산’을 눌러 시작해 보세요.</p></div></div>') +
      '<p class="floor-note">입력한 자료는 이 기기의 브라우저에만 저장됩니다.</p>';

    wire();
  };

  function marginFormHtml(editing) {
    var m = editing ? Object.assign({}, editing) : FM.blankMargin();
    var draft = !editing ? FM.loadDraft('margin') : null;
    if (draft && draft.data) m = Object.assign(FM.blankMargin(), draft.data);
    if (!editing && !draft && FM.marginPreset) {
      m.product = FM.marginPreset.product || '';
      m.unitCost = String(Math.round(FM.marginPreset.unitCost || 0));
    }

    function moneyField(id, label, desc, value, ph) {
      return '<div class="field"><label for="' + id + '">' + label + '</label>' +
        (desc ? '<div class="desc">' + desc + '</div>' : '') +
        '<div class="money-wrap"><input type="text" id="' + id + '" data-money value="' + (value !== '' && value !== undefined ? Number(FM.toNum(value)).toLocaleString('ko-KR') : '') + '" placeholder="' + FM.esc(ph || '') + '"></div></div>';
    }

    return '<div class="card section-gap" id="margin-form">' +
      '<div style="display:flex;align-items:center;gap:10px">' +
        '<h3 class="card-title" style="flex:1">' + (editing ? '판매 수익 수정' : '새 판매 수익') + '</h3>' +
        '<button type="button" class="icon-btn" data-act="close">닫기 ✕</button>' +
      '</div>' +
      '<form id="margin-form-el" novalidate style="margin-top:14px">' +
        '<div class="form-section">' +
          '<h3>상품과 가격</h3>' +
          '<div class="field"><label for="m-product">상품명 <span class="req">*</span></label>' +
            '<div class="desc">판매할 상품을 적어 주세요.</div>' +
            '<input type="text" id="m-product" value="' + FM.esc(m.product) + '" placeholder="예: 딸기(설향) 1kg 박스">' +
            '<div class="field-error" id="err-mproduct">상품명을 적어 주세요.</div></div>' +
          '<div class="field"><label for="m-price">상품 판매가격 <span class="req">*</span></label>' +
            '<div class="desc">손님이 내는 1개 가격입니다.</div>' +
            '<div class="money-wrap"><input type="text" id="m-price" data-money value="' + (m.price !== '' ? Number(FM.toNum(m.price)).toLocaleString('ko-KR') : '') + '" placeholder="예: 15,900"></div>' +
            '<div class="field-error" id="err-mprice">판매가격을 적어 주세요.</div></div>' +
          '<div class="field"><label for="m-unitcost">상품당 생산원가 <span class="req">*</span></label>' +
            '<div class="desc">생산원가 계산에서 구한 1개(1kg·1박스)당 원가입니다.</div>' +
            '<div class="money-wrap"><input type="text" id="m-unitcost" data-money value="' + (m.unitCost !== '' ? Number(FM.toNum(m.unitCost)).toLocaleString('ko-KR') : '') + '" placeholder="예: 3,790"></div>' +
            '<div class="btn-row tight" style="margin-top:8px"><button type="button" class="btn btn-soft btn-sm" data-act="load-cost">생산원가 계산에서 불러오기</button></div>' +
            '<div class="field-error" id="err-mcost">생산원가를 적어 주세요.</div></div>' +
          '<div class="field"><label for="m-qty">예상 판매수량</label>' +
            '<div class="desc">이 가격으로 한 달(또는 한 작기)에 몇 개 팔 것 같은지 적어 주세요.</div>' +
            '<div class="unit-suffix"><input type="text" id="m-qty" data-money value="' + (m.qty !== '' ? Number(FM.toNum(m.qty)).toLocaleString('ko-KR') : '') + '" placeholder="예: 120"><span class="sfx">개</span></div></div>' +
        '</div>' +
        '<div class="form-section">' +
          '<h3>판매 관련 비용</h3>' +
          '<p class="hint">상품 1개를 팔 때 드는 비용입니다. 모르는 항목은 비워 두어도 됩니다.</p>' +
          moneyField('m-packaging', '포장비', '박스·완충재 등', m.packaging, '예: 700') +
          moneyField('m-shipping', '판매자가 부담하는 배송비', '손님이 내는 배송비가 아니라 내가 내는 배송비', m.shipping, '예: 2,800') +
          '<div class="field-grid two">' +
            '<div class="field" style="margin-top:0"><label for="m-feerate">판매수수료율</label>' +
              '<div class="desc">플랫폼이 가져가는 비율 (예: 스마트스토어 5.6 → 5.6%)</div>' +
              '<div class="unit-suffix"><input type="text" id="m-feerate" inputmode="decimal" value="' + FM.esc(m.feeRate) + '" placeholder="예: 5.6"><span class="sfx">%</span></div></div>' +
            '<div class="field" style="margin-top:0"><label for="m-payfee">결제수수료율</label>' +
              '<div class="desc">카드·간편결제(PG)가 가져가는 비율. 모르면 0</div>' +
              '<div class="unit-suffix"><input type="text" id="m-payfee" inputmode="decimal" value="' + FM.esc(m.payFeeRate) + '" placeholder="예: 0"><span class="sfx">%</span></div></div>' +
          '</div>' +
          '<div class="check-line"><input type="checkbox" id="m-feeincluded"' + (m.feeIncluded ? ' checked' : '') + '><label for="m-feeincluded">결제수수료가 판매수수료에 <b>이미 포함</b>되어 있습니다 (중복 계산 방지)</label></div>' +
          moneyField('m-ad', '상품당 광고비', '한 달 광고비를 판매량으로 나눈 값', m.ad, '예: 1,200') +
          moneyField('m-discount', '할인·쿠폰 부담금', '내가 부담한 할인 금액', m.discount, '예: 500') +
          moneyField('m-return', '반품·판매손실 예상 비용', '1개당 평균 반품·손실 비용', m.returnCost, '예: 300') +
          moneyField('m-other', '기타 판매비', '위에 없는 비용', m.other, '예: 0') +
        '</div>' +
        '<div id="margin-live"></div>' +
        '<div class="draft-note" id="margin-draft"></div>' +
        '<div class="btn-row">' +
          '<button type="submit" class="btn btn-primary">' + (editing ? '수정 저장' : '저장하기') + '</button>' +
          '<button type="button" class="btn btn-ghost" data-act="close">취소</button>' +
        '</div>' +
      '</form>' +
    '</div>';
  }

  function collect(form, editing) {
    var m = editing ? Object.assign({}, editing) : {};
    m.product = FM.byId('m-product').value.trim();
    m.price = String(FM.moneyVal(FM.byId('m-price')));
    m.unitCost = String(FM.moneyVal(FM.byId('m-unitcost')));
    m.qty = String(FM.moneyVal(FM.byId('m-qty')));
    m.packaging = String(FM.moneyVal(FM.byId('m-packaging')));
    m.shipping = String(FM.moneyVal(FM.byId('m-shipping')));
    m.feeRate = String(FM.toNum(FM.byId('m-feerate').value));
    m.payFeeRate = String(FM.toNum(FM.byId('m-payfee').value));
    m.feeIncluded = FM.byId('m-feeincluded').checked;
    m.ad = String(FM.moneyVal(FM.byId('m-ad')));
    m.discount = String(FM.moneyVal(FM.byId('m-discount')));
    m.returnCost = String(FM.moneyVal(FM.byId('m-return')));
    m.other = String(FM.moneyVal(FM.byId('m-other')));
    return m;
  }

  function liveHtml(m) {
    var r = FM.marginCalc(m);
    var cls = r.profit >= 0 ? 'green' : 'red';
    var zeroNote = '';
    if (r.price <= 0) {
      zeroNote = '<div class="note alert">판매가격을 적어야 이익과 이익률을 계산할 수 있습니다. (0원으로 나누지 않도록 계산을 멈춥니다.)</div>';
    } else if (r.marginRate !== null && r.marginRate < 0) {
      zeroNote = '<div class="note alert">이 조건에서는 <strong>팔수록 손해</strong>입니다. 판매가격·판매비·생산원가를 다시 확인해 보세요.</div>';
    }
    return '<div class="result-panel">' +
      '<h3>계산 결과</h3>' +
      '<div class="result-grid">' +
        '<div class="result-item"><div class="k">상품당 총판매 관련 비용</div><div class="v plain">' + FM.won(r.salesCost) + '</div><div class="s">수수료 ' + FM.won(r.feeAmount + r.payFeeAmount) + ' 포함</div></div>' +
        '<div class="result-item"><div class="k">상품당 총원가</div><div class="v plain">' + FM.won(r.totalCost) + '</div><div class="s">생산원가 + 판매비</div></div>' +
        '<div class="result-item"><div class="k">상품당 계산 이익</div><div class="v ' + cls + '">' + (r.price <= 0 ? '–' : (r.profit >= 0 ? '+' : '') + FM.won(r.profit)) + '</div><div class="s">' + (r.price <= 0 ? '판매가격을 입력하세요' : r.profit >= 0 ? '이익(남는 돈)' : '손실') + '</div></div>' +
        '<div class="result-item"><div class="k">판매가격 대비 이익률</div><div class="v ' + cls + '">' + (r.marginRate === null ? '–' : FM.pct(r.marginRate)) + '</div><div class="s">이익 ÷ 판매가격 (예: 36% = 1만 원짜리에서 3,600원 남음)</div></div>' +
        '<div class="result-item"><div class="k">예상 총매출</div><div class="v plain">' + FM.won(r.revenue) + '</div><div class="s">' + FM.num(r.qty) + '개 기준</div></div>' +
        '<div class="result-item"><div class="k">예상 총이익</div><div class="v ' + cls + '">' + (r.price <= 0 || r.qty <= 0 ? '–' : (r.profit >= 0 ? '+' : '') + FM.won(r.totalProfit)) + '</div><div class="s">' + (r.qty > 0 ? '예상 총비용 ' + FM.won(r.totalCostAll) : '예상 판매수량을 입력하세요') + '</div></div>' +
      '</div>' + zeroNote +
      '<div class="note">입력하지 않은 비용(세금, 감가상각, 인건비 일부 등)이 있으면 실제 순이익과 다를 수 있습니다. 판매수수료와 결제수수료가 겹치지 않도록 ‘이미 포함’ 여부를 확인해 주세요.</div>' +
    '</div>';
  }

  function wire() {
    var view = FM.byId('view');
    var newBtn = view.querySelector('[data-act="new"]');
    if (newBtn) newBtn.addEventListener('click', function () {
      S.open = true; S.editing = null;
      FM.renderMargin();
      var el = FM.byId('margin-form');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    view.querySelectorAll('[data-edit]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-edit');
        var m = records().filter(function (x) { return x.id === id; })[0];
        if (m) { S.open = true; S.editing = m; FM.renderMargin(); var el = FM.byId('margin-form'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      });
    });
    view.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-del');
        var m = records().filter(function (x) { return x.id === id; })[0];
        if (!m) return;
        FM.confirm({ title: '이 계산을 삭제할까요?', message: (m.product || '') + '\n삭제한 자료는 되돌릴 수 없습니다.', okLabel: '삭제', danger: true })
          .then(function (ok) {
            if (!ok) return;
            save(records().filter(function (x) { return x.id !== id; }));
            FM.toast('삭제했습니다.');
            FM.renderMargin();
          });
      });
    });
    view.querySelectorAll('[data-sim]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-sim');
        var m = records().filter(function (x) { return x.id === id; })[0];
        if (!m) return;
        FM.simPreset = m;
        location.hash = '#/sim';
      });
    });

    var form = FM.byId('margin-form-el');
    if (!form) return;
    FM.bindMoneyAll(form);
    var live = FM.byId('margin-live');
    function refresh() { live.innerHTML = liveHtml(collect(form, S.editing)); }
    refresh();
    form.addEventListener('input', refresh);
    form.addEventListener('change', refresh);

    var note = FM.byId('margin-draft');
    var draft = FM.loadDraft('margin');
    if (draft && draft.at && !S.editing) note.innerHTML = '<span class="dot"></span> 임시저장된 내용을 불러왔습니다 · ' + FM.esc(draft.at);
    if (!S.editing) FM.bindDraft(form, 'margin', function () { return collect(form, S.editing); }, note);

    form.querySelector('[data-act="load-cost"]').addEventListener('click', function () {
      var list = FM.load('costs', []) || [];
      if (!list.length) {
        FM.modal({ title: '생산원가 자료가 없습니다', message: '먼저 ‘생산원가 계산’에서 상품 원가를 계산해 저장해 주세요. 간단히 직접 적어도 됩니다.', okLabel: '확인', cancelLabel: null });
        return;
      }
      var html = '<div class="list">' + list.map(function (c) {
        var r = FM.costCalc(c);
        return '<button type="button" class="menu-btn" style="min-height:auto;padding:14px;align-items:flex-start;text-align:left" data-pick="' + FM.esc(c.id) + '">' +
          '<span style="font-size:16px">' + FM.esc(c.product || '(상품명 없음)') + '</span>' +
          '<span class="sub">1' + FM.esc(c.unit === '기타' ? (c.unitCustom || '개') : c.unit) + '당 ' + (r.perUnit === null ? '계산 불가' : FM.won(r.perUnit)) + '</span>' +
        '</button>';
      }).join('') + '</div>';
      var modal = FM.modal({ title: '생산원가에서 불러오기', html: html, okLabel: '닫기', cancelLabel: null });
      modal.box.querySelectorAll('[data-pick]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-pick');
          var c = list.filter(function (x) { return x.id === id; })[0];
          var r = FM.costCalc(c);
          if (r.perUnit === null) { FM.toast('상품화 수량이 없어 원가를 불러올 수 없습니다.'); return; }
          FM.byId('m-product').value = c.product || '';
          var uc = FM.byId('m-unitcost');
          uc.value = Math.round(r.perUnit).toLocaleString('ko-KR');
          FM.closeModal();
          refresh();
          FM.toast('생산원가를 불러왔습니다.');
        });
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var m = collect(form, S.editing);
      var ok = true;
      if (!m.product) { FM.byId('err-mproduct').classList.add('show'); ok = false; }
      else FM.byId('err-mproduct').classList.remove('show');
      if (!(FM.toNum(m.price) > 0)) { FM.byId('err-mprice').classList.add('show'); ok = false; }
      else FM.byId('err-mprice').classList.remove('show');
      if (FM.byId('m-unitcost').value.trim() === '') { FM.byId('err-mcost').classList.add('show'); ok = false; }
      else FM.byId('err-mcost').classList.remove('show');
      if (!ok) { FM.toast('빨간 표시된 항목을 확인해 주세요.'); return; }

      m.savedAt = FM.nowStamp();
      var list = records();
      if (S.editing) {
        m.id = S.editing.id;
        list = list.map(function (x) { return x.id === m.id ? m : x; });
      } else {
        m.id = FM.uid();
        list.push(m);
      }
      save(list);
      FM.clearDraft('margin');
      S.open = false; S.editing = null;
      FM.marginPreset = null;
      FM.toast('판매 수익 계산을 저장했습니다.');
      FM.renderMargin();
    });

    form.querySelectorAll('[data-act="close"]').forEach(function (b) {
      b.addEventListener('click', function () { S.open = false; S.editing = null; FM.renderMargin(); });
    });
  }
})();
