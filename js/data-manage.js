/* 11. 데이터 관리 · 실습 모드 · 백업/복원 */
window.FM = window.FM || {};

(function () {
  'use strict';

  var DATA_KEYS = ['info', 'diagnosis', 'ledger', 'costs', 'margins', 'channels', 'sim', 'plans', 'checklist'];
  var DRAFT_KEYS = ['draft.info', 'draft.diagnosis', 'draft.ledger', 'draft.cost', 'draft.margin', 'draft.plan'];

  function usageBytes() {
    var prefix = FM.prefix();
    var total = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(prefix) === 0) {
          total += (k.length + (localStorage.getItem(k) || '').length) * 2;
        }
      }
    } catch (e) {}
    return total;
  }

  function clearPrefix(prefix) {
    try {
      var keys = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(prefix) === 0) keys.push(k);
      }
      keys.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) {}
  }

  /* ---------- 실습 데이터 ---------- */
  FM.loadDemoData = function () {
    var apply = function () {
      var demo = FM.demoData();
      FM.setMode('demo');
      Object.keys(demo).forEach(function (k) { FM.store(k, demo[k]); });
      FM.toast('실습용 데이터를 불러왔습니다. 실제 자료와 섞이지 않습니다.');
      location.hash = '#/';
      FM.render();
    };
    if (FM.mode() === 'real') {
      var hasReal = DATA_KEYS.some(function (k) { return FM.load(k, null) !== null; });
      if (hasReal) {
        FM.confirm({
          title: '실습 모드로 들어갈까요?',
          message: '실습용 데이터는 실제 농장 자료와 완전히 분리된 저장 공간에 들어갑니다. 실제 자료는 그대로 보존되고, 실습 모드를 나가면 다시 보입니다.',
          okLabel: '실습 모드 시작'
        }).then(function (ok) { if (ok) apply(); });
      } else apply();
    } else apply();
  };

  FM.exitDemo = function () {
    FM.setMode('real');
    FM.toast('실습 모드를 나왔습니다. 실제 농장 자료로 돌아갑니다.');
    location.hash = '#/';
    FM.render();
  };

  /* ---------- 화면 ---------- */
  FM.renderData = function () {
    var mode = FM.mode();
    var kb = (usageBytes() / 1024).toFixed(1);
    var entries = FM.load('ledger', []) || [];
    var costs = FM.load('costs', []) || [];
    var ch = FM.load('channels', null);

    FM.byId('view').innerHTML =
      '<div class="card">' +
        '<h2 class="card-title">' + FM.icons.data + ' 데이터 관리</h2>' +
        '<p class="card-sub">농장 경영자료는 이 기기의 브라우저 저장 공간에만 들어가며, 외부 서버나 AI로 자동 전송되지 않습니다.</p>' +
        '<div class="result-grid" style="margin-top:12px">' +
          '<div class="result-item"><div class="k">현재 저장 모드</div><div class="v ' + (mode === 'demo' ? 'red' : 'green') + '">' + (mode === 'demo' ? '실습 모드' : '실제 자료') + '</div><div class="s">' + (mode === 'demo' ? '실습용 저장 공간을 쓰고 있습니다' : '내 농장 자료 저장 공간') + '</div></div>' +
          '<div class="result-item"><div class="k">현재 사용 용량</div><div class="v plain">' + kb + ' KB</div><div class="s">브라우저 저장 한도 내</div></div>' +
        '</div>' +
        '<div class="note warn">브라우저 캐시·저장 데이터를 지우거나, 다른 기기로 바꾸면 자료가 사라집니다. 중요한 자료는 아래 <strong>JSON 백업</strong>을 받아 두세요. 스마트폰과 컴퓨터 사이의 자동 공유는 지원하지 않습니다(개인정보 보호를 위해 서버에 저장하지 않음).</div>' +
      '</div>' +

      '<div class="card section-gap">' +
        '<h3 class="card-title">🧪 실습용 데이터</h3>' +
        '<p class="card-sub">처음 쓰는 분이 기능을 익힐 수 있도록 만든 가상의 농장(햇살드림 농장) 자료입니다. 실제 자료와 저장 공간이 완전히 분리됩니다.</p>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-soft" data-act="load-demo">실습용 데이터 불러오기</button>' +
          '<button type="button" class="btn btn-ghost" data-act="reset-demo">실습용 데이터 초기화</button>' +
        '</div>' +
        (mode === 'demo' ? '<div class="note">지금 <b>실습 모드</b>입니다. 위쪽 ‘실습 모드 나가기’를 누르면 실제 자료로 돌아갑니다.</div>' : '') +
      '</div>' +

      '<div class="card section-gap">' +
        '<h3 class="card-title">💾 백업과 복원</h3>' +
        '<p class="card-sub">전체 자료를 파일 하나(JSON)로 저장해 두면, 기기가 바뀌거나 브라우저를 정리해도 다시 불러올 수 있습니다.</p>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-primary" data-act="backup">전체 데이터 JSON 백업</button>' +
          '<button type="button" class="btn btn-ghost" data-act="restore">백업 파일에서 복원</button>' +
        '</div>' +
        '<input type="file" id="restore-file" accept="application/json,.json" style="display:none">' +
        '<div class="note">복원하면 지금 저장된 자료를 백업 파일의 내용으로 바꿉니다. 복원 전에 현재 자료를 먼저 백업해 두시길 권합니다.</div>' +
      '</div>' +

      '<div class="card section-gap">' +
        '<h3 class="card-title">📄 CSV로 내보내기</h3>' +
        '<p class="card-sub">엑셀에서 열어 볼 수 있는 표 파일입니다. 한글이 깨지지 않도록 UTF-8 형식으로 저장합니다.</p>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-ghost" data-act="csv-ledger">간편장부 (' + entries.length + '건)</button>' +
          '<button type="button" class="btn btn-ghost" data-act="csv-cost">생산원가 (' + costs.length + '건)</button>' +
          '<button type="button" class="btn btn-ghost" data-act="csv-channel">판매채널 비교</button>' +
        '</div>' +
      '</div>' +

      '<div class="card section-gap">' +
        '<h3 class="card-title">🗑 전체 데이터 삭제</h3>' +
        '<p class="card-sub">' + (mode === 'demo' ? '실습 모드' : '실제 모드') + '의 모든 자료를 이 브라우저에서 지웁니다. 되돌릴 수 없습니다.</p>' +
        '<div class="btn-row"><button type="button" class="btn btn-danger" data-act="delete-all">전체 데이터 삭제</button></div>' +
      '</div>' +

      '<div class="card section-gap">' +
        '<h3 class="card-title">이 앱의 파일 구성</h3>' +
        '<p class="card-sub">이 웹앱은 <b>index.html</b>, <b>styles.css</b>, <b>js/</b> 폴더의 파일로만 이루어져 있습니다. 서버 프로그램이나 데이터베이스가 없어 무료로 운영할 수 있으며, 폴더를 그대로 보관하면 소스코드 백업이 됩니다.</p>' +
      '</div>' +
      '<p class="floor-note">AI 농장 경영관리 도우미 · 자료는 이 기기에만 저장됩니다.</p>';

    wire();
  };

  function wire() {
    var view = FM.byId('view');
    view.querySelector('[data-act="load-demo"]').addEventListener('click', function () { FM.loadDemoData(); });
    view.querySelector('[data-act="reset-demo"]').addEventListener('click', function () {
      FM.confirm({
        title: '실습용 데이터를 초기화할까요?',
        message: '실습 모드에 저장된 자료만 지웁니다. 실제 농장 자료는 지워지지 않습니다.',
        okLabel: '실습 자료 지우기', danger: true
      }).then(function (ok) {
        if (!ok) return;
        clearPrefix(FM.PREFIX.demo);
        FM.toast('실습용 데이터를 초기화했습니다.');
        FM.renderData();
      });
    });

    view.querySelector('[data-act="backup"]').addEventListener('click', function () {
      var data = {};
      DATA_KEYS.forEach(function (k) {
        var v = FM.load(k, null);
        if (v !== null) data[k] = v;
      });
      var payload = {
        app: 'AI 농장 경영관리 도우미',
        format: 'farm-manager-backup',
        version: 1,
        mode: FM.mode(),
        exportedAt: FM.nowStamp(),
        data: data
      };
      FM.download('농장경영자료_백업_' + FM.todayISO().replace(/-/g, '') + '.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
      FM.toast('백업 파일을 저장했습니다.');
    });

    view.querySelector('[data-act="restore"]').addEventListener('click', function () {
      FM.byId('restore-file').click();
    });
    var fileInput = FM.byId('restore-file');
    fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        var payload;
        try { payload = JSON.parse(String(reader.result)); }
        catch (e) { FM.toast('백업 파일을 읽을 수 없습니다. JSON 파일인지 확인해 주세요.'); return; }
        if (!payload || payload.format !== 'farm-manager-backup' || !payload.data) {
          FM.toast('이 앱의 백업 파일이 아닙니다.'); return;
        }
        FM.confirm({
          title: '백업 파일로 복원할까요?',
          message: '현재 자료를 백업 파일의 내용으로 바꿉니다.\n백업 시각: ' + (payload.exportedAt || '알 수 없음') + '\n\n복원 후에는 되돌릴 수 없으니, 먼저 현재 자료를 백업해 두시길 권합니다.',
          okLabel: '복원하기', danger: true
        }).then(function (ok) {
          if (!ok) return;
          var data = payload.data;
          DATA_KEYS.forEach(function (k) {
            if (data[k] !== undefined) FM.store(k, data[k]);
            else FM.removeKey(k);
          });
          FM.toast('백업 파일에서 복원했습니다.');
          FM.renderData();
        });
      };
      reader.readAsText(f, 'utf-8');
      fileInput.value = '';
    });

    view.querySelector('[data-act="csv-ledger"]').addEventListener('click', function () { FM.exportLedgerCSV(FM.load('ledger', []) || [], '간편장부_전체_' + FM.todayISO().replace(/-/g, '')); });

    view.querySelector('[data-act="csv-cost"]').addEventListener('click', function () {
      var list = FM.load('costs', []) || [];
      if (!list.length) { FM.toast('내보낼 생산원가 자료가 없습니다.'); return; }
      var rows = [['상품명', '작기', '단위', '총생산비', '자가노동비', '상품화율(%)', '1개당 원가(포함)', '1개당 원가(제외)', '미확인 비용 수']];
      list.forEach(function (c) {
        var r = FM.costCalc(c);
        var u = c.unit === '기타' ? (c.unitCustom || '개') : (c.unit || '개');
        rows.push([c.product, c.season, u, Math.round(r.totalWithSelf), Math.round(r.selfLabor),
          r.commercialRate === null ? '' : r.commercialRate.toFixed(1),
          r.perUnit === null ? '' : Math.round(r.perUnit), r.perUnitNoSelf === null ? '' : Math.round(r.perUnitNoSelf), r.unknownCount]);
      });
      FM.download('생산원가_' + FM.todayISO().replace(/-/g, '') + '.csv', FM.toCSV(rows), 'text/csv;charset=utf-8');
      FM.toast('CSV 파일을 저장했습니다.');
    });

    view.querySelector('[data-act="csv-channel"]').addEventListener('click', function () {
      var d = FM.load('channels', null);
      if (!d || !d.rows || !d.rows.some(function (r) { return FM.toNum(r.price) > 0; })) { FM.toast('내보낼 채널 자료가 없습니다.'); return; }
      var rows = [['판매채널', '판매가격', '생산원가', '포장비', '배송비', '판매수수료율(%)', '광고비', '기타비용', '1개당 이익', '이익률(%)', '예상 판매수량', '예상 총매출', '예상 총이익', '노동시간']];
      d.rows.forEach(function (r) {
        if (!(FM.toNum(r.price) > 0)) return;
        var c = FM.channelCalc(r);
        rows.push([r.name, c.price, FM.toNum(r.cost), FM.toNum(r.packaging), FM.toNum(r.shipping), FM.toNum(r.feeRate), FM.toNum(r.ad), FM.toNum(r.other),
          Math.round(c.profit), c.marginRate === null ? '' : c.marginRate.toFixed(1), c.qty, Math.round(c.revenue), Math.round(c.totalProfit), c.hours]);
      });
      FM.download('판매채널비교_' + FM.todayISO().replace(/-/g, '') + '.csv', FM.toCSV(rows), 'text/csv;charset=utf-8');
      FM.toast('CSV 파일을 저장했습니다.');
    });

    view.querySelector('[data-act="delete-all"]').addEventListener('click', function () {
      FM.confirm({
        title: '정말 모든 자료를 삭제할까요?',
        message: (FM.mode() === 'demo' ? '실습 모드' : '실제 모드') + '의 기본정보·진단·장부·원가·수익·채널·개선계획이 모두 사라집니다.\n\n삭제한 자료는 되돌릴 수 없습니다. 필요하면 먼저 JSON 백업을 받아 두세요.',
        okLabel: '모두 삭제', danger: true
      }).then(function (ok) {
        if (!ok) return;
        clearPrefix(FM.prefix());
        FM.toast('모든 자료를 삭제했습니다.');
        FM.renderData();
      });
    });
  }
})();
