/* 9. 경영 개선계획 및 실천관리 */
window.FM = window.FM || {};

(function () {
  'use strict';

  var S = { open: false, editing: null, filter: '', presetTask: '' };

  var WEEKLY_ITEMS = [
    '이번 주 수입·지출 기록을 빠짐없이 정리했다',
    '이번 주 주문·문의를 확인하고 응대했다',
    '진행 중인 개선과제를 점검했다',
    '다음 주 출하·판매 계획을 확인했다'
  ];
  var MONTHLY_ITEMS = [
    '월말 장부를 정리하고 이번 달 이익을 확인했다',
    '대표 상품의 생산원가·판매마진을 다시 계산했다',
    '판매채널별 수익성을 비교했다',
    '미수금·미지급금을 확인했다',
    '다음 달 생산·판매 계획을 세웠다'
  ];

  function plans() { return FM.load('plans', []) || []; }
  function save(list) { FM.store('plans', list); }
  function checklist() {
    var c = FM.load('checklist', null);
    if (!c || !c.weekly || !c.monthly) c = { weekly: {}, monthly: {} };
    return c;
  }

  FM.renderPlan = function () {
    var list = FM.sortByDateDesc(plans(), 'updatedAt');
    var c = checklist();
    var wk = FM.thisWeekKey();
    var mo = FM.thisMonth();
    var weekChecks = c.weekly[wk] || WEEKLY_ITEMS.map(function () { return false; });
    var monthChecks = c.monthly[mo] || MONTHLY_ITEMS.map(function () { return false; });
    var filtered = S.filter ? list.filter(function (p) { return p.status === S.filter; }) : list;
    var preset = FM.planPreset;

    var view = FM.byId('view');
    view.innerHTML =
      '<div class="card">' +
        '<h2 class="card-title">' + FM.icons.plan + ' 나의 경영 개선계획</h2>' +
        '<p class="card-sub">진단에서 나온 과제를 등록하고, 실천 결과와 성과를 기록합니다. 주간·월간 체크리스트로 빠뜨리지 않게 관리하세요.</p>' +
        '<div class="btn-row"><button type="button" class="btn btn-primary" data-act="new">＋ 새 개선과제 등록</button></div>' +
      '</div>' +

      (preset && preset.length ?
        '<div class="card section-gap"><h3 class="card-title">진단에서 추천한 과제</h3><p class="card-sub">등록할 과제를 누르면 아래 입력 화면이 열립니다.</p><div class="list">' +
          preset.map(function (t, i) {
            return '<div class="list-item"><div class="top"><div style="font-weight:700">' + (i + 1) + '. ' + FM.esc(t) + '</div>' +
              '<button type="button" class="btn btn-sm btn-soft" style="margin-left:auto" data-preset="' + i + '">등록</button></div></div>';
          }).join('') + '</div></div>' : '') +

      '<div id="plan-form-wrap">' + (S.open ? planFormHtml(S.editing) : '') + '</div>' +

      '<div class="card section-gap">' +
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
          '<h3 class="card-title" style="flex:1">개선과제 목록</h3>' +
          '<span class="muted small">' + filtered.length + '건</span>' +
        '</div>' +
        '<div class="chip-row" style="margin-top:10px">' +
          ['', '시작 전', '진행 중', '완료', '보류'].map(function (s) {
            return '<button type="button" class="chip ' + (S.filter === s ? 'on' : '') + '" data-filter="' + FM.esc(s) + '">' + (s || '전체') + '</button>';
          }).join('') +
        '</div>' +
        (filtered.length ? '<div class="list">' + filtered.map(planItemHtml).join('') + '</div>'
          : '<div class="empty"><div class="big">📝</div><p style="margin-top:6px">등록된 개선과제가 없습니다.<br>작은 과제 하나부터 등록해 보세요.</p></div>') +
      '</div>' +

      '<div class="card section-gap">' +
        '<h3 class="card-title">주간 경영관리 체크리스트</h3>' +
        '<p class="card-sub">' + FM.esc(wk) + ' (' + FM.esc(FM.weekRangeLabel(wk)) + ')</p>' +
        '<div class="list" style="margin-top:10px">' +
          WEEKLY_ITEMS.map(function (t, i) {
            return '<label class="check-line" style="margin-top:2px;padding:10px 12px;border:1px solid var(--line);border-radius:11px;background:#fff">' +
              '<input type="checkbox" data-check="weekly" data-i="' + i + '"' + (weekChecks[i] ? ' checked' : '') + '><span>' + FM.esc(t) + '</span></label>';
          }).join('') +
        '</div>' +
        '<div class="small muted" style="margin-top:8px">' + weekChecks.filter(Boolean).length + ' / ' + WEEKLY_ITEMS.length + ' 완료</div>' +
      '</div>' +

      '<div class="card section-gap">' +
        '<h3 class="card-title">월간 경영관리 체크리스트</h3>' +
        '<p class="card-sub">' + FM.monthLabel(mo) + '</p>' +
        '<div class="list" style="margin-top:10px">' +
          MONTHLY_ITEMS.map(function (t, i) {
            return '<label class="check-line" style="margin-top:2px;padding:10px 12px;border:1px solid var(--line);border-radius:11px;background:#fff">' +
              '<input type="checkbox" data-check="monthly" data-i="' + i + '"' + (monthChecks[i] ? ' checked' : '') + '><span>' + FM.esc(t) + '</span></label>';
          }).join('') +
        '</div>' +
        '<div class="small muted" style="margin-top:8px">' + monthChecks.filter(Boolean).length + ' / ' + MONTHLY_ITEMS.length + ' 완료</div>' +
      '</div>' +
      '<p class="floor-note">입력한 자료는 이 기기의 브라우저에만 저장됩니다.</p>';

    wire();
  };

  function planItemHtml(p) {
    return '<div class="list-item">' +
      '<div class="top"><div style="min-width:0">' +
        '<div class="name">' + FM.esc(p.task || '(과제명 없음)') + '</div>' +
        '<div style="margin-top:4px"><span class="badge ' + FM.plannedStatusBadge(p.status) + '">' + FM.esc(p.status) + '</span>' +
          (p.due ? '<span class="badge gray" style="margin-left:4px">목표일 ' + FM.esc(p.due) + '</span>' : '') +
          (p.cost && FM.toNum(p.cost) ? '<span class="badge gray" style="margin-left:4px">비용 ' + FM.won(FM.toNum(p.cost)) + '</span>' : '') +
        '</div>' +
        (p.goal ? '<div class="meta">목표: ' + FM.esc(p.goal) + '</div>' : '') +
        (p.method ? '<div class="meta">실천방법: ' + FM.esc(p.method) + '</div>' : '') +
        (p.kpi ? '<div class="meta">성과 지표: ' + FM.esc(p.kpi) + '</div>' : '') +
        (p.result ? '<div class="meta" style="color:#1f7a4a">실천결과: ' + FM.esc(p.result) + '</div>' : '') +
      '</div></div>' +
      '<div class="actions">' +
        (p.status !== '완료' ? '<button type="button" class="btn btn-sm btn-soft" data-status="' + FM.esc(p.id) + '" data-to="' + (p.status === '진행 중' ? '완료' : '진행 중') + '">' + (p.status === '진행 중' ? '완료로' : '진행 시작') + '</button>' : '') +
        '<button type="button" class="btn btn-sm btn-ghost" data-edit="' + FM.esc(p.id) + '">수정</button>' +
        '<button type="button" class="btn btn-sm btn-danger" data-del="' + FM.esc(p.id) + '">삭제</button>' +
      '</div>' +
    '</div>';
  }

  function planFormHtml(editing) {
    var p = editing ? Object.assign({}, editing) : FM.blankPlan();
    var draft = !editing ? FM.loadDraft('plan') : null;
    if (draft && draft.data) p = Object.assign(FM.blankPlan(), draft.data);
    if (!editing && !draft && S.presetTask) p.task = S.presetTask;

    return '<div class="card section-gap" id="plan-form">' +
      '<div style="display:flex;align-items:center;gap:10px">' +
        '<h3 class="card-title" style="flex:1">' + (editing ? '개선과제 수정' : '새 개선과제') + '</h3>' +
        '<button type="button" class="icon-btn" data-act="close">닫기 ✕</button>' +
      '</div>' +
      '<form id="plan-form-el" novalidate style="margin-top:14px">' +
        '<div class="field"><label for="p-task">개선과제 <span class="req">*</span></label>' +
          '<div class="desc">이번에 바꿔 볼 일을 한 문장으로 적어 주세요.</div>' +
          '<input type="text" id="p-task" value="' + FM.esc(p.task) + '" placeholder="예: 스마트스토어 상품 사진 다시 찍기">' +
          '<div class="field-error" id="err-ptask">개선과제를 적어 주세요.</div></div>' +
        '<div class="field"><label for="p-goal">개선 목표</label>' +
          '<div class="desc">이루고 싶은 결과를 적어 주세요.</div>' +
          '<input type="text" id="p-goal" value="' + FM.esc(p.goal) + '" placeholder="예: 대표 상품 5종 사진 교체"></div>' +
        '<div class="field"><label for="p-method">구체적인 실천 방법</label>' +
          '<div class="desc">어떻게 할지 순서대로 적어 주세요.</div>' +
          '<textarea id="p-method" rows="3" placeholder="예: 오전 자연광에서 흰 배경으로 촬영 → 대표 사진 교체">' + FM.esc(p.method) + '</textarea></div>' +
        '<div class="field-grid two">' +
          '<div class="field" style="margin-top:0"><label for="p-cost">필요한 비용</label><div class="money-wrap"><input type="text" id="p-cost" data-money value="' + (p.cost !== '' ? FM.toNum(p.cost).toLocaleString('ko-KR') : '') + '" placeholder="예: 0"></div></div>' +
          '<div class="field" style="margin-top:0"><label for="p-status">진행 상태</label><select id="p-status">' +
            FM.planStatuses.map(function (s) { return '<option' + (s === p.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
          '<div class="field" style="margin-top:0"><label for="p-start">시작일</label><input type="date" id="p-start" value="' + FM.esc(p.start) + '"></div>' +
          '<div class="field" style="margin-top:0"><label for="p-due">완료 목표일</label><input type="date" id="p-due" value="' + FM.esc(p.due) + '"></div>' +
        '</div>' +
        '<div class="field"><label for="p-kpi">성과 확인 지표</label>' +
          '<div class="desc">무엇이 좋아지면 성공인지 적어 주세요.</div>' +
          '<input type="text" id="p-kpi" value="' + FM.esc(p.kpi) + '" placeholder="예: 주문 건수, 재구매 고객 수"></div>' +
        '<div class="field"><label for="p-result">실천 결과</label>' +
          '<div class="desc">해 본 뒤 알게 된 것·결과를 적어 주세요. 나중에 적어도 됩니다.</div>' +
          '<textarea id="p-result" rows="3" placeholder="예: 사진 교체 후 주문 3건 증가">' + FM.esc(p.result) + '</textarea></div>' +
        '<div class="draft-note" id="plan-draft"></div>' +
        '<div class="btn-row">' +
          '<button type="submit" class="btn btn-primary">' + (editing ? '수정 저장' : '저장하기') + '</button>' +
          '<button type="button" class="btn btn-ghost" data-act="close">취소</button>' +
        '</div>' +
      '</form>' +
    '</div>';
  }

  function collect(form, editing) {
    var p = editing ? Object.assign({}, editing) : {};
    p.task = FM.byId('p-task').value.trim();
    p.goal = FM.byId('p-goal').value.trim();
    p.method = FM.byId('p-method').value.trim();
    p.cost = String(FM.moneyVal(FM.byId('p-cost')));
    p.status = FM.byId('p-status').value;
    p.start = FM.byId('p-start').value;
    p.due = FM.byId('p-due').value;
    p.kpi = FM.byId('p-kpi').value.trim();
    p.result = FM.byId('p-result').value.trim();
    return p;
  }

  function wire() {
    var view = FM.byId('view');
    var newBtn = view.querySelector('[data-act="new"]');
    if (newBtn) newBtn.addEventListener('click', function () {
      S.open = true; S.editing = null; S.presetTask = '';
      FM.renderPlan();
      var el = FM.byId('plan-form');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    view.querySelectorAll('[data-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = Number(b.getAttribute('data-preset'));
        S.presetTask = (FM.planPreset || [])[i] || '';
        S.open = true; S.editing = null;
        FM.renderPlan();
        var el = FM.byId('plan-form');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        FM.toast('과제가 입력되었습니다. 목표와 날짜를 채워 저장하세요.');
      });
    });

    view.querySelectorAll('[data-filter]').forEach(function (b) {
      b.addEventListener('click', function () { S.filter = b.getAttribute('data-filter'); FM.renderPlan(); });
    });

    view.querySelectorAll('[data-edit]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-edit');
        var p = plans().filter(function (x) { return x.id === id; })[0];
        if (p) { S.open = true; S.editing = p; S.presetTask = ''; FM.renderPlan(); var el = FM.byId('plan-form'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      });
    });
    view.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-del');
        var p = plans().filter(function (x) { return x.id === id; })[0];
        if (!p) return;
        FM.confirm({ title: '이 개선과제를 삭제할까요?', message: (p.task || '') + '\n삭제한 과제는 되돌릴 수 없습니다.', okLabel: '삭제', danger: true })
          .then(function (ok) {
            if (!ok) return;
            save(plans().filter(function (x) { return x.id !== id; }));
            FM.toast('삭제했습니다.');
            FM.renderPlan();
          });
      });
    });
    view.querySelectorAll('[data-status]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-status');
        var to = b.getAttribute('data-to');
        var list = plans().map(function (p) {
          if (p.id === id) { p.status = to; p.updatedAt = FM.nowStamp(); }
          return p;
        });
        save(list);
        FM.toast('상태를 ‘' + to + '’로 바꿨습니다.');
        FM.renderPlan();
      });
    });

    var form = FM.byId('plan-form-el');
    if (form) {
      FM.bindMoneyAll(form);
      var note = FM.byId('plan-draft');
      var draft = FM.loadDraft('plan');
      if (draft && draft.at && !S.editing) note.innerHTML = '<span class="dot"></span> 임시저장된 내용을 불러왔습니다 · ' + FM.esc(draft.at);
      if (!S.editing) FM.bindDraft(form, 'plan', function () { return collect(form, S.editing); }, note);
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var p = collect(form, S.editing);
        if (!p.task) { FM.byId('err-ptask').classList.add('show'); FM.byId('p-task').classList.add('invalid'); FM.toast('개선과제를 적어 주세요.'); return; }
        FM.byId('err-ptask').classList.remove('show');
        if (p.start && p.due && p.due < p.start) {
          FM.toast('완료 목표일이 시작일보다 빠릅니다. 날짜를 확인해 주세요.');
          return;
        }
        p.updatedAt = FM.nowStamp();
        var list = plans();
        if (S.editing) {
          p.id = S.editing.id;
          list = list.map(function (x) { return x.id === p.id ? p : x; });
        } else {
          p.id = FM.uid();
          list.push(p);
        }
        save(list);
        FM.clearDraft('plan');
        S.open = false; S.editing = null; S.presetTask = '';
        FM.planPreset = null;
        FM.toast('개선과제를 저장했습니다.');
        FM.renderPlan();
      });
      form.querySelectorAll('[data-act="close"]').forEach(function (b) {
        b.addEventListener('click', function () {
          S.open = false; S.editing = null;
          if (S.presetTask) { S.presetTask = ''; }
          FM.renderPlan();
        });
      });
    }

    view.querySelectorAll('[data-check]').forEach(function (el) {
      el.addEventListener('change', function () {
        var c = checklist();
        var kind = el.getAttribute('data-check');
        var i = Number(el.getAttribute('data-i'));
        var key = kind === 'weekly' ? FM.thisWeekKey() : FM.thisMonth();
        var arr = c[kind][key] || (kind === 'weekly' ? WEEKLY_ITEMS.map(function () { return false; }) : MONTHLY_ITEMS.map(function () { return false; }));
        arr[i] = el.checked;
        c[kind][key] = arr;
        FM.store('checklist', c);
      });
    });
  }
})();
