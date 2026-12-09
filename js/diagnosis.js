/* 2. 농장 경영 자가진단 */
window.FM = window.FM || {};

(function () {
  'use strict';

  var draftState = null;

  function emptyAnswers() {
    var a = [];
    for (var i = 0; i < 24; i++) a.push('');
    return a;
  }

  function getAnswers() {
    if (draftState) return draftState.slice();
    var d = FM.loadDraft('diagnosis');
    if (d && d.data && Array.isArray(d.data.answers) && d.data.answers.length === 24) return d.data.answers.slice();
    var saved = null;
    return emptyAnswers();
  }

  function answeredCount(answers) {
    return answers.filter(function (v) { return !!v; }).length;
  }

  /* ---------- 문항 화면 ---------- */
  FM.renderDiagnosis = function () {
    draftState = getAnswers();
    var answers = draftState;
    var saved = FM.load('diagnosis', []) || [];

    var legend =
      '<div class="scale-legend">' +
        '<b>점수 기준</b> — 가장 가까운 것을 골라 주세요.' +
        '<ol>' +
          '<li><b>1점</b> 전혀 하고 있지 않다</li>' +
          '<li><b>2점</b> 필요성은 알지만 실행하지 못한다</li>' +
          '<li><b>3점</b> 가끔 실행하고 있다</li>' +
          '<li><b>4점</b> 정기적으로 실행하고 있다</li>' +
          '<li><b>5점</b> 기록하고 분석하며 지속적으로 개선하고 있다</li>' +
        '</ol>' +
        '<div class="small muted" style="margin-top:8px">‘잘 모르겠다’와 ‘해당 없음’은 점수에서 빼고 따로 셉니다.</div>' +
      '</div>';

    var body = FM.DIAG_AREAS.map(function (area, ai) {
      var qs = area.questions.map(function (q, qi) {
        var idx = ai * 3 + qi;
        var v = answers[idx] || '';
        var opts = [1, 2, 3, 4, 5].map(function (n) {
          return '<button type="button" data-q="' + idx + '" data-v="' + n + '" class="' + (v === String(n) ? 'on' : '') + '" aria-pressed="' + (v === String(n)) + '" aria-label="' + n + '점">' + n + '</button>';
        }).join('');
        return '<div class="q-card' + (v ? ' answered' : '') + '" data-card="' + idx + '">' +
          '<div class="q-text"><span class="qn">Q' + (idx + 1) + '.</span>' + FM.esc(q.q) + '</div>' +
          '<div class="q-opts">' + opts + '</div>' +
          '<div class="q-opts2">' +
            '<button type="button" data-q="' + idx + '" data-v="unknown" class="' + (v === 'unknown' ? 'on' : '') + '">잘 모르겠다</button>' +
            '<button type="button" data-q="' + idx + '" data-v="na" class="' + (v === 'na' ? 'on' : '') + '">해당 없음</button>' +
          '</div>' +
        '</div>';
      }).join('');
      return '<div class="area-block">' +
        '<div class="area-head"><span class="num">' + (ai + 1) + '</span><h3>' + FM.esc(area.name) + '</h3></div>' +
        qs +
      '</div>';
    }).join('');

    var history = '';
    if (saved.length) {
      var sorted = saved.slice().sort(function (a, b) { return String(a.date) < String(b.date) ? 1 : -1; });
      history =
        '<div class="card section-gap">' +
          '<h3 class="card-title">지난 진단 결과</h3>' +
          '<p class="card-sub">날짜를 누르면 그때의 결과와 비교를 볼 수 있습니다.</p>' +
          '<div class="list">' +
            sorted.slice(0, 8).map(function (r) {
              return '<div class="list-item"><div class="top">' +
                '<div><div class="name">' + FM.esc(String(r.date).slice(0, 16)) + '</div>' +
                '<div class="meta">전체 ' + (r.scores && r.scores.overall !== null ? r.scores.overall + '점' : '–') + '</div></div>' +
                '<button type="button" class="btn btn-sm btn-ghost" style="margin-left:auto" data-view="' + FM.esc(r.id) + '">결과 보기</button>' +
                '<button type="button" class="btn btn-sm btn-danger" data-del="' + FM.esc(r.id) + '">삭제</button>' +
              '</div></div>';
            }).join('') +
          '</div>' +
        '</div>';
    }

    var view = FM.byId('view');
    view.innerHTML =
      '<div class="card">' +
        '<h2 class="card-title">' + FM.icons.diagnosis + ' 우리 농장 경영진단</h2>' +
        '<p class="card-sub">8개 영역 24문항으로 우리 농장의 경영 상태를 스스로 점검합니다. 5~10분이면 충분합니다.</p>' +
        legend +
        '<div class="note">이 진단은 전문기관의 공식 경영평가가 아니라, 농장 스스로 점검하기 위한 <strong>자가진단</strong>입니다.</div>' +
      '</div>' +
      '<div class="progress-wrap" style="margin-top:14px">' +
        '<div class="progress-bar"><span id="diag-progress" style="width:0%"></span></div>' +
        '<div class="progress-text"><span id="diag-count">0 / 24 응답</span><span>점수를 고르면 자동으로 임시저장됩니다</span></div>' +
      '</div>' +
      '<div id="diag-questions">' + body + '</div>' +
      '<div class="draft-note" id="diag-draft"></div>' +
      '<div class="btn-row">' +
        '<button type="button" class="btn btn-primary" id="btn-diag-done">진단 결과 보기</button>' +
        '<button type="button" class="btn btn-ghost" id="btn-diag-reset">답변 모두 지우기</button>' +
      '</div>' +
      history +
      '<p class="floor-note">진단 결과는 이 기기에만 저장됩니다.</p>';

    var qroot = FM.byId('diag-questions');

    function updateProgress() {
      var n = answeredCount(draftState);
      FM.byId('diag-count').textContent = n + ' / 24 응답';
      FM.byId('diag-progress').style.width = Math.round((n / 24) * 100) + '%';
    }

    updateProgress();
    var d = FM.loadDraft('diagnosis');
    if (d && d.data && Array.isArray(d.data.answers) && answeredCount(d.data.answers)) {
      FM.byId('diag-draft').innerHTML = '<span class="dot"></span> 이전에 하던 진단을 불러왔습니다 · ' + FM.esc(d.at);
    }

    qroot.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-q]');
      if (!btn) return;
      var idx = Number(btn.getAttribute('data-q'));
      var val = btn.getAttribute('data-v');
      draftState[idx] = val;
      var card = qroot.querySelector('[data-card="' + idx + '"]');
      card.classList.add('answered');
      card.querySelectorAll('button[data-q]').forEach(function (b) {
        var on = b.getAttribute('data-v') === val;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      updateProgress();
      FM.saveDraft('diagnosis', { answers: draftState });
      FM.byId('diag-draft').innerHTML = '<span class="dot"></span> 임시저장됨 · ' + FM.nowStamp().slice(11);
    });

    FM.byId('btn-diag-done').addEventListener('click', function () {
      var n = answeredCount(draftState);
      if (n === 0) {
        FM.toast('먼저 문항에 답해 주세요.');
        window.scrollTo({ top: 200, behavior: 'smooth' });
        return;
      }
      if (n < 24) {
        FM.confirm({
          title: '아직 ' + (24 - n) + '개 문항이 비어 있습니다',
          message: '비어 있는 문항은 점수 계산에서 빠집니다. 그래도 결과를 볼까요?\n\n나중에 이어서 답할 수도 있습니다.',
          okLabel: '결과 보기',
          cancelLabel: '계속 답하기'
        }).then(function (ok) {
          if (ok) finish();
        });
      } else {
        finish();
      }
    });

    function finish() {
      var scores = FM.diagScores(draftState);
      var result = {
        id: FM.uid(),
        date: FM.nowStamp(),
        answers: draftState.slice(),
        scores: scores
      };
      var list = FM.load('diagnosis', []) || [];
      list.push(result);
      FM.store('diagnosis', list);
      FM.clearDraft('diagnosis');
      FM.toast('진단 결과를 저장했습니다.');
      FM.renderDiagResult(result, true);
    }

    FM.byId('btn-diag-reset').addEventListener('click', function () {
      FM.confirm({
        title: '답변을 모두 지울까요?',
        message: '지금까지 고른 답변과 임시저장 내용이 모두 사라집니다. 저장된 지난 진단 결과는 그대로 남습니다.',
        okLabel: '지우기', danger: true
      }).then(function (ok) {
        if (!ok) return;
        draftState = emptyAnswers();
        FM.clearDraft('diagnosis');
        FM.renderDiagnosis();
        FM.scrollTop();
      });
    });

    view.querySelectorAll('[data-view]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-view');
        var list = FM.load('diagnosis', []) || [];
        var r = list.filter(function (x) { return x.id === id; })[0];
        if (r) FM.renderDiagResult(r, false);
      });
    });
    view.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-del');
        FM.confirm({
          title: '이 진단 결과를 삭제할까요?',
          message: '삭제한 결과는 되돌릴 수 없습니다. 다른 결과에는 영향이 없습니다.',
          okLabel: '삭제', danger: true
        }).then(function (ok) {
          if (!ok) return;
          var list = (FM.load('diagnosis', []) || []).filter(function (x) { return x.id !== id; });
          FM.store('diagnosis', list);
          FM.toast('삭제했습니다.');
          FM.renderDiagnosis();
        });
      });
    });
  };

  /* ---------- 방사형 그래프 ---------- */
  FM.radarSVG = function (areas) {
    var W = 360, H = 330, cx = 180, cy = 158, R = 108;
    var n = areas.length;
    function point(i, ratio) {
      var ang = (-90 + i * (360 / n)) * Math.PI / 180;
      return [cx + Math.cos(ang) * R * ratio, cy + Math.sin(ang) * R * ratio];
    }
    var rings = '';
    for (var r = 1; r <= 5; r++) {
      var pts = [];
      for (var i = 0; i < n; i++) { var p = point(i, r / 5); pts.push(p[0].toFixed(1) + ',' + p[1].toFixed(1)); }
      rings += '<polygon points="' + pts.join(' ') + '" fill="' + (r === 5 ? '#f6faf7' : 'none') + '" stroke="#dfe9e2" stroke-width="1"/>';
    }
    var spokes = '';
    for (var j = 0; j < n; j++) {
      var p2 = point(j, 1);
      spokes += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" stroke="#dfe9e2" stroke-width="1"/>';
    }
    var dataPts = [];
    var dots = '';
    for (var k = 0; k < n; k++) {
      var score = areas[k].score === null || areas[k].score === undefined ? 0 : areas[k].score;
      var ratio = Math.max(0.03, score / 100);
      var p3 = point(k, ratio);
      dataPts.push(p3[0].toFixed(1) + ',' + p3[1].toFixed(1));
      dots += '<circle cx="' + p3[0].toFixed(1) + '" cy="' + p3[1].toFixed(1) + '" r="3.6" fill="#1f7a4a" stroke="#fff" stroke-width="1.4"/>';
    }
    var labels = '';
    for (var m = 0; m < n; m++) {
      var ang2 = -90 + m * (360 / n);
      var lx = cx + Math.cos(ang2 * Math.PI / 180) * (R + 26);
      var ly = cy + Math.sin(ang2 * Math.PI / 180) * (R + 22);
      var anchor = 'middle';
      if (Math.cos(ang2 * Math.PI / 180) > 0.3) anchor = 'start';
      else if (Math.cos(ang2 * Math.PI / 180) < -0.3) anchor = 'end';
      var label = areas[m].short || areas[m].name;
      var sc = areas[m].score === null || areas[m].score === undefined ? '–' : areas[m].score;
      labels += '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anchor + '" font-size="12.5" font-weight="700" fill="#37443d">' + FM.esc(label) + '</text>';
      labels += '<text x="' + lx.toFixed(1) + '" y="' + (ly + 14).toFixed(1) + '" text-anchor="' + anchor + '" font-size="11.5" fill="#1f7a4a">' + sc + '점</text>';
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="8개 영역 경영진단 방사형 그래프" style="width:100%;max-width:420px;display:block;margin:0 auto">' +
      rings + spokes +
      '<polygon points="' + dataPts.join(' ') + '" fill="rgba(36,138,84,0.18)" stroke="#1f7a4a" stroke-width="2.2"/>' +
      dots + labels +
      '</svg>';
  };

  /* ---------- 결과 화면 ---------- */
  FM.renderDiagResult = function (result, isNew) {
    var sc = result.scores;
    var areas = sc.areas;
    var saved = FM.load('diagnosis', []) || [];
    var prev = null;
    var sorted = saved.slice().sort(function (a, b) { return String(a.date) < String(b.date) ? 1 : -1; });
    for (var i = 0; i < sorted.length; i++) {
      if (sorted[i].id === result.id) { prev = sorted[i + 1] || null; break; }
    }

    var scoredAreas = areas.filter(function (a) { return a.score !== null; }).slice();
    scoredAreas.sort(function (a, b) { return b.score - a.score; });
    var strengths = scoredAreas.slice(0, 2);
    var weakCandidates = scoredAreas.slice().sort(function (a, b) { return a.score - b.score; }).filter(function (a) {
      return !strengths.some(function (s) { return s.key === a.key; });
    });
    var weak = weakCandidates.filter(function (a) { return a.score < 60; }).slice(0, 2);
    if (!weak.length && weakCandidates.length) weak = weakCandidates.slice(0, 1);

    var tasks = [];
    areas.forEach(function (a) {
      a.questions.forEach(function (q) {
        if (q.scored && Number(q.value) <= 3) {
          var areaDef = FM.DIAG_AREAS.filter(function (d) { return d.key === a.key; })[0];
          var qi = q.idx % 3;
          tasks.push({ score: Number(q.value), area: a, text: areaDef.questions[qi].action });
        }
      });
    });
    tasks.sort(function (a, b) { return a.score - b.score; });
    if (tasks.length < 3) {
      areas.forEach(function (a) {
        a.questions.forEach(function (q) {
          if (q.scored && Number(q.value) <= 4) {
            var areaDef = FM.DIAG_AREAS.filter(function (d) { return d.key === a.key; })[0];
            var cand = { score: Number(q.value), area: a, text: areaDef.questions[q.idx % 3].action };
            if (!tasks.some(function (t) { return t.text === cand.text; })) tasks.push(cand);
          }
        });
      });
      tasks.sort(function (a, b) { return a.score - b.score; });
    }
    var topTasks = tasks.slice(0, 3);

    var grade = '';
    var overall = sc.overall;
    if (overall === null) grade = '점수를 낼 수 있는 응답이 부족합니다';
    else if (overall >= 80) grade = '매우 잘 관리하고 있습니다';
    else if (overall >= 65) grade = '기본은 갖추고 있고, 몇 가지만 보완하면 좋습니다';
    else if (overall >= 50) grade = '절반은 하고 있습니다. 우선순위 3가지를 정해 시작해 보세요';
    else grade = '기록과 점검이 필요합니다. 작은 것부터 시작해 보세요';

    var limitation = '';
    var blank = sc.unanswered;
    var skipped = sc.unknown + sc.excluded;
    if (sc.scoredCount < 18) {
      limitation = '응답이 ' + sc.scoredCount + '개만 채점되었습니다(미응답 ' + blank + '개, 모르겠음 ' + sc.unknown + '개, 해당 없음 ' + sc.excluded + '개). 문항이 많이 빠져 결과의 정확도가 낮을 수 있으니 시간을 두고 다시 진단해 보시길 권합니다.';
    } else if (skipped + blank > 0) {
      limitation = '점수에 포함되지 않은 응답이 있습니다(미응답 ' + blank + '개, 모르겠음 ' + sc.unknown + '개, 해당 없음 ' + sc.excluded + '개).';
    }

    var compare = '';
    if (prev) {
      var diffOverall = (overall !== null && prev.scores.overall !== null) ? overall - prev.scores.overall : null;
      compare =
        '<div class="card section-gap">' +
          '<h3 class="card-title">이전 진단과 비교</h3>' +
          '<p class="card-sub">' + FM.esc(String(prev.date).slice(0, 16)) + ' → ' + FM.esc(String(result.date).slice(0, 16)) + '</p>' +
          '<div class="result-grid" style="margin-top:12px">' +
            '<div class="result-item wide"><div class="k">전체 점수</div><div class="v ' + (diffOverall === null ? 'plain' : diffOverall >= 0 ? 'green' : 'red') + '">' +
              (prev.scores.overall === null ? '–' : prev.scores.overall + '점') + ' → ' + (overall === null ? '–' : overall + '점') +
              (diffOverall === null ? '' : ' (' + (diffOverall >= 0 ? '+' : '') + diffOverall + '점)') +
            '</div></div>' +
          '</div>' +
          '<div class="table-scroll"><table class="data"><thead><tr><th>영역</th><th class="num">이전</th><th class="num">이번</th><th class="num">변화</th></tr></thead><tbody>' +
            areas.map(function (a, i) {
              var before = prev.scores.areas[i] ? prev.scores.areas[i].score : null;
              var after = a.score;
              var d = (before !== null && after !== null) ? after - before : null;
              return '<tr><td>' + FM.esc(a.name) + '</td><td class="num">' + (before === null ? '–' : before) + '</td><td class="num">' + (after === null ? '–' : after) + '</td><td class="num">' +
                (d === null ? '–' : (d > 0 ? '+' + d : d === 0 ? '그대로' : d)) + '</td></tr>';
            }).join('') +
          '</tbody></table></div>' +
          '<div class="note">단기간의 점수 변화는 답변 기준이 달라질 수 있습니다. 큰 흐름만 참고하세요.</div>' +
        '</div>';
    }

    var areaTips = areas.map(function (a) {
      var def = FM.DIAG_AREAS.filter(function (d) { return d.key === a.key; })[0];
      var weakArea = weak.some(function (w) { return w.key === a.key; });
      return '<details class="card" style="margin-top:10px"' + (weakArea ? ' open' : '') + '>' +
        '<summary style="cursor:pointer;font-weight:800;font-size:16px;list-style:none;display:flex;align-items:center;gap:8px">' +
          '<span class="badge ' + (a.score === null ? 'gray' : a.score >= 60 ? 'green' : 'amber') + '">' + (a.score === null ? '–' : a.score + '점') + '</span>' +
          FM.esc(a.name) + '<span class="muted small" style="margin-left:auto">개선 방법 보기 ▾</span>' +
        '</summary>' +
        '<ul style="margin:10px 0 0;padding-left:20px;font-size:15px;line-height:1.7">' +
          def.tips.map(function (t) { return '<li>' + FM.esc(t) + '</li>'; }).join('') +
        '</ul>' +
      '</details>';
    }).join('');

    var html =
      '<div class="card">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<h2 class="card-title" style="font-size:20px">경영진단 결과</h2>' +
          '<span class="badge green">' + FM.esc(String(result.date).slice(0, 16)) + ' 저장됨</span>' +
        '</div>' +
        (isNew ? '<p class="card-sub">진단 결과가 이 기기에 저장되었습니다.</p>' : '') +
        '<div class="result-panel">' +
          '<div class="result-grid">' +
            '<div class="result-item wide"><div class="k">전체 경영진단 점수 (100점 기준)</div>' +
              '<div class="v green" style="font-size:34px">' + (overall === null ? '자료 없음' : overall + '점') + '</div>' +
              '<div class="s">' + FM.esc(grade) + '</div></div>' +
          '</div>' +
          '<div class="chart-card" style="margin-top:12px">' +
            '<h4>8개 영역 방사형 그래프</h4>' +
            FM.radarSVG(areas) +
            '<div class="chart-legend"><span>바깥쪽에 가까울수록 잘 관리하고 있음을 뜻합니다.</span></div>' +
          '</div>' +
        '</div>' +
        (limitation ? '<div class="note warn">' + FM.esc(limitation) + '</div>' : '') +
        '<div class="note">이 점수는 전문기관의 <strong>공식 경영평가가 아닌 자가진단 결과</strong>입니다. 경영을 점검하고 개선 방향을 잡는 참고자료로 활용해 주세요.</div>' +
      '</div>' +

      '<div class="card section-gap">' +
        '<h3 class="card-title">경영 상태 종합 진단 소견</h3>' +
        '<p class="card-sub">진단 점수와 지금까지 입력한 장부·원가·마진·채널 숫자를 함께 읽어 쉬운 말로 풀어 썼습니다.</p>' +
        (typeof FM.narrativeSummaryHTML === 'function' ? FM.narrativeSummaryHTML(result) : '') +
      '</div>' +

      '<div class="card section-gap">' +
        '<h3 class="card-title">근거를 든 향후 개선책</h3>' +
        '<p class="card-sub">‘무엇이 문제인가 → 왜 중요한가 → 어떻게 고칠 것인가’ 순서로, 우선순위가 높은 것부터 담았습니다.</p>' +
        (typeof FM.narrativeActionsHTML === 'function' ? FM.narrativeActionsHTML() : '') +
      '</div>' +

      '<div class="card section-gap">' +
        '<h3 class="card-title">영역별 점수</h3>' +
        '<div class="table-scroll"><table class="data"><thead><tr><th>영역</th><th class="num">점수</th><th class="num">채점 문항</th></tr></thead><tbody>' +
          areas.map(function (a) {
            return '<tr><td>' + FM.esc(a.name) + '</td><td class="num"><b style="color:' + (a.score === null ? '#8a9690' : a.score >= 60 ? '#1f7a4a' : '#946200') + '">' + (a.score === null ? '–' : a.score) + '</b></td><td class="num">' + a.answered + '개</td></tr>';
          }).join('') +
        '</tbody></table></div>' +
      '</div>' +

      '<div class="card section-gap">' +
        '<h3 class="card-title">우리 농장의 강점</h3>' +
        (strengths.length
          ? '<ul style="margin:8px 0 0;padding-left:20px;font-size:15.5px;line-height:1.7">' +
              strengths.map(function (s) { return '<li><b>' + FM.esc(s.name) + ' ' + s.score + '점</b> — 지금처럼 유지하면서 다른 영역의 좋은 사례로 삼아 보세요.</li>'; }).join('') +
            '</ul>'
          : '<p class="muted">채점된 문항이 부족해 강점을 정하기 어렵습니다.</p>') +
        '<h3 class="card-title" style="margin-top:18px">개선이 필요한 영역</h3>' +
        (weak.length
          ? '<ul style="margin:8px 0 0;padding-left:20px;font-size:15.5px;line-height:1.7">' +
              weak.map(function (s) { return '<li><b>' + FM.esc(s.name) + ' ' + s.score + '점</b> — 아래 개선 방법에서 한 가지부터 실천해 보세요.</li>'; }).join('') +
            '</ul>'
          : '<p class="muted">' + (scoredAreas.length <= 1 ? '채점된 영역이 1개뿐이라 강점·개선 영역을 나누기 어렵습니다. 24문항을 모두 답하면 더 정확히 보여 드립니다.' : '채점된 문항이 부족합니다.') + '</p>') +
      '</div>' +

      '<div class="card section-gap">' +
        '<h3 class="card-title">우선 점검해야 할 경영과제 ' + (topTasks.length >= 3 ? '3가지' : topTasks.length + '가지') + '</h3>' +
        '<p class="card-sub">점수가 낮은 문항을 중심으로 골랐습니다. 이번 달에 하나씩 해 보세요.' + (topTasks.length < 3 ? ' 문항을 더 답하면 3가지까지 제안해 드립니다.' : '') + '</p>' +
        '<div class="list">' +
          (topTasks.length ? topTasks.map(function (t, i) {
            return '<div class="list-item" style="border-left:4px solid #1f7a4a">' +
              '<div class="top"><span class="badge green">' + (i + 1) + '순위</span><span class="badge gray">' + FM.esc(t.area.name) + '</span></div>' +
              '<div style="margin-top:8px;font-weight:700;font-size:16px">' + FM.esc(t.text) + '</div>' +
              '<div class="meta">현재 이 문항 점수: ' + t.score + '점</div>' +
            '</div>';
          }).join('') : '<p class="muted">응답한 문항이 4~5점이라 급히 점검할 과제가 없습니다. 진단을 마저 하면 더 구체적으로 제안해 드립니다.</p>') +
        '</div>' +
        (topTasks.length ? '<div class="btn-row"><button type="button" class="btn btn-soft" data-act="to-plan">이 과제를 개선계획에 등록하기</button></div>' : '') +
      '</div>' +

      '<div class="section-gap">' +
        '<h3 class="card-title" style="padding:0 4px 4px">영역별 경영 개선 방법</h3>' +
        areaTips +
      '</div>' +

      compare +

      '<div class="btn-row">' +
        '<button type="button" class="btn btn-primary" data-act="again">새로 진단하기</button>' +
        '<button type="button" class="btn btn-ghost" data-act="back">진단 첫 화면으로</button>' +
        '<button type="button" class="btn btn-ghost" data-act="home">메인으로</button>' +
      '</div>';

    FM.byId('view').innerHTML = html;
    FM.scrollTop();

    var topNames = topTasks.map(function (t) { return t.text; });
    var b1 = FM.qs('[data-act="to-plan"]');
    if (b1) b1.addEventListener('click', function () {
      FM.planPreset = topNames;
      location.hash = '#/plan';
    });
    FM.qs('[data-act="again"]').addEventListener('click', function () {
      draftState = null;
      FM.clearDraft('diagnosis');
      FM.renderDiagnosis();
      FM.scrollTop();
    });
    FM.qs('[data-act="back"]').addEventListener('click', function () {
      draftState = null;
      FM.renderDiagnosis();
      FM.scrollTop();
    });
    FM.qs('[data-act="home"]').addEventListener('click', function () { location.hash = '#/'; });
  };
})();
