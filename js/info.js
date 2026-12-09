/* 1. 농장 기본정보 */
window.FM = window.FM || {};

(function () {
  'use strict';

  var FIELDS = [
    { key: 'farmName', label: '농장명', desc: '농장 이름을 적어 주세요.', ex: '예: 햇살드림 농장', ph: '햇살드림 농장' },
    { key: 'region', label: '농장 소재 지역', desc: '농장이 있는 지역을 적어 주세요.', ex: '예: 전라남도 여수시 돌산읍', ph: '전라남도 여수시 돌산읍' },
    { key: 'crops', label: '주요 생산 품목', desc: '주로 재배하는 작물을 적어 주세요. 여러 개면 쉼표로 구분합니다.', ex: '예: 딸기(설향), 방울토마토', ph: '딸기, 방울토마토' },
    { key: 'area', label: '재배면적', desc: '하우스·밭 면적을 아는 대로 적어 주세요.', ex: '예: 하우스 1,200평 (4동)', ph: '하우스 1,200평' },
    { key: 'annualYield', label: '연간 생산량', desc: '1년에 대략 얼마나 생산하는지 적어 주세요.', ex: '예: 딸기 9,000kg, 방울토마토 12,000kg', ph: '딸기 9,000kg' },
    { key: 'products', label: '주요 판매 상품', desc: '실제로 파는 상품의 모양과 단위를 적어 주세요.', ex: '예: 딸기 500g·1kg 박스', ph: '딸기 1kg 박스' },
    { key: 'channels', label: '주요 판매채널', desc: '주로 어디에 파는지 적어 주세요.', ex: '예: 농장 직거래, 네이버 스마트스토어, 로컬푸드', ph: '농장 직거래, 스마트스토어' },
    { key: 'staff', label: '농장 운영 인원', desc: '함께 일하는 사람을 적어 주세요.', ex: '예: 대표 1명, 배우자 1명, 작업도우미 2명', ph: '대표 1명, 배우자 1명' },
    { key: 'goal', label: '올해 경영 목표', desc: '올해 이루고 싶은 목표를 적어 주세요.', ex: '예: 매출 1억 2천만 원, 직거래 비중 40%', ph: '매출 1억 원' },
    { key: 'difficulty', label: '현재 가장 어려운 점', desc: '요즘 가장 고민되는 것을 편하게 적어 주세요. AI 분석에 함께 쓰입니다.', ex: '예: 판매가격 변동이 커서 수익 예측이 어렵습니다.', ph: '판매가격 변동이 커서 수익 예측이 어렵습니다.', multiline: true }
  ];

  function fieldHtml(f, value) {
    var input = f.multiline
      ? '<textarea id="f-' + f.key + '" name="' + f.key + '" rows="4" placeholder="' + FM.esc(f.ph || '') + '">' + FM.esc(value) + '</textarea>'
      : '<input type="text" id="f-' + f.key + '" name="' + f.key + '" value="' + FM.esc(value) + '" placeholder="' + FM.esc(f.ph || '') + '">';
    return '<div class="field">' +
      '<label for="f-' + f.key + '">' + FM.esc(f.label) + '</label>' +
      '<div class="desc">' + FM.esc(f.desc) + '</div>' +
      input +
      '<div class="ex">' + FM.esc(f.ex) + '</div>' +
    '</div>';
  }

  FM.renderInfo = function () {
    var saved = FM.load('info', FM.blankInfo()) || FM.blankInfo();
    var draft = FM.loadDraft('info');
    var data = saved;
    var restored = false;
    if (draft && draft.data && JSON.stringify(draft.data) !== JSON.stringify(saved)) {
      data = Object.assign({}, FM.blankInfo(), draft.data);
      restored = true;
    }

    var view = FM.byId('view');
    view.innerHTML =
      '<div class="card">' +
        '<h2 class="card-title">' + FM.icons.farm + ' 우리 농장 기본정보</h2>' +
        '<p class="card-sub">한 번만 적어 두면 진단·원가·AI 분석·보고서에 함께 쓰입니다. 모르는 항목은 비워 두셔도 됩니다.</p>' +
        '<form id="info-form" novalidate style="margin-top:16px">' +
          FIELDS.map(function (f) { return fieldHtml(f, data[f.key] || ''); }).join('') +
          '<div class="draft-note" id="info-draft">' + (restored ? '<span class="dot"></span> 임시저장된 내용을 불러왔습니다 · ' + FM.esc(draft.at) : '') + '</div>' +
          '<div class="btn-row">' +
            '<button type="submit" class="btn btn-primary">저장하기</button>' +
            '<button type="button" class="btn btn-ghost" data-act="home">메인으로</button>' +
          '</div>' +
          (draft && restored ? '<div class="note">이전에 작성하던 내용을 보여 드리고 있습니다. 저장하기를 누르면 확정됩니다.</div>' : '') +
        '</form>' +
      '</div>' +
      '<p class="floor-note">' + (saved.updatedAt ? '마지막 저장: ' + FM.esc(saved.updatedAt) : '아직 저장된 기본정보가 없습니다.') + '</p>';

    var form = FM.byId('info-form');
    var note = FM.byId('info-draft');

    function collect() {
      var out = {};
      FIELDS.forEach(function (f) {
        var el = form.querySelector('[name="' + f.key + '"]');
        out[f.key] = el ? el.value.trim() : '';
      });
      return out;
    }

    FM.bindDraft(form, 'info', collect, note);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data2 = collect();
      data2.updatedAt = FM.nowStamp();
      if (FM.store('info', data2)) {
        FM.clearDraft('info');
        FM.toast('농장 기본정보를 저장했습니다.');
        FM.renderInfo();
      }
    });

    form.querySelector('[data-act="home"]').addEventListener('click', function () { location.hash = '#/'; });
  };
})();
