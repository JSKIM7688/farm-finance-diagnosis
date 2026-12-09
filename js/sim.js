/* 7. 수익 개선 시뮬레이션 */
window.FM = window.FM || {};

(function () {
  'use strict';

  function defaults() {
    var preset = FM.simPreset;
    var saved = FM.load('sim', null);
    var m = preset || saved;
    if (!m) {
      var margins = FM.load('margins', []) || [];
      if (margins.length) m = margins[margins.length - 1];
    }
    var base = {
      product: m ? (m.product || '') : '',
      price: m ? String(FM.toNum(m.price)) : '',
      cost: m ? String(FM.toNum(m.unitCost)) : '',
      packaging: m ? String(FM.toNum(m.packaging)) : '',
      shipping: m ? String(FM.toNum(m.shipping)) : '',
      feeRate: m ? String(FM.toNum(m.feeRate)) : '',
      ad: m ? String(FM.toNum(m.ad)) : '',
      qty: m ? String(FM.toNum(m.qty)) : ''
    };
    if (saved) {
      base = Object.assign(base, {
        product: saved.product || base.product,
        price: saved.price || base.price,
        cost: saved.cost || base.cost,
        packaging: saved.packaging || base.packaging,
        shipping: saved.shipping || base.shipping,
        feeRate: saved.feeRate || base.feeRate,
        ad: saved.ad || base.ad,
        qty: saved.qty || base.qty
      });
      if (saved.newPrice !== undefined) {
        base.newPrice = saved.newPrice;
        base.newCost = saved.newCost;
        base.newPackaging = saved.newPackaging;
        base.newShipping = saved.newShipping;
        base.newFeeRate = saved.newFeeRate;
        base.newAd = saved.newAd;
        base.newQty = saved.newQty;
      }
    }
    if (base.newPrice === undefined) {
      base.newPrice = base.price;
      base.newCost = base.cost;
      base.newPackaging = base.packaging;
      base.newShipping = base.shipping;
      base.newFeeRate = base.feeRate;
      base.newAd = base.ad;
      base.newQty = base.qty;
    }
    return base;
  }

  function calc(o) {
    var price = FM.toNum(o.price);
    var qty = FM.toNum(o.qty);
    var perCost = FM.toNum(o.cost) + FM.toNum(o.packaging) + FM.toNum(o.shipping) + FM.toNum(o.ad) + price * FM.toNum(o.feeRate) / 100;
    var revenue = price * qty;
    var totalCost = perCost * qty;
    var profit = revenue - totalCost;
    return { revenue: revenue, cost: totalCost, profit: profit, rate: revenue > 0 ? (profit / revenue) * 100 : null, perCost: perCost, perProfit: price - perCost };
  }

  function moneyInput(id, label, value, ph, prefix, unit) {
    var input = '<input type="text" id="' + id + '" data-money data-' + prefix + ' value="' + (value !== '' ? FM.toNum(value).toLocaleString('ko-KR') : '') + '" placeholder="' + FM.esc(ph || '') + '">';
    var wrap = unit
      ? '<div class="unit-suffix">' + input + '<span class="sfx">' + FM.esc(unit) + '</span></div>'
      : '<div class="money-wrap">' + input + '</div>';
    return '<div class="field"><label for="' + id + '">' + label + '</label>' + wrap + '</div>';
  }

  FM.renderSim = function () {
    var d = defaults();
    FM.simPreset = null;
    var view = FM.byId('view');

    function column(prefix, title, badge, vals) {
      return '<div class="card" style="margin-top:12px">' +
        '<div style="display:flex;align-items:center;gap:8px"><h3 class="card-title" style="flex:1">' + title + '</h3><span class="badge gray">' + badge + '</span></div>' +
        '<div class="field-grid two" style="margin-top:12px">' +
          moneyInput('sim-' + prefix + '-price', '판매가격', vals.price, '예: 15,900', prefix) +
          moneyInput('sim-' + prefix + '-cost', '생산원가', vals.cost, '예: 3,790', prefix) +
          moneyInput('sim-' + prefix + '-packaging', '포장비', vals.packaging, '예: 700', prefix) +
          moneyInput('sim-' + prefix + '-shipping', '배송비', vals.shipping, '예: 2,800', prefix) +
          '<div class="field"><label for="sim-' + prefix + '-feeRate">판매수수료율</label><div class="unit-suffix"><input type="text" id="sim-' + prefix + '-feeRate" inputmode="decimal" data-' + prefix + '="feeRate" value="' + FM.esc(vals.feeRate) + '" placeholder="예: 5.6"><span class="sfx">%</span></div></div>' +
          moneyInput('sim-' + prefix + '-ad', '광고비(1개당)', vals.ad, '예: 1,200', prefix) +
          moneyInput('sim-' + prefix + '-qty', '예상 판매수량', vals.qty, '예: 120', prefix, '개') +
        '</div>' +
      '</div>';
    }

    view.innerHTML =
      '<div class="card">' +
        '<h2 class="card-title">' + FM.icons.sim + ' 수익 개선 시뮬레이션</h2>' +
        '<p class="card-sub">가격·비용·판매량을 바꾸면 수익이 어떻게 달라지는지 <strong>현재 조건과 나란히</strong> 비교합니다.</p>' +
        '<div class="field" style="margin-top:12px"><label for="sim-product">상품명</label>' +
          '<input type="text" id="sim-product" value="' + FM.esc(d.product || '') + '" placeholder="예: 딸기 1kg 박스"></div>' +
        '<div class="note">판매가격을 올리면 판매량이 줄 수 있습니다. <strong>변경 후 예상 판매수량을 꼭 함께 조정</strong>해 보세요.</div>' +
      '</div>' +
      column('base', '현재 조건', '지금', { price: d.price, cost: d.cost, packaging: d.packaging, shipping: d.shipping, feeRate: d.feeRate, ad: d.ad, qty: d.qty }) +
      column('new', '변경 후 조건', '바꿔 보기', { price: d.newPrice, cost: d.newCost, packaging: d.newPackaging, shipping: d.newShipping, feeRate: d.newFeeRate, ad: d.newAd, qty: d.newQty }) +
      '<div id="sim-result"></div>' +
      '<div class="btn-row"><button type="button" class="btn btn-ghost" data-act="reset">변경 후 조건을 현재 조건과 같게</button></div>' +
      '<p class="floor-note">입력값은 자동 저장됩니다.</p>';

    var productEl = FM.byId('sim-product');

    function gather() {
      function v(prefix, f) {
        var el = FM.byId('sim-' + prefix + '-' + f);
        return el ? (f === 'feeRate' ? FM.toNum(el.value) : FM.moneyVal(el)) : 0;
      }
      return {
        product: productEl.value,
        price: v('base', 'price'), cost: v('base', 'cost'), packaging: v('base', 'packaging'),
        shipping: v('base', 'shipping'), feeRate: v('base', 'feeRate'), ad: v('base', 'ad'), qty: v('base', 'qty'),
        newPrice: v('new', 'price'), newCost: v('new', 'cost'), newPackaging: v('new', 'packaging'),
        newShipping: v('new', 'shipping'), newFeeRate: v('new', 'feeRate'), newAd: v('new', 'ad'), newQty: v('new', 'qty')
      };
    }

    function refresh() {
      var g = gather();
      var now = calc({ price: g.price, cost: g.cost, packaging: g.packaging, shipping: g.shipping, feeRate: g.feeRate, ad: g.ad, qty: g.qty });
      var next = calc({ price: g.newPrice, cost: g.newCost, packaging: g.newPackaging, shipping: g.newShipping, feeRate: g.newFeeRate, ad: g.newAd, qty: g.newQty });
      var dProfit = next.profit - now.profit;
      var dRate = (now.rate === null || next.rate === null) ? null : next.rate - now.rate;
      var changed = Math.abs(dProfit) > 0.5;
      var box = FM.byId('sim-result');
      box.innerHTML = '<div class="card section-gap">' +
        '<h3 class="card-title">변경 전후 비교</h3>' +
        '<div class="table-scroll"><table class="data"><thead><tr><th>항목</th><th class="num">현재</th><th class="num">변경 후</th><th class="num">차이</th></tr></thead><tbody>' +
          '<tr><td>매출</td><td class="num">' + FM.won(now.revenue) + '</td><td class="num">' + FM.won(next.revenue) + '</td><td class="num">' + diffText(next.revenue - now.revenue) + '</td></tr>' +
          '<tr><td>비용</td><td class="num">' + FM.won(now.cost) + '</td><td class="num">' + FM.won(next.cost) + '</td><td class="num">' + diffText(next.cost - now.cost) + '</td></tr>' +
          '<tr class="total-row"><td>이익</td><td class="num">' + FM.won(now.profit) + '</td><td class="num">' + FM.won(next.profit) + '</td><td class="num" style="color:' + (dProfit < 0 ? '#c0271f' : '#1f7a4a') + '">' + diffText(dProfit) + '</td></tr>' +
          '<tr><td>이익률</td><td class="num">' + (now.rate === null ? '–' : FM.pct(now.rate)) + '</td><td class="num">' + (next.rate === null ? '–' : FM.pct(next.rate)) + '</td><td class="num">' + (dRate === null ? '–' : (dRate >= 0 ? '+' : '') + dRate.toFixed(1) + '%p') + '</td></tr>' +
          '<tr><td>1개당 이익</td><td class="num">' + FM.won(now.perProfit) + '</td><td class="num">' + FM.won(next.perProfit) + '</td><td class="num">' + diffText(next.perProfit - now.perProfit) + '</td></tr>' +
        '</tbody></table></div>' +
        '<div class="result-grid" style="margin-top:12px">' +
          '<div class="result-item wide"><div class="k">이익 증가·감소 금액</div><div class="v ' + (dProfit < 0 ? 'red' : 'green') + '">' + (dProfit >= 0 ? '+' : '') + FM.won(dProfit) + '</div>' +
          '<div class="s">' + (!changed ? '현재와 같은 조건입니다. 값을 바꿔 보세요.' : dProfit > 0 ? '이 조건으로 바꾸면 이만큼 더 남습니다.' : '이 조건으로 바꾸면 이만큼 줄어듭니다.') + '</div></div>' +
        '</div>' +
        '<div class="note warn">이 계산은 판매량이 실제로 그대로 유지된다고 가정한 참고값입니다. 가격을 올리면 판매량이 줄 수 있으므로 <strong>변경 후 예상 판매수량을 함께 조정</strong>해 보세요.</div>' +
      '</div>';
      FM.store('sim', g);
    }

    function diffText(v) {
      if (Math.abs(v) < 0.5) return '0원';
      return (v > 0 ? '+' : '-') + FM.won(Math.abs(v));
    }

    view.querySelectorAll('[data-base], [data-new]').forEach(function (el) { FM.bindMoney(el); });
    FM.bindMoney(productEl);
    view.addEventListener('input', refresh);
    productEl.addEventListener('input', function () {
      var g = gather();
      FM.store('sim', g);
    });
    refresh();

    view.querySelector('[data-act="reset"]').addEventListener('click', function () {
      ['price', 'cost', 'packaging', 'shipping', 'feeRate', 'ad', 'qty'].forEach(function (f) {
        var b = FM.byId('sim-base-' + f);
        var n = FM.byId('sim-new-' + f);
        if (b && n) n.value = b.value;
      });
      refresh();
      FM.toast('변경 후 조건을 현재 조건과 같게 했습니다.');
    });
  };
})();
