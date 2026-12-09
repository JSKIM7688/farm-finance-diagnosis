/* 6. 판매채널별 수익성 비교 */
window.FM = window.FM || {};

(function () {
  'use strict';

  function data() {
    var d = FM.load('channels', null);
    if (!d || !d.rows || !d.rows.length) {
      d = { product: '', rows: FM.CHANNEL_NAMES.map(function (n) { return FM.blankChannelRow(n); }) };
      FM.store('channels', d);
    } else if (d.rows.length !== 8) {
      d.rows = FM.CHANNEL_NAMES.map(function (n, i) {
        return d.rows[i] || FM.blankChannelRow(n);
      });
    }
    return d;
  }

  function save(d) { FM.store('channels', d); }

  FM.renderChannels = function () {
    var d = data();
    var view = FM.byId('view');

    view.innerHTML =
      '<div class="card">' +
        '<h2 class="card-title">' + FM.icons.channel + ' 어디에 팔면 유리할까?</h2>' +
        '<p class="card-sub">같은 농산물을 여러 판매채널에서 팔 때, 채널마다 남는 이익과 드는 노동시간을 비교합니다. 각 채널을 눌러 숫자를 넣어 보세요.</p>' +
        '<div class="field" style="margin-top:12px"><label for="ch-product">비교할 상품명</label>' +
          '<div class="desc">예: 딸기(설향) 1kg 박스 — 모든 채널에 같은 상품을 넣어 주세요.</div>' +
          '<input type="text" id="ch-product" value="' + FM.esc(d.product) + '" placeholder="예: 딸기 1kg 박스"></div>' +
        '<div class="note">판매수수료는 <strong>판매가격에 대한 %</strong>로 넣습니다. 예: 스마트스토어 5.6% → 5.6</div>' +
      '</div>' +

      '<div class="section-gap">' +
        d.rows.map(function (row, i) {
          var calc = FM.channelCalc(row);
          var hasData = FM.toNum(row.price) > 0;
          return '<details class="card" style="margin-top:10px"' + (i === 0 && !hasAnyData(d) ? ' open' : '') + '>' +
            '<summary style="cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
              '<span style="font-weight:800;font-size:16.5px">' + FM.esc(row.name) + '</span>' +
              (hasData
                ? '<span class="badge ' + (calc.profit >= 0 ? 'green' : 'red') + '" style="margin-left:auto">1개당 ' + (calc.profit >= 0 ? '+' : '') + FM.won(calc.profit) + '</span>'
                : '<span class="badge gray" style="margin-left:auto">입력 전</span>') +
              '<span class="muted small">▾</span>' +
            '</summary>' +
            '<div class="field-grid two" style="margin-top:14px">' +
              '<div class="field" style="margin-top:0"><label for="ch-' + i + '-price">판매가격</label><div class="money-wrap"><input type="text" id="ch-' + i + '-price" data-money data-ch="' + i + '" data-f="price" value="' + moneyStr(row.price) + '" placeholder="예: 15,900"></div></div>' +
              '<div class="field" style="margin-top:0"><label for="ch-' + i + '-cost">생산원가</label><div class="money-wrap"><input type="text" id="ch-' + i + '-cost" data-money data-ch="' + i + '" data-f="cost" value="' + moneyStr(row.cost) + '" placeholder="예: 3,790"></div></div>' +
              '<div class="field" style="margin-top:0"><label for="ch-' + i + '-packaging">포장비</label><div class="money-wrap"><input type="text" id="ch-' + i + '-packaging" data-money data-ch="' + i + '" data-f="packaging" value="' + moneyStr(row.packaging) + '" placeholder="예: 700"></div></div>' +
              '<div class="field" style="margin-top:0"><label for="ch-' + i + '-shipping">배송비(내가 부담)</label><div class="money-wrap"><input type="text" id="ch-' + i + '-shipping" data-money data-ch="' + i + '" data-f="shipping" value="' + moneyStr(row.shipping) + '" placeholder="예: 2,800"></div></div>' +
              '<div class="field" style="margin-top:0"><label for="ch-' + i + '-feeRate">판매수수료율</label><div class="unit-suffix"><input type="text" id="ch-' + i + '-feeRate" inputmode="decimal" data-ch="' + i + '" data-f="feeRate" value="' + FM.esc(row.feeRate) + '" placeholder="예: 5.6"><span class="sfx">%</span></div></div>' +
              '<div class="field" style="margin-top:0"><label for="ch-' + i + '-ad">광고비(1개당)</label><div class="money-wrap"><input type="text" id="ch-' + i + '-ad" data-money data-ch="' + i + '" data-f="ad" value="' + moneyStr(row.ad) + '" placeholder="예: 1,200"></div></div>' +
              '<div class="field" style="margin-top:0"><label for="ch-' + i + '-other">기타 비용</label><div class="money-wrap"><input type="text" id="ch-' + i + '-other" data-money data-ch="' + i + '" data-f="other" value="' + moneyStr(row.other) + '" placeholder="예: 0"></div></div>' +
              '<div class="field" style="margin-top:0"><label for="ch-' + i + '-qty">예상 판매수량</label><div class="unit-suffix"><input type="text" id="ch-' + i + '-qty" data-money data-ch="' + i + '" data-f="qty" value="' + moneyStr(row.qty) + '" placeholder="예: 40"><span class="sfx">개</span></div></div>' +
              '<div class="field" style="margin-top:0"><label for="ch-' + i + '-hours">판매·배송에 드는 노동시간</label><div class="unit-suffix"><input type="text" id="ch-' + i + '-hours" data-money data-ch="' + i + '" data-f="hours" value="' + moneyStr(row.hours) + '" placeholder="예: 12"><span class="sfx">시간</span></div></div>' +
            '</div>' +
            '<div class="small muted" style="margin-top:10px">이 채널 1개당 이익: <b style="color:' + (calc.profit < 0 ? '#c0271f' : '#1f7a4a') + '">' + (FM.toNum(row.price) > 0 ? (calc.profit >= 0 ? '+' : '') + FM.won(calc.profit) + (calc.marginRate === null ? '' : ' (' + FM.pct(calc.marginRate) + ')') : '판매가격을 넣으면 계산됩니다') + '</b></div>' +
          '</details>';
        }).join('') +
      '</div>' +

      '<div id="ch-results"></div>' +
      '<p class="floor-note">입력하는 대로 자동 저장됩니다. 자료는 이 기기의 브라우저에만 저장됩니다.</p>';

    var productEl = FM.byId('ch-product');
    productEl.addEventListener('input', function () {
      var dd = data(); dd.product = productEl.value; save(dd);
    });

    view.querySelectorAll('[data-ch]').forEach(function (el) {
      FM.bindMoney(el);
      el.addEventListener('input', function () {
        var dd = data();
        var idx = Number(el.getAttribute('data-ch'));
        var f = el.getAttribute('data-f');
        dd.rows[idx][f] = f === 'feeRate' ? String(FM.toNum(el.value)) : String(FM.moneyVal(el));
        save(dd);
        refreshResults(dd);
      });
    });

    refreshResults(d);
  };

  function moneyStr(v) {
    if (v === '' || v === null || v === undefined) return '';
    var n = FM.toNum(v);
    return n ? n.toLocaleString('ko-KR') : (String(v) === '0' ? '0' : '');
  }

  function hasAnyData(d) {
    return d.rows.some(function (r) { return FM.toNum(r.price) > 0; });
  }

  function refreshResults(d) {
    var box = FM.byId('ch-results');
    if (!box) return;
    var rows = d.rows.map(function (r) { return { row: r, calc: FM.channelCalc(r) }; })
      .filter(function (x) { return FM.toNum(x.row.price) > 0; });
    if (!rows.length) {
      box.innerHTML = '<div class="card section-gap"><div class="empty"><div class="big">📊</div><p style="margin-top:6px">채널에 판매가격을 넣으면<br>비교 표와 그래프가 여기에 나타납니다.</p></div></div>';
      return;
    }

    var maxAbs = 1;
    rows.forEach(function (x) { maxAbs = Math.max(maxAbs, Math.abs(x.calc.profit)); });

    var bars = rows.map(function (x) {
      var pct = (Math.abs(x.calc.profit) / maxAbs) * 100;
      return '<div class="bar-row"><span class="lab">' + FM.esc(x.row.name) + '</span>' +
        '<span class="bar-track"><span class="bar-fill" style="width:' + pct.toFixed(1) + '%;background:' + (x.calc.profit < 0 ? '#c0271f' : '#248a54') + '"></span></span>' +
        '<span class="val">' + (x.calc.profit >= 0 ? '+' : '') + FM.won(x.calc.profit) + '</span></div>';
    }).join('');

    var table = '<div class="table-scroll"><table class="data"><thead><tr>' +
      '<th>판매채널</th><th class="num">판매가</th><th class="num">1개당 이익</th><th class="num">이익률</th><th class="num">예상 총매출</th><th class="num">예상 총이익</th><th class="num">노동시간</th>' +
      '</tr></thead><tbody>' + rows.map(function (x) {
        return '<tr><td><b>' + FM.esc(x.row.name) + '</b></td>' +
          '<td class="num">' + FM.won(x.calc.price) + '</td>' +
          '<td class="num" style="color:' + (x.calc.profit < 0 ? '#c0271f' : '#1f7a4a') + '"><b>' + (x.calc.profit >= 0 ? '+' : '') + FM.won(x.calc.profit) + '</b></td>' +
          '<td class="num">' + (x.calc.marginRate === null ? '–' : FM.pct(x.calc.marginRate)) + '</td>' +
          '<td class="num">' + FM.won(x.calc.revenue) + '</td>' +
          '<td class="num">' + FM.won(x.calc.totalProfit) + '</td>' +
          '<td class="num">' + FM.num(x.calc.hours) + '시간</td></tr>';
      }).join('') + '</tbody></table></div>';

    var sorted = rows.slice().sort(function (a, b) { return b.calc.profit - a.calc.profit; });
    var best = sorted[0];
    var bestPerHour = rows.slice().sort(function (a, b) {
      var ah = a.calc.hours > 0 ? a.calc.totalProfit / a.calc.hours : -Infinity;
      var bh = b.calc.hours > 0 ? b.calc.totalProfit / b.calc.hours : -Infinity;
      return bh - ah;
    })[0];

    box.innerHTML =
      '<div class="card section-gap">' +
        '<h3 class="card-title">채널별 비교 결과</h3>' +
        '<p class="card-sub">' + (d.product ? FM.esc(d.product) + ' 기준 · ' : '') + '숫자를 넣은 채널만 표시됩니다.</p>' +
        '<div class="chart-card"><h4>1개당 이익 비교</h4><div class="bars">' + bars + '</div><div class="chart-legend"><span>빨간 막대는 손실(팔수록 손해)입니다.</span></div></div>' +
        '<div class="chart-card"><h4>자세한 비교 표</h4>' + table + '</div>' +
        '<div class="note">1개당 이익: <b>' + FM.esc(best.row.name) + '</b> (' + (best.calc.profit >= 0 ? '+' : '') + FM.won(best.calc.profit) + ')<br>' +
          '노동시간까지 생각한 시간당 이익: <b>' + FM.esc(bestPerHour.row.name) + '</b> (' + (bestPerHour.calc.hours > 0 ? FM.won(bestPerHour.calc.totalProfit / bestPerHour.calc.hours) + '/시간' : '노동시간 미입력') + ')</div>' +
        '<div class="note warn"><strong>상품당 이익이 높은 채널이 반드시 가장 좋은 채널은 아닙니다.</strong> 그 채널에서 <b>판매 가능한 양</b>이 얼마나 되는지, <b>노동시간</b>이 얼마나 드는지, <b>거래가 안정적인지</b>를 함께 보셔야 합니다. 예를 들어 직거래는 이익이 높아도 하루에 팔 수 있는 양이 적을 수 있습니다.</div>' +
      '</div>';
  }
})();
