/* 앱 시작, 화면 전환 */
window.FM = window.FM || {};

(function () {
  'use strict';

  var ROUTES = {
    '': { title: '', render: 'renderHome' },
    'info': { title: '우리 농장 기본정보', render: 'renderInfo' },
    'diagnosis': { title: '농장 경영진단', render: 'renderDiagnosis' },
    'ledger': { title: '간편장부 · 재무회계', render: 'renderLedger' },
    'cost': { title: '생산원가 계산', render: 'renderCost' },
    'margin': { title: '판매 수익 계산', render: 'renderMargin' },
    'channels': { title: '판매채널 비교', render: 'renderChannels' },
    'sim': { title: '수익 시뮬레이션', render: 'renderSim' },
    'ai': { title: 'AI 농장 경영분석', render: 'renderAI' },
    'plan': { title: '나의 경영 개선계획', render: 'renderPlan' },
    'report': { title: '농장 경영 종합보고서', render: 'renderReport' },
    'data': { title: '데이터 관리', render: 'renderData' }
  };

  function currentRoute() {
    var h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return ROUTES[h] ? h : '';
  }

  FM.render = function () {
    var route = currentRoute();
    var def = ROUTES[route];
    var appbar = FM.byId('appbar');
    var titleEl = FM.byId('appbar-title');

    if (route === '') {
      if (appbar) appbar.hidden = true;
    } else {
      if (appbar) appbar.hidden = false;
      if (titleEl) titleEl.textContent = def.title;
    }

    document.title = route === '' ? 'AI 농장 경영관리 도우미' : def.title + ' · AI 농장 경영관리 도우미';

    var demoStrip = FM.byId('demo-strip');
    if (demoStrip) demoStrip.hidden = FM.mode() !== 'demo';

    try {
      FM[def.render]();
      if (typeof FM.demoHintHTML === 'function') {
        try {
          var view = FM.byId('view');
          var hint = FM.demoHintHTML(route);
          if (view && hint) view.insertAdjacentHTML('afterbegin', hint);
        } catch (e2) { /* 안내 박스가 안 나와도 화면은 그대로 보여 줍니다 */ }
      }
    } catch (e) {
      console.error(e);
      FM.byId('view').innerHTML = '<div class="card"><h2 class="card-title">화면을 불러오지 못했습니다</h2><p class="card-sub">잠시 후 다시 시도해 주세요. 자료는 저장되어 있습니다.</p><div class="btn-row"><button class="btn btn-primary" onclick="location.hash=\'#/\';location.reload()">메인으로</button></div></div>';
    }

    window.scrollTo(0, 0);
  };

  function boot() {
    if (!FM.storageOK()) {
      FM.toast('브라우저 저장 공간을 쓸 수 없습니다. 인터넷 브라우저의 일반 창에서 열어 주세요.');
    }

    var back = FM.byId('btn-back');
    if (back) back.addEventListener('click', function () { location.hash = '#/'; });
    var data = FM.byId('btn-data');
    if (data) data.addEventListener('click', function () { location.hash = '#/data'; });
    var exitDemo = FM.byId('btn-exit-demo');
    if (exitDemo) exitDemo.addEventListener('click', function () { FM.exitDemo(); });

    window.addEventListener('hashchange', FM.render);
    if (!location.hash) location.replace('#/');
    FM.render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
