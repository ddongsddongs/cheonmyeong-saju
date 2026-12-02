/* ============================================================
   담묵사주(淡墨) — app.js  (2단계 외부 웹앱)
   상단 4탭 · 24개 아코디언 목차 · 오늘의 포춘쿠키 · 럭키 아이템
   공유 카드(워터마크·URL·QR) · 초대코드 잠금 · 궁합 전체 잠금
   저장: localStorage 키별(cm.profiles.v1 / cm.active.v1 / cm.compat.v1 / cm.cookie.v1 / cm.onboarded.v1)
   서버 없음 — 모든 계산·저장이 이 브라우저 안에서 끝난다.
   ============================================================ */
(function () {
  'use strict';

  var E = window.SajuEngine;
  var R = window.ReportGenerator;
  var G = window.AccessGate;
  var SC = window.ShareCard;

  var SITE_URL = 'https://ddongsddongs.github.io/cheonmyeong-saju/';
  var PROFILE_KEY = 'cm.profiles.v1';
  var ACTIVE_KEY = 'cm.active.v1';
  var COMPAT_KEY = 'cm.compat.v1';
  var TAB_KEY = 'cm.tab.v1';
  var COOKIE_KEY = 'cm.cookie.v1';
  var ONBOARD_KEY = 'cm.onboarded.v1';
  var TABS = ['today', 'glance', 'fortune', 'compat'];

  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  var ELEMS = ['목', '화', '토', '금', '수'];
  var EC = { '목': 'e-목', '화': 'e-화', '토': 'e-토', '금': 'e-금', '수': 'e-수' };
  var SS_SHORT = { '비견': '내 힘', '겁재': '경쟁', '식신': '재주', '상관': '표현', '편재': '큰 재물', '정재': '모으는 돈', '편관': '도전', '정관': '직장', '편인': '직관', '정인': '배움' };
  var ECMAP = { '목': 'var(--e-mok)', '화': 'var(--e-hwa)', '토': 'var(--e-to)', '금': 'var(--e-geum)', '수': 'var(--e-su)' };
  var JOHU_EASY = { '한랭': '차가운 편', '조열': '뜨거운 편', '청랭': '서늘한 편', '온화': '따뜻한 편', '중온': '무난한 편' };
  var YONG_ACTION = {
    '목': '새로 시작하고 자라나는 기운', '화': '열정을 드러내는 기운', '토': '중심을 잡고 버티는 기운',
    '금': '정리하고 결단하는 기운', '수': '생각하고 흐르는 기운'
  };
  var HOURS = [
    '자시 (23:00–01:00)', '축시 (01:00–03:00)', '인시 (03:00–05:00)', '묘시 (05:00–07:00)',
    '진시 (07:00–09:00)', '사시 (09:00–11:00)', '오시 (11:00–13:00)', '미시 (13:00–15:00)',
    '신시 (15:00–17:00)', '유시 (17:00–19:00)', '술시 (19:00–21:00)', '해시 (21:00–23:00)'
  ];

  /* ---------------- 오늘의 포춘 문구 (따뜻하고 재치있게, 겁주는 말 없이) ---------------- */
  var FORTUNES = [
    '오늘은 작은 인사 하나가 생각보다 먼 곳까지 닿는 날이에요.',
    '미뤄 둔 연락 하나, 오늘 보내면 답이 부드럽게 돌아옵니다.',
    '커피 한 잔을 평소보다 천천히 마셔 보세요. 아이디어가 그 틈에서 옵니다.',
    '오늘의 좋은 선택은 늘 \'조금 더 친절한 쪽\'이에요.',
    '책상 위 한 칸만 비워도 마음이 넓어지는 날입니다.',
    '누군가의 부탁은 들어줄 수 있는 만큼만 들어주세요. 그것도 능력이에요.',
    '계획을 조금 줄이면 오히려 더 많이 이루어지는 날이에요.',
    '오래 미뤄 둔 그 일, 오늘 십 분만 손대면 흐름이 바뀝니다.',
    '당신의 속도가 오늘의 정답이에요. 남과 비교하지 마세요.',
    '산책길에서 마주친 작은 것 하나가 오늘의 힌트가 됩니다.',
    '오늘은 \'고맙습니다\' 한마디를 평소보다 크게 해 보세요.',
    '정리한 서랍에서 잊고 있던 기분 좋은 것이 나올 수 있어요.',
    '오늘의 운은 사람에게 있습니다. 혼자 고민하지 말고 말해 보세요.',
    '점심을 조금 더 맛있는 것으로 골라도 좋은 날이에요.',
    '작은 칭찬 하나를 아끼지 마세요. 그게 오늘의 복을 부릅니다.',
    '오늘은 결정을 미루는 대신, 가장 쉬운 것부터 정해 보세요.',
    '창문을 열고 바깥 공기를 한 번 크게 들이마셔 보세요.',
    '오늘은 당신이 생각하는 것보다 주변이 당신을 좋게 보고 있어요.',
    '한 번 웃으면 한 번 풀리는 날이에요. 억지로라도 웃어 보세요.',
    '오늘은 새로 시작하기보다 잘하고 있는 것을 이어가기 좋아요.',
    '누군가에게 길을 알려 주면 당신의 길도 함께 밝아집니다.',
    '좋아하는 노래 한 곡을 끝까지 들어 보세요. 기분이 정돈됩니다.',
    '오늘은 돈보다 시간을 아끼는 선택이 더 이득이에요.',
    '망설여지면 \'나중에 후회할 쪽\'이 아니라 \'지금 설레는 쪽\'을 골라 보세요.',
    '작은 실수는 웃어넘기면 오히려 사람이 남는 날이에요.',
    '오늘은 평소와 다른 길로 한 번 걸어 보세요. 생각이 환해집니다.',
    '따뜻한 물 한 잔이 오늘의 운을 데워 줍니다.',
    '누군가의 좋은 소식이 당신의 기분까지 올려 주는 날이에요.',
    '오늘은 \'아니요\'라고 말해도 미움받지 않는 날이에요.',
    '오늘의 행운은 정리된 가방 안에 숨어 있어요.',
    '한 가지에 집중하면 세 가지가 따라오는 날입니다.',
    '오늘은 사진 한 장을 남겨 보세요. 나중에 좋은 기억이 됩니다.',
    '빌린 것을 돌려주면 다음 운이 그 자리에 앉습니다.',
    '오늘은 당신의 취향을 믿어도 좋아요. 그게 개성이 됩니다.',
    '늦게 시작해도 괜찮아요. 오늘 안에 시작하면 오늘의 승리예요.',
    '좋은 자리보다 편한 자리가 오늘은 더 잘 맞습니다.',
    '누군가를 기다리게 했다면 먼저 사과해 보세요. 금방 풀립니다.',
    '오늘은 질문을 하나 더 하는 사람이 이기는 날이에요.',
    '손글씨로 한 줄 적어 보세요. 마음이 정리됩니다.',
    '오늘은 익숙한 것을 조금만 바꾸면 신선해집니다.',
    '햇빛을 받으며 오 분만 서 있어도 기운이 달라져요.',
    '오늘은 웃긴 영상 하나가 최고의 약이 됩니다.',
    '약속 시간보다 오 분 일찍 도착하면 하루가 여유로워집니다.',
    '오늘은 당신이 준 친절이 다른 곳에서 돌아오는 날이에요.',
    '정말 하고 싶은 일을 종이에 적어 보세요. 첫 단추가 채워집니다.',
    '오늘은 사치가 아니라 \'작은 호사\'가 허락된 날이에요.',
    '고마운 사람에게 이유 없이 연락해 보세요. 서로 좋은 날이 됩니다.',
    '오늘은 서두르지 않을수록 빨리 도착합니다.',
    '한 끼를 천천히 먹으면 오후가 가벼워집니다.',
    '오늘은 새 물건보다 잘 쓰던 물건이 더 힘을 냅니다.',
    '누군가의 이야기를 끝까지 들어 주세요. 신뢰가 쌓입니다.',
    '오늘은 칭찬을 받으면 겸손하게 받아 두세요. 그게 예의예요.',
    '작은 목표 하나를 이루면 나머지가 쉬워지는 날입니다.',
    '오늘은 창가 자리가 행운 자리예요.',
    '편한 신발을 신으면 예상 밖의 좋은 길로 이어집니다.',
    '오늘은 \'괜찮아요\' 한마디가 사람을 살립니다.',
    '메모 한 장이 오늘의 큰 흐름을 바꿉니다.',
    '오늘은 어제보다 조금 더 너그러운 사람이 되어 보세요.',
    '기분이 가라앉으면 물을 마시고 세 번 크게 숨 쉬어 보세요.',
    '오늘은 평소 고맙다고 말 못 했던 사람을 떠올려 보세요.',
    '작은 거절 하나가 큰 여유를 데려오는 날이에요.',
    '오늘은 당신의 아이디어가 남보다 반 발짝 앞서 있어요.',
    '돈을 쓰더라도 오래 쓰는 것에 쓰면 좋은 날입니다.',
    '오늘은 사과보다 감사가 먼저 나오는 날이에요.',
    '책 한 페이지, 그 한 줄이 오늘의 답이 될 수 있어요.',
    '오늘은 당신이 기대는 사람에게 기대도 괜찮은 날이에요.',
    '새벽의 생각보다 낮의 생각을 믿어 보세요.',
    '오늘은 예쁜 것을 보면 운이 따라옵니다. 꽃 한 송이 어떠세요.',
    '한 번에 다 하지 않아도 됩니다. 오늘은 반만 해도 충분해요.',
    '오늘은 말보다 표정이 먼저 통하는 날이에요. 웃어 보세요.',
    '지갑 속 동전 하나를 정리하면 작은 기쁨이 따라옵니다.',
    '오늘은 당신이 누군가의 좋은 소식이 되는 날입니다.',
    '물건을 버리면 자리가 생기고, 자리가 생기면 운이 옵니다.',
    '오늘은 평소 싫어하던 일에서 뜻밖의 재미를 발견해요.',
    '오늘은 \'해 볼게요\'라는 말이 가장 좋은 주문이에요.',
    '커튼을 걷어 두면 하루의 결이 달라집니다.',
    '오늘은 당신의 이름이 좋은 쪽으로 불릴 일이 있어요.',
    '한 사람을 웃게 하면 오늘의 운을 다 쓴 셈이지만, 그게 최고예요.',
    '오늘은 목록을 적는 사람이 여유를 얻습니다.',
    '따뜻한 말 한마디가 차가운 하루를 녹이는 날이에요.',
    '오늘은 미루지 않는 작은 결심 하나로 충분합니다.',
    '누군가의 자리를 대신 지켜 주면 좋은 인연이 남습니다.',
    '오늘은 오래된 물건이 새 쓰임을 찾는 날이에요.',
    '점심 후 오 분의 산책이 오후의 운을 바꿉니다.',
    '오늘은 당신의 판단을 한 번 더 믿어 보세요.',
    '싫은 일을 먼저 하면 하루가 두 배로 가벼워집니다.',
    '오늘은 받는 것보다 먼저 주는 쪽이 복이 큽니다.',
    '오늘은 조용한 사람의 말이 더 크게 들리는 날이에요.',
    '한 가지 색을 정해 입으면 마음이 정돈됩니다.',
    '오늘은 당신이 좋아하는 사람에게 좋은 일이 생깁니다.',
    '컴퓨터를 잠깐 닫으면 답이 보이는 날이에요.',
    '오늘은 지난달의 나에게 고맙다고 말해 주세요.',
    '작은 약속을 지키면 큰 신뢰가 따라오는 날입니다.',
    '오늘은 \'천천히\'가 가장 빠른 길이에요.',
    '빈 의자 하나를 정리하면 새로운 사람이 앉을 자리가 생깁니다.',
    '오늘은 사진 속 옛 얼굴이 힌트를 줍니다.',
    '손을 따뜻하게 하면 마음도 함께 풀리는 날이에요.',
    '오늘은 당신의 취향이 누군가에게 좋은 선물이 됩니다.',
    '한 번의 대화가 오래된 오해를 지우는 날이에요.',
    '오늘은 많이 하지 않아도, 제대로 하면 됩니다.',
    '창밖을 십 초만 바라보면 복잡한 생각이 정리됩니다.',
    '오늘은 평소보다 한 번 더 웃어 보세요. 그게 최고의 개운법이에요.',
    '작은 지출 하나를 줄이면 기분 좋은 저녁이 남습니다.',
    '오늘은 누군가의 장점을 말해 주면 그 말이 당신에게도 돌아옵니다.',
    '새로운 사람보다 오래된 사람에게 마음을 써 보세요.',
    '오늘은 당신의 하루가 누군가의 하루를 살립니다.',
    '정성껏 만든 한 끼가 오늘의 운을 데워 줍니다.',
    '오늘은 \'모르겠어요\'라고 말해도 괜찮아요. 그게 솔직함이에요.',
    '가방을 가볍게 하면 하루가 가볍게 흘러갑니다.',
    '오늘은 받은 만큼이 아니라 준 만큼 채워지는 날이에요.',
    '한 번의 미소가 오늘의 문을 엽니다.',
    '오늘은 당신이 늘 하던 일이 특별해 보이는 날입니다.',
    '감사한 것 세 가지를 적으면 잠이 편안해져요.',
    '오늘은 먼저 다가가는 사람이 좋은 인연을 만듭니다.',
    '오늘의 행운은 당신이 이미 가지고 있는 것 안에 있어요.',
    '한 걸음만 더 걸으면 오늘의 좋은 자리에 닿습니다.',
    '오늘은 작은 용기가 큰 칭찬으로 돌아옵니다.',
    '오늘은 평범한 하루가 가장 오래 기억에 남는 날이에요.'
  ];

  /* ---------------- 럭키 아이템 (오행 용신 기반) ---------------- */
  var LUCKY = {
    '목': { items: ['초록 화분', '새 책', '나무 젓가락'], color: '연둣빛 초록', number: '3 · 8', food: '나물 비빔밥 · 봄나물' },
    '화': { items: ['향초', '붉은 립', '따뜻한 차'], color: '코랄 레드', number: '2 · 7', food: '매콤한 국물 · 구운 고구마' },
    '토': { items: ['도자기 머그', '황토색 노트', '면 손수건'], color: '오트밀 베이지', number: '5 · 10', food: '단호박 · 고구마' },
    '금': { items: ['금속 손목시계', '흰 셔츠', '은색 볼펜'], color: '실버 · 화이트', number: '4 · 9', food: '배 · 도라지' },
    '수': { items: ['유리병', '블루 펜', '검은 우산'], color: '딥 블루', number: '1 · 6', food: '미역국 · 생선 요리' }
  };

  // 예시 사주 — 1992-05-15 양력 오시(11:00~13:00). 체험용 가상 인물이며 실제 인물과 무관하다.
  var SAMPLE_PROFILE = {
    id: 'me', name: '예시', y: 1992, m: 5, d: 15,
    isLunar: false, isLeap: false, hourIdx: 6, gender: 'M', relation: '나'
  };

  var state = {
    profiles: [],
    activeId: null,
    onboarded: false,
    tab: 'today',
    chart: null,
    chartKey: '',
    report: null,
    shareCanvas: null,
    compat: { mode: 'auto', id: null, partner: null },
    openSec: null,
    cookieOpen: 0
  };

  /* ---------------- 유틸 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function today() {
    var d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
  }
  function dateLabel(t) {
    var w = WEEK[new Date(t.y, t.m - 1, t.d).getDay()];
    return t.y + '년 ' + t.m + '월 ' + t.d + '일 ' + w + '요일';
  }
  function readJSON(key, fb) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fb; }
    catch (e) { return fb; }
  }
  function writeJSON(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* 저장 불가 시 무시 */ }
  }
  function writeRaw(key, v) {
    try { localStorage.setItem(key, v); } catch (e) { /* 무시 */ }
  }
  function hashStr(s) {
    var h = 2166136261;
    s = String(s);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function stripTags(s) {
    return String(s == null ? '' : s)
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ').trim();
  }

  /* ================ 첫 방문 온보딩 ================ */
  function buildOnboardForm() {
    var ySel = $('#obYear'), mSel = $('#obMonth'), dSel = $('#obDay'), hSel = $('#obHour');
    if (!ySel || !mSel || !dSel || !hSel || ySel.options.length) return;
    var y, m, d;
    ySel.appendChild(new Option('년', ''));
    for (y = 2050; y >= 1900; y--) ySel.appendChild(new Option(y + '년', String(y)));
    mSel.appendChild(new Option('월', ''));
    for (m = 1; m <= 12; m++) mSel.appendChild(new Option(m + '월', String(m)));
    dSel.appendChild(new Option('일', ''));
    for (d = 1; d <= 31; d++) dSel.appendChild(new Option(d + '일', String(d)));
    hSel.appendChild(new Option('시간 모름', ''));
    HOURS.forEach(function (lbl, i) { hSel.appendChild(new Option(lbl, String(i))); });

    $('#obYear').addEventListener('change', syncOnboardDays);
    $('#obMonth').addEventListener('change', syncOnboardDays);
    document.querySelectorAll('input[name="obCal"]').forEach(function (r) {
      r.addEventListener('change', function () {
        $('#obLeapWrap').hidden = $('input[name="obCal"]:checked').value !== 'L';
        syncOnboardDays();
      });
    });
  }

  function syncOnboardDays() {
    var y = parseInt($('#obYear').value, 10);
    var m = parseInt($('#obMonth').value, 10);
    var isL = ($('input[name="obCal"]:checked') || {}).value === 'L';
    var max = (y && m) ? (isL ? 30 : new Date(y, m, 0).getDate()) : 31;
    var cur = parseInt($('#obDay').value, 10) || 0;
    var html = '<option value="">일</option>';
    for (var d = 1; d <= max; d++) {
      html += '<option value="' + d + '"' + (d === cur ? ' selected' : '') + '>' + d + '일</option>';
    }
    $('#obDay').innerHTML = html;
  }

  function obError(msg) {
    var el = $('#obError');
    if (!el) return;
    if (msg) { el.textContent = msg; el.hidden = false; }
    else { el.textContent = ''; el.hidden = true; }
  }

  function resetOnboardForm() {
    obError('');
    var nameEl = $('#obName');
    if (nameEl) nameEl.value = '';
    var yEl = $('#obYear'), mEl = $('#obMonth'), dEl = $('#obDay'), hEl = $('#obHour');
    if (yEl) yEl.value = '';
    if (mEl) mEl.value = '';
    if (dEl) dEl.value = '';
    if (hEl) hEl.value = '';
    var calS = document.querySelector('input[name="obCal"][value="S"]');
    if (calS) calS.checked = true;
    var leap = $('#obLeap');
    if (leap) leap.checked = false;
    var lw = $('#obLeapWrap');
    if (lw) lw.hidden = true;
    document.querySelectorAll('input[name="obGender"]').forEach(function (r) { r.checked = false; });
    syncOnboardDays();
  }

  function showOnboarding() {
    buildOnboardForm();
    resetOnboardForm();
    $('#onboard').hidden = false;
    $('#appShell').hidden = true;
    document.body.classList.add('is-onboarding');
    window.scrollTo(0, 0);
  }

  function hideOnboarding() {
    $('#onboard').hidden = true;
    $('#appShell').hidden = false;
    document.body.classList.remove('is-onboarding');
    window.scrollTo(0, 0);
  }

  function applyFirstProfile(profile) {
    profile.id = 'me';
    state.profiles = [profile];
    state.activeId = 'me';
    state.onboarded = true;
    state.compat = { mode: 'auto', id: null, partner: null };
    state.chart = null; state.chartKey = ''; state.report = null;
    state.openSec = null;
    saveProfiles();
    saveCompat();
    writeRaw(ACTIVE_KEY, 'me');
    writeRaw(ONBOARD_KEY, '1');
    hideOnboarding();
    updateHeader();
    setTab('today');
  }

  function submitOnboarding(e) {
    if (e) e.preventDefault();
    obError('');
    var gy = $('#obYear').value, gm = $('#obMonth').value, gd = $('#obDay').value;
    var genderEl = $('input[name="obGender"]:checked');
    if (!gy || !gm || !gd) { obError('생년월일(연·월·일)을 모두 골라 주세요.'); return; }
    if (!genderEl) { obError('성별을 골라 주세요. 사주에서 10년 흐름의 방향을 정하는 데 쓰입니다.'); return; }

    var obj = {
      id: 'me',
      name: ($('#obName').value || '').trim().slice(0, 20),
      relation: '나',
      gender: genderEl.value,
      isLunar: $('input[name="obCal"]:checked').value === 'L',
      isLeap: $('input[name="obCal"]:checked').value === 'L' ? !!$('#obLeap').checked : false,
      y: parseInt(gy, 10),
      m: parseInt(gm, 10),
      d: parseInt(gd, 10),
      hourIdx: $('#obHour').value === '' ? null : parseInt($('#obHour').value, 10)
    };
    try {
      E.buildChart({ year: obj.y, month: obj.m, day: obj.d, isLunar: obj.isLunar, isLeap: obj.isLeap, hourIdx: obj.hourIdx, gender: obj.gender });
    } catch (err) {
      obError('이 날짜로는 사주를 세울 수 없습니다. 달력과 날짜를 확인해 주세요.');
      return;
    }
    applyFirstProfile(obj);
    showToast('사주를 펼쳤습니다. 오늘 포춘부터 보세요.');
  }

  // 예시 사주 (1992-05-15 양력 오시) — 어떤 개인정보도 저장하지 않는다
  function useDemoProfile() {
    applyFirstProfile(Object.assign({}, SAMPLE_PROFILE));
    showToast('예시 사주로 체험 중입니다. 프로필에서 내 생년월일로 바꿀 수 있어요.');
  }

  /* ---------------- 저장/초기화 ---------------- */
  function init() {
    var ps = readJSON(PROFILE_KEY, null);
    if (!Array.isArray(ps) || !ps.length) {
      // 첫 방문: 아무 프로필도 만들지 않고 온보딩 화면을 띄운다.
      state.profiles = [];
      state.activeId = null;
      state.onboarded = false;
      state.tab = 'today';
      return;
    }
    state.profiles = ps.map(function (p) {
      return Object.assign({ relation: '나' }, p);
    });
    state.onboarded = true;

    var aid = null;
    try { aid = localStorage.getItem(ACTIVE_KEY); } catch (e) { }
    if (!aid || !state.profiles.some(function (p) { return p.id === aid; })) {
      aid = state.profiles[0].id;
      writeRaw(ACTIVE_KEY, aid);
    }
    state.activeId = aid;

    var c = readJSON(COMPAT_KEY, null);
    if (c && typeof c === 'object') state.compat = Object.assign(state.compat, c);

    try { state.tab = sessionStorage.getItem(TAB_KEY) || 'today'; } catch (e) { }
    if (TABS.indexOf(state.tab) < 0) state.tab = 'today';
    state.cookieOpen = cookieCount(today());
  }

  function activeProfile() {
    return state.profiles.filter(function (p) { return p.id === state.activeId; })[0] || state.profiles[0] || null;
  }
  function saveProfiles() { writeJSON(PROFILE_KEY, state.profiles); }
  function saveCompat() { writeJSON(COMPAT_KEY, state.compat); }

  function setActive(id) {
    if (!state.profiles.some(function (p) { return p.id === id; })) return;
    state.activeId = id;
    writeRaw(ACTIVE_KEY, id);
    state.chart = null; state.chartKey = ''; state.report = null;
    state.openSec = null;
    state.cookieOpen = cookieCount(today());
    updateHeader();
    renderAll();
  }

  /* ---------------- 사주/리포트 캐시 ---------------- */
  function inputOf(p) {
    return {
      year: p.y, month: p.m, day: p.d,
      isLunar: !!p.isLunar, isLeap: !!p.isLeap,
      hourIdx: (p.hourIdx === null || p.hourIdx === undefined) ? null : p.hourIdx,
      gender: p.gender || 'M'
    };
  }
  function chartFor(p) {
    var i = inputOf(p);
    var key = [i.year, i.month, i.day, i.isLunar ? 'L' : 'S', i.isLeap ? '1' : '0',
      i.hourIdx === null ? '-' : i.hourIdx, i.gender].join('|');
    if (key !== state.chartKey) {
      state.chart = E.buildChart(i);
      state.chartKey = key;
      state.report = null;
    }
    return state.chart;
  }
  function reportFor() {
    if (!state.report) state.report = R.build(state.chart, { today: today() });
    return state.report;
  }

  function pillarsText(c) {
    return ['year', 'month', 'day', 'hour'].map(function (k) {
      var p = c.pillars[k];
      return p ? E.STEMS[p.stem] + E.BRANCHES[p.branch] : null;
    }).filter(Boolean).join(' ');
  }

  /* ---------------- 생년월일 표기 ---------------- */
  function hourText(h) {
    if (h === null || h === undefined) return '시간 모름';
    return HOURS[h].replace(' (', ' · ').replace(')', '');
  }
  function birthFull(p) {
    var s = (p.isLunar ? '음력 ' : '양력 ') + p.y + '.' + pad2(p.m) + '.' + pad2(p.d);
    if (p.isLunar && p.isLeap) s += ' (윤달)';
    return s + ' · ' + hourText(p.hourIdx) + ' · ' + (p.gender === 'F' ? '여성' : '남성');
  }
  function birthShort(p) {
    return p.y + '.' + pad2(p.m) + '.' + pad2(p.d) + ' · ' + (p.gender === 'F' ? '여' : '남');
  }

  /* ================ 잠금 / 초대코드 ================ */
  function lockBadgeHTML(text) {
    return '<span class="lock-badge"><svg aria-hidden="true"><use href="#i-lock"/></svg>' + (text || '잠금') + '</span>';
  }

  function gateButtonHTML(label) {
    return '<button class="btn-primary" type="button" data-action="open-gate">' +
      '<svg aria-hidden="true"><use href="#i-key"/></svg>' + (label || '지인 초대코드 입력') + '</button>';
  }

  function renderGateStatus() {
    var el = $('#gateStatus');
    if (!el) return;
    if (G.isUnlocked()) {
      el.innerHTML = '<div class="gate-ok"><svg aria-hidden="true"><use href="#i-check"/></svg>' +
        '<div><b>' + esc(G.state().label) + ' 인증됨</b><span>심층 리포트 24개와 궁합 전체가 열려 있습니다.</span></div>' +
        '<button class="link-btn" type="button" data-action="lock-again">해제</button></div>';
    } else {
      el.innerHTML = '<div class="gate-free"><b>지금은 무료 이용 중</b><span>오늘 포춘 · 내 사주 · 무료 리포트 3개를 읽을 수 있습니다.</span></div>';
    }
  }

  function openGate() {
    renderGateStatus();
    var msg = $('#gateMsg');
    if (msg) { msg.textContent = ''; msg.className = 'gate-msg'; }
    $('#gateModal').hidden = false;
    document.body.classList.add('lock-scroll');
    setTimeout(function () { var i = $('#gateCode'); if (i) i.focus(); }, 60);
  }

  function closeGate() {
    $('#gateModal').hidden = true;
    unlockBodyIfClear();
  }

  function unlockBodyIfClear() {
    if ($('#reportOverlay').hidden && $('#shareModal').hidden && $('#legalModal').hidden && $('#sheetWrap').hidden && $('#gateModal').hidden) {
      document.body.classList.remove('lock-scroll');
    }
  }

  function submitGate(e) {
    if (e) e.preventDefault();
    var input = $('#gateCode');
    var msg = $('#gateMsg');
    var btn = $('#gateSubmit');
    var code = input ? input.value : '';

    msg.textContent = '';
    msg.className = 'gate-msg';
    if (!code.trim()) {
      msg.textContent = '초대코드를 입력해 주세요.';
      msg.className = 'gate-msg is-bad';
      return;
    }
    if (btn) { btn.disabled = true; btn.textContent = '확인 중…'; }

    G.unlock(code).then(function (res) {
      if (btn) { btn.disabled = false; btn.textContent = '잠금 해제'; }
      if (res.ok) {
        if (input) input.value = '';
        msg.textContent = '잠금이 해제되었습니다. 이제 모든 리포트를 읽을 수 있어요.';
        msg.className = 'gate-msg is-good';
        renderGateStatus();
        refreshAll();
        showToast('초대코드 인증 완료 — 전체 리포트가 열렸습니다');
      } else {
        msg.textContent = res.reason === 'unavailable'
          ? '이 브라우저에서는 코드 확인 기능을 쓸 수 없습니다. 최신 브라우저에서 다시 시도해 주세요.'
          : '코드가 맞지 않습니다. 대소문자와 띄어쓰기를 확인해 주세요.';
        msg.className = 'gate-msg is-bad';
      }
    });
  }

  function lockAgain() {
    openSheet('잠금 상태로 되돌리기', '<p class="rep-p" style="margin:0">초대코드 인증을 해제합니다. 이 브라우저에서 코드를 다시 넣으면 언제든 열 수 있습니다.</p>',
      '<div class="btn-row"><button class="btn" type="button" data-action="close-sheet">취소</button>' +
      '<button class="btn danger" type="button" data-action="do-lock">잠금으로 되돌리기</button></div>');
  }

  function doLock() {
    G.lock();
    closeSheet();
    renderGateStatus();
    refreshAll();
    showToast('잠금 상태로 되돌렸습니다');
  }

  function confirmRestartOnboarding() {
    openSheet('내 사주 처음부터 다시 입력',
      '<p class="rep-p" style="margin:0">이 브라우저에 저장된 프로필(내 사주·가족·지인)과 궁합 기록이 모두 지워지고 첫 화면으로 돌아갑니다. 되돌릴 수 없습니다. 초대코드 인증은 그대로 유지됩니다.</p>',
      '<div class="btn-row"><button class="btn" type="button" data-action="close-sheet">취소</button>' +
      '<button class="btn danger" type="button" data-action="do-restart">지우고 다시 시작</button></div>');
  }

  function restartOnboarding() {
    try {
      localStorage.removeItem(PROFILE_KEY);
      localStorage.removeItem(ACTIVE_KEY);
      localStorage.removeItem(COMPAT_KEY);
      localStorage.removeItem(COOKIE_KEY);
      localStorage.removeItem(ONBOARD_KEY);
    } catch (e) { /* 무시 */ }
    state.profiles = [];
    state.activeId = null;
    state.onboarded = false;
    state.chart = null; state.chartKey = ''; state.report = null;
    state.shareCanvas = null;
    state.openSec = null;
    state.compat = { mode: 'auto', id: null, partner: null };
    closeSheet();
    closeReport();
    showOnboarding();
  }

  /* ================ 공유 카드 ================ */
  function shareCardData() {
    var p = activeProfile();
    var c = chartFor(p);
    var f = E.dayFortune(c, today());
    var il = R.ILGAN[E.STEMS[c.pillars.day.stem]];
    var trait = [];
    if (c.gyeokguk && c.gyeokguk.easy) trait.push(c.gyeokguk.easy);
    trait.push(il.strength.split(',')[0].trim());
    return {
      name: p.name && p.name !== '이름 없음' ? p.name : '',
      dayHan: E.STEMS[c.pillars.day.stem] + E.BRANCHES[c.pillars.day.branch],
      dayKo: E.STEM_KO[c.pillars.day.stem] + E.BRANCH_KO[c.pillars.day.branch],
      dayElem: E.ELEMS[E.STEM_ELEM[c.pillars.day.stem]],
      dayKoSentence: il.line,
      trait: trait.join(' · '),
      keywords: f.keywords,
      dateLine: dateLabel(today()) + ' · 오늘의 조화 ' + f.score + '점',
      url: SITE_URL
    };
  }

  function openShare() {
    var p = activeProfile();
    if (!p) return;
    var prev = $('#sharePreview');
    prev.innerHTML = '<p class="share-loading">사주 카드를 그리는 중…</p>';
    $('#shareModal').hidden = false;
    document.body.classList.add('lock-scroll');
    SC.render(shareCardData(), {}).then(function (canvas) {
      state.shareCanvas = canvas;
      prev.innerHTML = '';
      canvas.className = 'share-canvas';
      prev.appendChild(canvas);
      var nb = $('#shareNativeBtn');
      if (nb && !SC.canShareFile()) nb.hidden = true;
    }).catch(function () {
      prev.innerHTML = '<p class="share-loading">카드를 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.</p>';
    });
  }

  function closeShare() {
    $('#shareModal').hidden = true;
    unlockBodyIfClear();
  }

  function saveCard() {
    if (!state.shareCanvas) return;
    SC.download(state.shareCanvas).then(function () {
      showToast('사주 카드 이미지를 저장했습니다');
    }).catch(function () {
      showToast('저장에 실패했습니다. 길게 눌러 이미지를 저장해 주세요');
    });
  }

  function shareNative() {
    if (!state.shareCanvas) return;
    SC.share(state.shareCanvas).then(function (ok) {
      if (!ok) showToast('이 브라우저에서는 공유 대신 이미지 저장을 써 주세요');
    });
  }

  /* ================ 약관 · 정책 ================ */
  var LEGAL = {
    privacy: {
      title: '개인정보처리방침',
      html: '' +
        '<p class="lg-date">시행일: 2026년 12월 2일</p>' +
        '<h4>1. 수집하는 개인정보</h4>' +
        '<p>담묵사주(淡墨, 이하 “서비스”)는 회원가입이 없고, 운영자는 이용자의 개인정보를 <b>수집·저장·전송하지 않습니다</b>. 서버도 두지 않습니다.</p>' +
        '<ul><li>이름(선택), 생년월일, 양력·음력 구분, 태어난 시각, 성별은 이용자가 입력한 순간 <b>이용자 브라우저의 localStorage</b>에만 저장됩니다.</li>' +
        '<li>입력값은 외부 서버·클라우드·분석 도구로 전송되지 않습니다.</li>' +
        '<li>궁합에 입력한 상대의 생년월일도 같은 브라우저에만 남습니다.</li></ul>' +
        '<h4>2. 이용 목적</h4>' +
        '<p>오직 화면에 사주 원국과 운세를 계산해 보여 주기 위해서만 사용됩니다. 계산 역시 이용자 기기 안에서 JavaScript로 수행됩니다.</p>' +
        '<h4>3. 보관과 파기</h4>' +
        '<p>저장된 값은 이용자가 직접 지울 수 있습니다. 프로필에서 사람을 삭제하거나, 브라우저 설정에서 이 사이트의 데이터를 지우면 즉시 사라집니다. 운영자는 해당 데이터에 접근할 수 없으므로 별도의 파기 절차가 필요하지 않습니다.</p>' +
        '<h4>4. 제3자 제공·위탁</h4>' +
        '<p>제3자에게 제공하거나 처리를 위탁하는 개인정보가 없습니다. 다만 화면 표시를 위해 Google Fonts와 Pretendard 폰트 파일을 외부 CDN에서 불러오며, 이 과정에서 접속 IP 등 일반적인 웹 요청 정보가 해당 사업자에게 전달될 수 있습니다. 폰트가 로드되지 않아도 서비스는 기기 기본 글꼴로 정상 동작합니다.</p>' +
        '<h4>5. 쿠키·추적</h4>' +
        '<p>광고·분석 쿠키를 쓰지 않습니다. 초대코드 인증 여부만 브라우저에 저장됩니다(코드 원문이 아닌 해시).</p>' +
        '<h4>6. 문의</h4>' +
        '<p>서비스 관련 문의: <a href="https://github.com/ddongsddongs/cheonmyeong-saju/issues" target="_blank" rel="noopener">GitHub 저장소 이슈</a></p>'
    },
    terms: {
      title: '이용약관',
      html: '' +
        '<p class="lg-date">시행일: 2026년 12월 2일</p>' +
        '<h4>1. 서비스 내용</h4>' +
        '<p>“담묵사주”는 생년월일시를 바탕으로 만세력 원국, 오행, 오늘의 운과 포춘, 평생 리포트를 보여 주는 <b>무료 참고용 웹앱</b>입니다. 설치가 필요 없고, 접속만으로 이용할 수 있습니다.</p>' +
        '<h4>2. 무료 이용과 초대코드</h4>' +
        '<p>오늘 포춘, 내 사주, 무료 리포트 3개(타고난 기질, 10년 흐름, 재물운)는 누구나 무료로 볼 수 있습니다. 나머지 심층 리포트 21개와 궁합 탭 전체(점수·등급·해설)는 지인 초대코드로 열립니다. 코드는 양도·판매할 수 없으며, 운영자는 사정에 따라 코드를 바꾸거나 유료 이용을 도입할 수 있습니다.</p>' +
        '<h4>3. 이용자의 의무</h4>' +
        '<ul><li>타인의 생년월일 등 정보를 입력할 때는 본인의 동의를 받아야 합니다.</li>' +
        '<li>서비스를 복제·변조하거나 자동화된 방법으로 과도하게 접속해 운영을 방해해서는 안 됩니다.</li></ul>' +
        '<h4>4. 지적재산</h4>' +
        '<p>서비스의 화면 구성과 해설 문장, 이미지의 권리는 운영자에게 있습니다. 개인적 감상과 공유는 자유롭게 하되, 상업적 재판매는 허락하지 않습니다. 결과 카드 이미지는 개인 SNS에 공유해도 됩니다.</p>' +
        '<h4>5. 서비스의 변경·중단</h4>' +
        '<p>운영자는 예고 없이 기능을 바꾸거나 서비스를 중단할 수 있습니다. 무료로 제공되는 기능에 대해 별도의 보상을 하지 않습니다.</p>' +
        '<h4>6. 책임의 한계</h4>' +
        '<p>서비스는 있는 그대로 제공되며, 이용자가 이 서비스의 내용을 믿고 내린 결정의 결과에 대해 운영자는 법령이 허용하는 범위에서 책임을 지지 않습니다. 자세한 내용은 <button class="link-btn" type="button" data-action="open-legal" data-doc="disclaimer">면책 고지</button>를 따릅니다.</p>' +
        '<h4>7. 준거법</h4>' +
        '<p>이 약관은 대한민국 법률에 따릅니다.</p>'
    },
    disclaimer: {
      title: '면책 고지',
      html: '' +
        '<h4>1. 참고 정보입니다</h4>' +
        '<p>이 서비스의 모든 해설과 포춘 문구는 전통 명리학(사주·만세력)을 현대어로 풀어 쓴 <b>참고 정보</b>입니다. 과학적으로 검증된 예측이 아니며, 미래를 단정하지 않습니다.</p>' +
        '<h4>2. 의료·법률·투자 판단의 근거가 아닙니다</h4>' +
        '<p>건강, 질병, 소송·계약, 투자·재산, 진로·이직 등 중요한 결정은 반드시 해당 분야 전문가와 상담하고 스스로의 판단으로 내려 주세요. 이 서비스의 문장을 근거로 한 결정의 결과에 대해 운영자는 책임을 지지 않습니다.</p>' +
        '<h4>3. 계산의 한계</h4>' +
        '<p>사주는 태어난 시각을 모르면 시주를 비우고 연·월·일주로 해석합니다. 음력·윤달 변환과 절기 계산은 1900~2050년 범위의 근사 천문 계산을 쓰므로, 정밀 만세력과 하루 이틀 차이가 날 수 있습니다. 1900년 이전, 2050년 이후 출생은 지원하지 않습니다.</p>' +
        '<h4>4. 개인정보</h4>' +
        '<p>입력한 생년월일시는 기기 안에만 저장되며 운영자는 볼 수 없습니다. 기기를 잃거나 브라우저 데이터를 지우면 복구할 수 없습니다.</p>' +
        '<h4>5. 초대코드</h4>' +
        '<p>초대코드는 지인을 위한 무료 열람 수단입니다. 코드가 외부에 공개되면 운영자는 예고 없이 코드를 교체할 수 있습니다.</p>'
    }
  };

  function openLegal(doc) {
    var d = LEGAL[doc] || LEGAL.privacy;
    $('#legalTitle').textContent = d.title;
    $('#legalBody').innerHTML = d.html;
    $('#legalModal').hidden = false;
    document.body.classList.add('lock-scroll');
    $('#legalBody').scrollTop = 0;
  }

  function closeLegal() {
    $('#legalModal').hidden = true;
    unlockBodyIfClear();
  }

  /* 전체 화면 다시 그리기 (잠금 해제 직후 등) */
  function refreshAll() {
    if (!activeProfile()) return;
    state.report = null;
    state.chart = null; state.chartKey = '';
    updateHeader();
    renderAll();
    if (!$('#reportOverlay').hidden) openReport(null, true);
  }

  /* ---------------- 공통 조각 ---------------- */
  function ringSVG(score) {
    var cls = score >= 66 ? '' : score >= 50 ? ' mid' : ' low';
    var C = 2 * Math.PI * 44;
    var off = C * (1 - Math.max(0, Math.min(100, score)) / 100);
    return '<div class="ring' + cls + '">' +
      '<svg viewBox="0 0 104 104" aria-hidden="true">' +
      '<circle class="track" cx="52" cy="52" r="44"/>' +
      '<circle class="bar" cx="52" cy="52" r="44" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/>' +
      '</svg>' +
      '<div class="ring-num"><b>' + score + '</b><span>오늘의 조화</span></div>' +
      '</div>';
  }
  function gauge(label, en, val, text) {
    var cls = val >= 66 ? '' : val >= 50 ? ' mid' : ' low';
    return '<div class="gauge-item">' +
      '<div class="gauge-top"><b>' + label + '<em>' + en + '</em></b><span>' + val + '</span></div>' +
      '<div class="gauge-track"><div class="gauge-fill' + cls + '" style="width:' + Math.max(6, val) + '%"></div></div>' +
      '<p class="gauge-text">' + esc(text) + '</p>' +
      '</div>';
  }
  function tagHTML(k, v) {
    return '<span class="tag">' + esc(k) + ' <b>' + esc(v) + '</b></span>';
  }
  function josa(word, a, b) {
    var s = String(word);
    var c = s.charCodeAt(s.length - 1);
    var has = (c >= 0xAC00 && c <= 0xD7A3) ? ((c - 0xAC00) % 28) !== 0 : false;
    return s + (has ? a : b);
  }
  function koPillar(p) { return E.STEM_KO[p.stem] + E.BRANCH_KO[p.branch]; }
  function strengthEasy(l) { return { '신강': '힘찬 편', '중화': '고른 편', '신약': '여린 편' }[l] || l; }
  function ssShort(k) { return SS_SHORT[k] || k; }
  function scoreTone(s) {
    if (s >= 78) return { t: '기운이 활짝 열린 날', d: '미뤄 둔 일을 꺼내기 좋습니다. 오늘의 결정은 오래 남습니다.' };
    if (s >= 66) return { t: '순조롭게 흐르는 날', d: '큰 무리 없이 일이 풀립니다. 한 걸음 더 내디뎌 보세요.' };
    if (s >= 56) return { t: '무난하게 지나가는 날', d: '욕심을 조금 덜면 편안합니다. 작은 정리에 복이 있습니다.' };
    if (s >= 46) return { t: '천천히 가는 날', d: '속도를 낮추면 오히려 정확해집니다. 확인을 두 번 하세요.' };
    return { t: '안으로 다스리는 날', d: '나서기보다 살피는 날입니다. 몸과 마음을 먼저 챙기세요.' };
  }

  /* ---------------- 상단 헤더 ---------------- */
  function updateHeader() {
    var p = activeProfile();
    if (!p) return;
    var c = null;
    try { c = chartFor(p); } catch (e) { c = null; }
    $('#headName').textContent = p.name || '내 사주';
    $('#headMeta').textContent = birthShort(p);
    $('#headAvatar').textContent = c ? E.STEMS[c.pillars.day.stem] : '命';
    var gateBtn = $('#footGateBtn');
    if (gateBtn) {
      gateBtn.textContent = G.isUnlocked() ? '초대코드 인증됨' : '초대코드';
      gateBtn.classList.toggle('is-on', G.isUnlocked());
    }
  }

  /* ---------------- 탭 ---------------- */
  function setTab(name, opts) {
    if (!activeProfile()) { showOnboarding(); return; }
    if (TABS.indexOf(name) < 0) name = 'today';
    state.tab = name;
    try { sessionStorage.setItem(TAB_KEY, name); } catch (e) { }
    TABS.forEach(function (t) {
      var v = $('#view-' + t);
      if (v) v.hidden = t !== name;
      var b = $('#tab-' + t);
      if (b) {
        b.classList.toggle('is-on', t === name);
        b.setAttribute('aria-selected', t === name ? 'true' : 'false');
      }
    });
    renderView(name);
    if (!opts || !opts.keepScroll) window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function renderAll() {
    if (!activeProfile()) return;
    renderView('today');
    if (state.tab !== 'today') renderView(state.tab);
  }

  function renderView(name) {
    try {
      if (name === 'today') renderToday();
      else if (name === 'glance') renderGlance();
      else if (name === 'fortune') renderFortune();
      else if (name === 'compat') renderCompat();
    } catch (err) {
      var box = $('#view-' + name);
      if (box) {
        box.innerHTML = '<div class="card"><h2 class="sec-head" style="margin:0 0 8px">사주를 읽지 못했습니다</h2>' +
          '<p class="gauge-text">저장된 생년월일을 확인해 주세요. 프로필 메뉴에서 정보를 수정할 수 있습니다.</p></div>';
      }
    }
  }

  /* ---------------- 오늘 포춘 ---------------- */
  function currentDaewoon(c, t) {
    var age = t.y - c.solar.y;
    var list = c.daewoon.list || [];
    for (var i = 0; i < list.length; i++) {
      if (age >= list[i].startAge && age <= list[i].endAge) return list[i];
    }
    return null;
  }

  function cookieDateKey(t) { return t.y + '-' + t.m + '-' + t.d; }

  function cookieCount(t) {
    var s = readJSON(COOKIE_KEY, null);
    if (!s || s.date !== cookieDateKey(t)) return 0;
    return Math.max(0, Math.min(3, s.n || 0));
  }
  function saveCookieCount(n, t) {
    writeJSON(COOKIE_KEY, { date: cookieDateKey(t), n: n });
  }
  function cookieSeed(p, t) {
    return [p.y, p.m, p.d, p.hourIdx == null ? '-' : p.hourIdx, p.gender || 'M',
      t.y, t.m, t.d].join('|');
  }
  function cookieLine(p, t, k) {
    var h = hashStr(cookieSeed(p, t) + '#' + (k || 0));
    return FORTUNES[h % FORTUNES.length];
  }

  function luckyFor(c, p, t) {
    var el = c.yongsin.elem;
    var base = LUCKY[el] || LUCKY['토'];
    var h = hashStr(cookieSeed(p, t) + 'lucky');
    return {
      elem: el,
      item: base.items[h % base.items.length],
      color: base.color,
      number: base.number,
      food: base.food
    };
  }

  function cookieCardHTML(p, c, t) {
    var n = state.cookieOpen;
    var opened = n > 0;
    var phrase = opened ? cookieLine(p, t, n - 1) : '';
    var dots = '';
    for (var i = 0; i < 3; i++) dots += '<i class="' + (i < n ? 'on' : '') + '"></i>';

    return '<div class="card cookie-card">' +
      '<div class="cookie-top"><h2>오늘의 포춘쿠키</h2><span>' + (opened ? n + ' / 3' : '하루 세 번') + '</span></div>' +
      '<div class="cookie-stage">' +
      '<button class="cookie' + (opened ? ' is-open' : '') + '" type="button" data-action="crack-cookie" aria-label="오늘의 포춘쿠키 깨기">' +
      '<svg viewBox="0 0 100 96" aria-hidden="true">' +
      '<g class="half left"><path d="M50 10a38 38 0 0 0 0 76l-6-9 7-9-7-10 7-9-7-10 7-9-7-10z" fill="var(--amber)" opacity="0.95"/></g>' +
      '<g class="half right"><path d="M50 10a38 38 0 0 1 0 76l6-9-7-9 7-10-7-9 7-10-7-9 7-10z" fill="var(--amber)" opacity="0.95"/></g>' +
      '<g fill="#8A5A18" opacity="0.5"><circle cx="33" cy="32" r="3.2"/><circle cx="62" cy="40" r="2.9"/><circle cx="35" cy="58" r="2.7"/><circle cx="58" cy="70" r="2.3"/></g>' +
      '<g class="crumb" fill="var(--amber)"><circle cx="16" cy="36" r="2.2"/><circle cx="84" cy="30" r="1.8"/><circle cx="76" cy="72" r="2"/><circle cx="22" cy="70" r="1.6"/></g>' +
      '</svg></button>' +
      (opened
        ? '<div class="cookie-phrase"><span class="cp-tag">오늘의 한마디</span><p>' + esc(phrase) + '</p></div>'
        : '<p class="cookie-hint">쿠키를 눌러 오늘의 한마디를 꺼내 보세요</p>') +
      '</div>' +
      '<div class="cookie-foot">' +
      '<span class="cookie-dots" aria-label="오늘 연 횟수">' + dots + '</span>' +
      (opened
        ? (n < 3
          ? '<button class="cookie-btn" type="button" data-action="crack-cookie">한 번 더 열기</button>'
          : '<button class="cookie-btn" type="button" disabled>오늘은 여기까지</button>')
        : '<button class="cookie-btn primary" type="button" data-action="crack-cookie">포춘쿠키 깨기</button>') +
      '<button class="cookie-btn" type="button" data-action="copy-caption"><svg aria-hidden="true" style="width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2;display:inline-block;vertical-align:-2px;margin-right:4px"><use href="#i-copy"/></svg>한 줄 복사</button>' +
      '</div>' +
      '<p class="cookie-caption">' + (opened ? '한 줄을 복사해 스레드 · 카톡에 붙여 보세요. 사이트 주소가 함께 들어갑니다.' : '매일 문구가 바뀌고, 하루 세 번까지 열 수 있어요.') + '</p>' +
      '</div>';
  }

  function renderToday() {
    var p = activeProfile();
    var c = chartFor(p);
    var t = today();
    var f = E.dayFortune(c, t);
    var dw = currentDaewoon(c, t);
    var tone = scoreTone(f.score);
    var il = R.ILGAN[E.STEMS[c.pillars.day.stem]];
    var dayKo = E.STEM_KO[f.dayPillar.stem] + E.BRANCH_KO[f.dayPillar.branch];
    var dayHan = E.STEMS[f.dayPillar.stem] + E.BRANCHES[f.dayPillar.branch];
    var seunKo = E.STEM_KO[f.seun.stem] + E.BRANCH_KO[f.seun.branch];
    var dwKo = dw ? E.STEM_KO[dw.stem] + E.BRANCH_KO[dw.branch] : '';
    var yong = c.yongsin.elem;
    var lucky = luckyFor(c, p, t);

    // 히어로 우측의 오행 미니 그래픽
    var maxPct = 1;
    ELEMS.forEach(function (e) { if (c.elements.pct[e] > maxPct) maxPct = c.elements.pct[e]; });
    var spark = '<div class="hero-spark" aria-hidden="true">' + ELEMS.map(function (e) {
      var hgt = Math.max(8, Math.round(46 * (c.elements.pct[e] / maxPct)));
      return '<i class="' + (e === yong ? 'on' : '') + '" style="height:' + hgt + 'px;' +
        (e === yong ? 'background:' + ECMAP[e] : '') + '"></i>';
    }).join('') + '</div>';

    var h = '';
    h += '<div class="hero">' +
      '<div class="hero-date"><span class="live-dot"></span>' + dateLabel(t) + '</div>' +
      '<h1 class="hero-title">오늘은 <em>' + dayKo + '</em>일,<br>' + esc(f.info.key) + ' 쪽으로 기우는 하루</h1>' +
      '<p class="hero-sub">' + esc(f.info.tone) + '. ' + tone.d + '</p>' +
      '<div class="hero-badges">' +
      '<span class="badge is-emerald">今日 <b>' + dayHan + '</b></span>' +
      '<span class="badge">세운 <b>' + seunKo + '</b></span>' +
      (dw ? '<span class="badge">대운 <b>' + dwKo + '</b></span>' : '') +
      '<span class="badge is-indigo">조화 <b>' + f.score + '</b></span>' +
      '</div>' + spark + '</div>';

    h += '<div class="grid2">';
    h += '<div class="card score-card">' + ringSVG(f.score) +
      '<div><p class="score-tone">' + tone.t + '</p>' +
      '<p class="score-desc">' + esc(f.info.tone) + '. ' + tone.d + '</p>' +
      '<div class="kw-row">' + f.keywords.map(function (k) { return '<span class="kw">' + esc(k) + '</span>'; }).join('') + '</div>' +
      '<p class="score-foot">일진과 나의 용신으로 계산한 오늘의 조화입니다.</p>' +
      '</div></div>';

    h += '<div id="cookieCard">' + cookieCardHTML(p, c, t) + '</div>';
    h += '</div>';

    h += '<div class="grid2">';
    h += '<div class="card lucky-card">' +
      '<div class="lucky-head"><h2>오늘의 럭키 아이템</h2><span>살리는 기운 · ' + yong + '</span></div>' +
      '<div class="lucky-grid">' +
      '<div class="lucky-cell"><span>아이템</span><b>' + esc(lucky.item) + '</b></div>' +
      '<div class="lucky-cell"><span>색</span><b>' + esc(lucky.color) + '</b></div>' +
      '<div class="lucky-cell"><span>숫자</span><b>' + esc(lucky.number) + '</b></div>' +
      '<div class="lucky-cell"><span>음식</span><b>' + esc(lucky.food) + '</b></div>' +
      '</div>' +
      '<div class="lucky-item-cta" data-affiliate-slot="lucky-item">' +
      '<a href="https://search.naver.com/search.naver?query=' + encodeURIComponent(lucky.item) + ' 추천" target="_blank" rel="noopener">‘' + esc(lucky.item) + '’ 둘러보기</a>' +
      '</div>' +
      '<p class="lucky-note">오늘은 ' + yong + '의 기운이 나를 돕습니다. 이 아이템을 곁에 두면 하루가 조금 더 부드러워져요.</p>' +
      '</div>';

    h += '<div class="card"><div class="sec-head"><h2>오늘의 네 가지 운</h2><span class="hint">일간 ' + E.STEMS[c.pillars.day.stem] + ' 기준</span></div>' +
      '<div class="gauge-list">' +
      gauge('재물운', '財', f.sub.money, f.info.money) +
      gauge('대인운', '人', f.sub.people, f.info.people) +
      gauge('건강운', '身', f.sub.health, f.info.health) +
      gauge('일운', '業', f.sub.work, f.info.work) +
      '</div></div>';
    h += '</div>';

    h += '<div class="card"><div class="sec-head"><h2>오늘의 개운 팁</h2><span class="hint">나를 살리는 ' + yong + ' 기운</span></div>' +
      '<div class="tip-grid">' +
      '<div class="tip-cell"><span>방위</span><b>' + esc(f.tips.dir) + '</b></div>' +
      '<div class="tip-cell"><span>색</span><b>' + esc(f.tips.color) + '</b></div>' +
      '<div class="tip-cell"><span>숫자</span><b>' + f.tips.number + '</b></div>' +
      '</div>' +
      '<div class="tip-action"><span>✦</span><div><b>오늘의 행동</b><br>' + esc(f.tips.action) + '</div></div>' +
      '</div>';

    if (!G.isUnlocked()) {
      h += '<div class="plan-strip">' +
        '<span class="ps-dot" aria-hidden="true"></span>' +
        '<span>무료 이용 중 · 심층 리포트 21개는 지인 초대코드로 열립니다</span>' +
        '<button class="link-btn" type="button" data-action="open-gate">코드 입력</button>' +
        '</div>';
    }

    h += '<div class="card flat"><blockquote class="rep-quote today-quote">' + esc(il.line) + '</blockquote></div>';

    h += '<div class="card share-cta">' +
      '<div class="sc-head"><span class="sc-mark" aria-hidden="true">淡</span>' +
      '<div><b>내 사주 카드로 간직하기</b>' +
      '<span>모던 에디토리얼 카드 · QR 코드 · 1080×1350</span></div></div>' +
      '<button class="btn-ghost is-emerald" type="button" data-action="open-share">' +
      '<svg aria-hidden="true"><use href="#i-share"/></svg>내 사주 카드 저장하기</button>' +
      '<p class="share-fine">이미지에는 생년월일이 담기지 않습니다. 카드의 QR을 찍으면 이 사이트로 들어옵니다.</p>' +
      '</div>';

    $('#view-today').innerHTML = h;
  }

  function rerenderCookie() {
    var p = activeProfile();
    var c = chartFor(p);
    var box = $('#cookieCard');
    if (box) box.innerHTML = cookieCardHTML(p, c, today());
  }

  function crackCookie() {
    var t = today();
    if (state.cookieOpen >= 3) { showToast('오늘은 세 번 모두 열었어요. 내일 다시 만나요'); return; }
    state.cookieOpen += 1;
    saveCookieCount(state.cookieOpen, t);
    rerenderCookie();
    if (state.cookieOpen === 3) showToast('오늘의 포춘을 모두 열었습니다');
  }

  function copyCaption() {
    var p = activeProfile();
    var t = today();
    var f = E.dayFortune(chartFor(p), t);
    var dayKo = E.STEM_KO[f.dayPillar.stem] + E.BRANCH_KO[f.dayPillar.branch];
    var line = '오늘의 담묵사주 · ' + dayKo + '일 — ' + f.keywords.slice(0, 2).join(' · ') + ' (' + f.score + '점)';
    if (state.cookieOpen > 0) line += ' "' + cookieLine(p, t, state.cookieOpen - 1) + '"';
    var text = line + '\n' + SITE_URL;
    copyText(text).then(function (ok) {
      showToast(ok ? '한 줄을 복사했습니다 — 스레드·카톡에 붙여 보세요' : '복사가 막혔습니다. 길게 눌러 직접 복사해 주세요');
    });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand && document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }

  /* ---------------- 내 사주 ---------------- */
  function pillarCell(c, key, label) {
    var pil = c.pillars[key];
    if (!pil) {
      return '<div class="pilar"><div class="pilar-cap">' + label + '</div>' +
        '<div class="pilar-none">시주 없음<br><span style="font-size:9px">시간 모름</span></div>' +
        '<div class="pilar-jj"><span>—</span></div></div>';
    }
    var stem = E.STEMS[pil.stem], branch = E.BRANCHES[pil.branch];
    var sElem = E.ELEMS[E.STEM_ELEM[pil.stem]];
    var bElem = E.ELEMS[E.BRANCH_ELEM[pil.branch]];
    var ss = c.sipseong[key];
    var unsung = c.unsung[key];
    var jj = (ss && ss.jj) ? ss.jj : [];
    var ssStem = ss ? (ss.stem === '일간' ? '일간' : ssShort(ss.stem)) : '';
    var ssBranch = ss ? ssShort(ss.branch) : '';
    return '<div class="pilar' + (key === 'day' ? ' is-day' : '') + '">' +
      (key === 'day' ? '<span class="pilar-tag">일간 · 나</span>' : '') +
      '<div class="pilar-cap">' + label + '</div>' +
      '<div class="pilar-ss">' + (ss ? esc(ssStem) : '') + '</div>' +
      '<span class="han-stem ' + EC[sElem] + '">' + stem + '</span>' +
      '<span class="han-elem">' + sElem + '</span>' +
      '<span class="han-branch ' + EC[bElem] + '">' + branch + '</span>' +
      '<span class="han-elem">' + bElem + ' · ' + (ss ? esc(ssBranch) : '') + '</span>' +
      (unsung ? '<span class="pilar-ung">' + unsung + '</span>' : '') +
      '<div class="pilar-jj">' + jj.map(function (x) { return '<i>' + x.ch + '</i>'; }).join('') + '</div>' +
      '</div>';
  }

  function radarSVG(pct) {
    var cx = 59, cy = 56, R = 38;
    var max = 1;
    ELEMS.forEach(function (e) { if (pct[e] > max) max = pct[e]; });
    var ref = Math.max(35, max);
    function pt(i, r) {
      var a = (-90 + i * 72) * Math.PI / 180;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    }
    var grid = '';
    [0.25, 0.5, 0.75, 1].forEach(function (k) {
      var p = [];
      for (var i = 0; i < 5; i++) { var q = pt(i, R * k); p.push(q[0].toFixed(1) + ',' + q[1].toFixed(1)); }
      grid += '<polygon class="radar-ring" points="' + p.join(' ') + '"/>';
    });
    var axes = '';
    for (var i = 0; i < 5; i++) {
      var q = pt(i, R);
      axes += '<line class="radar-axis" x1="' + cx + '" y1="' + cy + '" x2="' + q[0].toFixed(1) + '" y2="' + q[1].toFixed(1) + '"/>';
    }
    var pts = ELEMS.map(function (e, i) {
      var r = Math.max(3, R * Math.min(1, (pct[e] || 0) / ref));
      var q = pt(i, r);
      return q[0].toFixed(1) + ',' + q[1].toFixed(1);
    }).join(' ');
    var labels = ELEMS.map(function (e, i) {
      var q = pt(i, R + 11);
      return '<text x="' + q[0].toFixed(1) + '" y="' + (q[1] + 3.4).toFixed(1) + '" text-anchor="middle" class="radar-lbl">' + e + '</text>';
    }).join('');
    return '<svg viewBox="0 0 118 112" role="img" aria-label="오행 분포 레이더">' +
      grid + axes + '<polygon class="radar-shape" points="' + pts + '"/>' + labels + '</svg>';
  }

  function renderGlance() {
    var p = activeProfile();
    var c = chartFor(p);
    var dayStem = E.STEMS[c.pillars.day.stem];
    var il = R.ILGAN[dayStem];
    var pct = c.elements.pct;
    var sorted = ELEMS.slice().sort(function (a, b) { return pct[b] - pct[a]; });
    var strongest = sorted[0], weakest = sorted[sorted.length - 1];
    var g = c.gyeokguk;

    var h = '';
    h += '<div class="card">' +
      '<div class="card-eyebrow">내 사주 · 원국</div>' +
      '<div class="sec-head"><h2>사주 원국</h2><span class="hint">태어난 순간의 여덟 글자</span></div>' +
      '<div class="birth-line">' +
      '<b>' + esc(p.name || '나') + '</b><span class="sep"></span>' +
      '<span>' + birthFull(p) + '</span><span class="sep"></span>' +
      '<span>음력 ' + c.lunar.y + '.' + c.lunar.m + '.' + c.lunar.d + (c.lunar.isLeap ? ' (윤달)' : '') + '</span>' +
      '</div>' +
      '<div class="pillars">' +
      pillarCell(c, 'hour', '시주') +
      pillarCell(c, 'day', '일주') +
      pillarCell(c, 'month', '월주') +
      pillarCell(c, 'year', '년주') +
      '</div>' +
      '<p class="pillar-note">' + (c.timeKnown
        ? '태어난 시각을 반영해 시주까지 세웠어요. 시주는 말년과 자녀, 가장 안쪽의 마음을 담는 자리입니다.'
        : '시간을 몰라 시주는 비워 두었어요. 사주 해석의 큰 줄기는 연·월·일주로 충분하고, 시각을 알게 되면 말년과 자녀운이 더 선명해집니다.') +
      '</p>' +
      '<p class="pillar-note">글자 위아래의 <b>내 힘 · 표현 · 직장</b> 같은 이름은 나와 여덟 글자의 관계를 열 가지로 나눈 <b>십성</b>이에요. 글자 아래 둥근 표시는 기운의 <b>12단계(12운성)</b>입니다. 자세한 뜻은 리포트의 해당 항목에 쉽게 풀어 두었어요.</p></div>';

    h += '<div class="card">' +
      '<div class="sec-head"><h2>오행의 분포</h2><span class="hint">' + strengthEasy(c.strength.label) + '(' + c.strength.label + ') · ' + c.strength.score + '점</span></div>' +
      '<div class="elem-block">' +
      '<div class="radar-box">' + radarSVG(pct) + '</div>' +
      '<div class="eb">' + ELEMS.map(function (e) {
        return '<div class="eb-row2"><span class="eb-name2">' + e + '</span>' +
          '<span class="eb-track2"><i class="eb-fill2 elem-' + e + '" style="width:' + Math.max(2, Math.min(100, pct[e])) + '%"></i></span>' +
          '<span class="eb-val2">' + pct[e] + '%</span></div>';
      }).join('') + '</div></div>' +
      '<p class="pillar-note">' + josa(strongest, '이', '가') + ' ' + pct[strongest] + '%로 가장 두텁고, ' + josa(weakest, '이', '가') + ' ' + pct[weakest] + '%로 가장 얇습니다. ' +
      (c.strength.label === '신강' ? '내 힘이 강해 스스로를 밀고 나가는 힘이 큽니다.' : c.strength.label === '신약' ? '내 힘이 여려 주변의 도움과 환경을 고르는 눈이 중요합니다.' : '내 힘이 고르게 균형을 이루고 있습니다.') +
      '</p>' +
      '<div class="strength-note">' +
      tagHTML('그릇(격국)', g.easy || g.name) + tagHTML('살리는 기운', c.yongsin.elem) + tagHTML('도움 기운', c.yongsin.hee) + tagHTML('사주의 온도', JOHU_EASY[c.johu.temp] || c.johu.temp) +
      '</div></div>';

    h += '<div class="card ilgan-card">' +
      '<span class="ilgan-mark">' + dayStem + '</span>' +
      '<div class="card-eyebrow">일간</div>' +
      '<div class="sec-head"><h2>일간의 상징</h2><span class="hint">' + dayStem + ' · ' + E.ELEMS[E.STEM_ELEM[c.pillars.day.stem]] + '</span></div>' +
      '<p class="ilgan-symbol">' + esc(il.symbol) + '</p>' +
      '<p class="ilgan-p">' + esc(il.nature) + '</p>' +
      '<div class="ilgan-two">' +
      '<div class="plus"><b>타고난 힘</b>' + esc(il.strength) + '</div>' +
      '<div class="minus"><b>경계할 것</b>' + esc(il.shadow) + '</div>' +
      '</div></div>';

    h += '<div class="card"><div class="sec-head"><h2>핵심 세 가지</h2><span class="hint">그릇 · 살리는 기운 · 온도</span></div>' +
      '<div class="key3">' +
      '<div class="key-card"><span class="kc-label">그릇<em>격국</em></span><div><div class="kc-value">' + (g.easy || g.name) + ' <span class="dim" style="font-weight:400;font-size:10.5px">' + g.name + ' · ' + g.level + '</span></div><p>' + esc(g.desc.split('.')[0]) + '.</p></div></div>' +
      '<div class="key-card"><span class="kc-label">살리는 기운<em>용신</em></span><div><div class="kc-value">' + c.yongsin.elem + ' <span class="dim" style="font-weight:400;font-size:10.5px">도움 ' + c.yongsin.hee + ' · 조심 ' + c.yongsin.gi + '</span></div><p>' + esc(c.yongsin.reason) + '. ' + YONG_ACTION[c.yongsin.elem] + '이에요.</p></div></div>' +
      '<div class="key-card"><span class="kc-label">온도<em>조후</em></span><div><div class="kc-value">' + (JOHU_EASY[c.johu.temp] || c.johu.temp) + ' <span class="dim" style="font-weight:400;font-size:10.5px">필요한 기운 ' + (c.johu.need || '없음') + '</span></div><p>' + esc(c.johu.desc) + '</p></div></div>' +
      '</div></div>';

    if (!G.isUnlocked()) {
      h += '<div class="card lock-teaser">' +
        '<div class="lt-top">' + lockBadgeHTML('심층 잠금') + '<span class="lt-count">' + (R.SECTIONS.length - G.FREE_SECTIONS.length) + '개 리포트</span></div>' +
        '<h3>같은 원국, 더 깊은 해설</h3>' +
        '<p>초년·중년·말년운, 평생운 그래프, 10년 대운, 2027년 월별 운세, 격국·조후·용신, 신살과 삼재까지 — 지인 초대코드로 모두 열립니다.</p>' +
        gateButtonHTML('초대코드로 전체 열기') +
        '</div>';
    }

    $('#view-glance').innerHTML = h;
  }

  /* ---------------- 전체 리포트 ---------------- */
  function sectionPreview(html) {
    var m = String(html).match(/<div class="easy-summary">[\s\S]*?<p>([\s\S]*?)<\/p>/);
    var txt = stripTags(m ? m[1] : html);
    if (txt.length > 66) txt = txt.slice(0, 65) + '…';
    return txt;
  }

  function tocItemHTML(sec, locked) {
    var open = state.openSec === sec.id;
    var preview = sectionPreview(sec.html);
    var badge = '';
    if (!G.isUnlocked()) {
      badge = locked
        ? '<span class="toc-badge is-lock"><svg aria-hidden="true"><use href="#i-lock"/></svg>잠금</span>'
        : '<span class="toc-badge is-free">무료</span>';
    }
    var no = (sec.no < 10 ? '0' : '') + sec.no;
    return '<button class="toc-item' + (open ? ' is-open' : '') + '" type="button" role="button" ' +
      'aria-expanded="' + (open ? 'true' : 'false') + '" ' +
      'data-action="' + (locked ? 'open-gate' : 'toggle-sec') + '" data-sec="' + sec.id + '">' +
      '<span class="toc-no">' + no + '</span>' +
      '<span class="toc-main"><b>' + esc(sec.title) + '</b><span class="toc-prev">' + esc(preview) + '</span></span>' +
      badge +
      '<svg class="toc-chev" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-chev"/></svg>' +
      '</button>' +
      (open && !locked ? '<div class="toc-body" id="body-' + sec.id + '">' + sec.html + '</div>' : '');
  }

  function renderFortune() {
    var p = activeProfile();
    var c = chartFor(p);
    var rep = reportFor();
    var t = today();
    var n = R.SECTIONS.length;

    var up = '';
    [0, 1, 2].forEach(function (k) {
      var y = t.y + k;
      var se = E.seunOf(c, y);
      up += '<div class="up-cell"><span>' + y + '년</span><b>' + koPillar(se) + '</b>' +
        '<i>' + ssShort(se.sipseong) + ' · ' + se.score + '점</i>' +
        (se.isSamjae ? '<em>삼재</em>' : '') + '</div>';
    });

    var toc = rep.sections.map(function (s) {
      return tocItemHTML(s, !G.canReadSection(s.id));
    }).join('');

    var h = '<div class="report-layout">';
    h += '<div class="report-main">';
    h += '<div class="card">' +
      '<div class="card-eyebrow">평생 리포트</div>' +
      '<div class="report-head"><div><h1>평생 종합운세</h1>' +
      '<p>태어난 순간 정해진 그릇, 평생의 지도를 번호 순서대로 펼쳐 보세요</p></div></div>' +
      '<div class="report-meta">' +
      '<span class="badge"><b>' + esc(p.name || '나') + '</b> 님</span>' +
      '<span class="badge">' + pillarsText(c) + '</span>' +
      '<span class="badge">약 ' + num(rep.charCount) + '자</span>' +
      '<span class="badge">' + n + '개 항목</span>' +
      (G.isUnlocked() ? '<span class="badge is-emerald">전체 열람</span>' : '<span class="badge">무료 3개</span>') +
      '</div>' +
      '<button class="btn-primary is-emerald report-cta" type="button" data-action="open-report">' +
      '<svg aria-hidden="true"><use href="#i-scroll"/></svg>' +
      (G.isUnlocked() ? '전체 리포트 보기' : '전체 리포트 보기 · 무료 3개 열람') +
      '</button>' +
      '</div>';

    h += '<div class="card">' +
      '<div class="sec-head"><h2>목차 01 – 24</h2><span class="hint">번호를 누르면 바로 펼쳐집니다</span></div>' +
      '<div class="toc" id="reportToc">' + toc + '</div>' +
      '</div>';
    h += '</div>';

    h += '<div class="report-side">';
    h += '<div class="card"><div class="sec-head"><h2>다가오는 3년</h2><span class="hint">세운</span></div>' +
      '<div class="upcoming">' + up + '</div>' +
      '<p class="pillar-note">올해 ' + t.y + '년은 ' + koPillar(E.seunOf(c, t.y)) + '년, ' + ssShort(E.seunOf(c, t.y).sipseong) + '의 기운이 흐릅니다.</p></div>';
    h += '<div class="card"><div class="sec-head"><h2>리포트 읽는 법</h2></div>' +
      '<div class="note-list">' +
      '<div class="note"><div>모든 항목은 맨 위의 <b>‘쉽게 말하면’</b> 상자만 읽어도 뜻이 잡힙니다. 바쁘면 그 한두 문장만 보세요.</div></div>' +
      '<div class="note"><div>번호를 누르면 <b>그 자리에서 본문이 펼쳐집니다.</b> 다시 누르면 접힙니다.</div></div>' +
      '<div class="note"><div>평생운 그래프는 10년 흐름과 해마다의 기운을 겹쳐 그린 <b>나이별 운의 곡선</b>입니다.</div></div>' +
      '<div class="note"><div>모든 해석은 생년월일과 사주 원국을 <b>기기 안에서 직접 계산</b>한 결과입니다.</div></div>' +
      (G.isUnlocked() ? '' : '<div class="note"><div>지금은 <b>무료 3개 항목</b>을 읽을 수 있어요. 잠금 항목은 초대코드 하나로 모두 열립니다.</div></div>') +
      '</div></div>';
    h += '</div></div>';

    $('#view-fortune').innerHTML = h;
  }

  function toggleSec(id) {
    if (!G.canReadSection(id)) { openGate(); return; }
    var item = document.querySelector('.toc-item[data-sec="' + id + '"]');
    var body = document.getElementById('body-' + id);
    if (state.openSec === id) {
      state.openSec = null;
      if (body && body.parentNode) body.parentNode.removeChild(body);
      if (item) { item.setAttribute('aria-expanded', 'false'); item.classList.remove('is-open'); }
      return;
    }
    var prev = state.openSec;
    if (prev) {
      var pb = document.getElementById('body-' + prev);
      if (pb && pb.parentNode) pb.parentNode.removeChild(pb);
      var pi = document.querySelector('.toc-item[data-sec="' + prev + '"]');
      if (pi) { pi.setAttribute('aria-expanded', 'false'); pi.classList.remove('is-open'); }
    }
    state.openSec = id;
    if (item) {
      item.setAttribute('aria-expanded', 'true');
      item.classList.add('is-open');
      var rep = reportFor();
      var sec = rep.sections.filter(function (s) { return s.id === id; })[0];
      if (sec && !body) {
        var div = document.createElement('div');
        div.className = 'toc-body';
        div.id = 'body-' + id;
        div.innerHTML = sec.html;
        if (item.parentNode) item.parentNode.insertBefore(div, item.nextSibling);
      }
    }
  }

  /* ---------------- 궁합 ---------------- */
  function compatPartner() {
    var cm = state.compat;
    if (cm.mode === 'profile' && cm.id) {
      var p = state.profiles.filter(function (x) { return x.id === cm.id; })[0];
      if (p && p.id !== state.activeId) return p;
    }
    if (cm.mode === 'manual' && cm.partner) return cm.partner;
    var other = state.profiles.filter(function (x) { return x.id !== state.activeId; })[0];
    return other || null;
  }

  function compatAdvice(score) {
    if (score >= 78) return '서로의 빈자리를 채워 주는 인연입니다. 함께 결정하면 각자가 혼자일 때보다 좋은 선택을 합니다.';
    if (score >= 68) return '편안하게 오래 갈 수 있는 인연입니다. 큰 충돌 없이 서로의 속도를 맞춰 갈 수 있습니다.';
    if (score >= 56) return '노력이 곧 애정이 되는 인연입니다. 맞지 않는 부분을 고치려 하기보다 다르다는 것을 인정하면 오래갑니다.';
    if (score >= 46) return '부딪힘이 잦지만 그만큼 서로를 배우는 인연입니다. 말투와 생활 리듬을 미리 약속해 두면 훨씬 편안해집니다.';
    return '서로 다른 결이 강한 인연입니다. 애정만으로 밀어붙이기보다 거리와 규칙을 정하는 것이 오래 가는 길입니다.';
  }

  /* 무료 상태의 궁합은 소개와 잠금 안내만 보여 준다.
     점수·등급·‘쉽게 말하면’ 요약·상세 해설은 초대코드 인증 전에는 절대 노출하지 않는다. */
  function compatLockHTML() {
    return '<div class="card lock-teaser compat-lock">' +
      '<div class="lt-top">' + lockBadgeHTML('지인 전용') + '<span class="lt-count">궁합 전체 잠금</span></div>' +
      '<h3>궁합은 지인 초대코드 인증 후 이용할 수 있어요</h3>' +
      '<p>두 사람의 중심 기운(일간)과 배우자 자리(일지), 오행이 어떻게 맞물리는지 — 점수와 등급, 풀어 쓴 해설까지 초대코드 하나로 모두 열립니다.</p>' +
      gateButtonHTML('초대코드 입력') +
      '<span class="lock-note">추후 유료 리포트 오픈 예정</span>' +
      '</div>';
  }

  function compatResultHTML(a, b, res, partnerName) {
    if (!G.isUnlocked()) return compatLockHTML();
    var aDay = E.STEMS[a.pillars.day.stem] + E.BRANCHES[a.pillars.day.branch];
    var bDay = E.STEMS[b.pillars.day.stem] + E.BRANCHES[b.pillars.day.branch];
    var myName = (state.profiles.filter(function (p) { return p.id === state.activeId; })[0] || {}).name || '나';
    var bName = partnerName || b.name || '상대';
    var h = '<div class="compat-result">' +
      '<div class="ring" style="margin:0 auto">' +
      '<svg viewBox="0 0 104 104" aria-hidden="true">' +
      '<circle class="track" cx="52" cy="52" r="44"/>' +
      '<circle class="bar" cx="52" cy="52" r="44" stroke-dasharray="276.5" stroke-dashoffset="' + (276.5 * (1 - res.score / 100)).toFixed(1) + '"/>' +
      '</svg><div class="ring-num"><b>' + res.score + '</b><span>궁합 점수</span></div></div>' +
      '<div class="compat-grade">' + esc(res.grade) + '</div>' +
      '<div class="compat-pair">' + esc(myName) + ' ' + aDay + ' · ' + esc(bName) + ' ' + bDay + '</div>' +
      '<div class="easy-summary" style="text-align:left;margin-top:13px"><span class="es-label">쉽게 말하면</span><p><b>' + esc(myName) + '</b> 님과 <b>' + esc(bName) + '</b> 님은 <b>' + esc(res.grade) + '</b>이에요. ' + compatAdvice(res.score) + '</p></div>' +
      '</div>' +
      '<div class="compat-detail">' + res.detail.map(function (d) {
        return '<div class="cd"><b>' + esc(d.title) + '</b><p>' + esc(d.text) + '</p></div>';
      }).join('') +
      '<div class="cd"><b>한마디</b><p>' + compatAdvice(res.score) + '</p></div>' +
      '</div>';
    return h;
  }

  function manualFormHTML(partner) {
    var p = partner || { name: '', y: 1990, m: 1, d: 1, isLunar: false, isLeap: false, hourIdx: null, gender: 'F' };
    var y0 = 1900, y1 = 2050, yrs = '';
    for (var y = y1; y >= y0; y--) yrs += '<option value="' + y + '"' + (y === p.y ? ' selected' : '') + '>' + y + '</option>';
    var mons = '';
    for (var m = 1; m <= 12; m++) mons += '<option value="' + m + '"' + (m === p.m ? ' selected' : '') + '>' + m + '</option>';
    var days = '';
    for (var d = 1; d <= 31; d++) days += '<option value="' + d + '"' + (d === p.d ? ' selected' : '') + '>' + d + '</option>';
    var hours = '<option value=""' + (p.hourIdx == null ? ' selected' : '') + '>시간 모름</option>';
    HOURS.forEach(function (lbl, i) {
      hours += '<option value="' + i + '"' + (p.hourIdx === i ? ' selected' : '') + '>' + lbl + '</option>';
    });

    return '<div class="form" id="manualForm">' +
      '<div class="field"><label class="fl" for="mfName">상대의 이름 (선택)</label>' +
      '<input class="inp" id="mfName" type="text" maxlength="20" placeholder="예: 아내" value="' + esc(p.name) + '"></div>' +
      '<div class="field"><label class="fl">성별</label>' +
      '<div class="seg">' +
      '<label><input type="radio" name="mfGender" value="F"' + (p.gender === 'F' ? ' checked' : '') + '><span>여성</span></label>' +
      '<label><input type="radio" name="mfGender" value="M"' + (p.gender !== 'F' ? ' checked' : '') + '><span>남성</span></label>' +
      '</div></div>' +
      '<div class="field"><label class="fl">달력</label>' +
      '<div class="seg">' +
      '<label><input type="radio" name="mfCal" value="S"' + (!p.isLunar ? ' checked' : '') + '><span>양력</span></label>' +
      '<label><input type="radio" name="mfCal" value="L"' + (p.isLunar ? ' checked' : '') + '><span>음력</span></label>' +
      '</div></div>' +
      '<div class="field"><label class="fl">생년월일</label>' +
      '<div class="date-row">' +
      '<select class="inp" id="mfYear" aria-label="년">' + yrs + '</select>' +
      '<select class="inp" id="mfMonth" aria-label="월">' + mons + '</select>' +
      '<select class="inp" id="mfDay" aria-label="일">' + days + '</select>' +
      '</div>' +
      '<label class="check-line" id="mfLeapWrap" style="margin-top:8px"><input type="checkbox" id="mfLeap"' + (p.isLeap ? ' checked' : '') + '> 윤달입니다</label>' +
      '</div>' +
      '<div class="field"><label class="fl" for="mfHour">태어난 시간</label>' +
      '<select class="inp" id="mfHour">' + hours + '</select></div>' +
      '<button class="btn solid" type="button" data-action="calc-manual">궁합 보기</button>' +
      '</div>';
  }

  function renderCompat() {
    var me = activeProfile();

    // 1) 궁합 소개 (짧게) — 잠금 상태에서도 무엇을 얻는 기능인지까지만 알린다.
    var intro = '<div class="card"><div class="card-eyebrow">인연 궁합</div>' +
      '<div class="sec-head"><h2>두 사람의 결</h2><span class="hint">중심 기운 · 배우자 자리 · 오행</span></div>' +
      '<p class="pillar-note" style="margin-top:0">궁합은 두 사람의 중심 기운(일간)과 배우자 자리(일지), 오행이 서로 어떻게 맞는지로 봅니다. ' +
      '가족·지인을 프로필에 저장해 두면 저장된 사람끼리, 또는 상대의 생년월일만 넣어 바로 견줄 수 있어요.</p>' +
      (G.isUnlocked() ? '' : '<p class="pillar-note">궁합 점수·등급·요약·상세 해설은 지인 초대코드 인증 후 열립니다.</p>') +
      '</div>';

    // 2) 무료 상태: 소개 카드 + 잠금 안내 카드만. 상대 선택·입력 폼도 결과도 내보내지 않는다.
    if (!G.isUnlocked()) {
      $('#view-compat').innerHTML = intro + compatLockHTML();
      return;
    }

    var others = state.profiles.filter(function (p) { return p.id !== me.id; });
    var partner = compatPartner();

    var picker = '';
    others.forEach(function (p) {
      var on = !!(partner && partner.id === p.id);
      picker += '<button class="pick' + (on ? ' is-on' : '') + '" type="button" data-action="pick-partner" data-id="' + esc(p.id) + '">' +
        '<span class="pa">' + esc((p.name || '?').slice(0, 1)) + '</span>' + esc(p.name || '이름 없음') + '</button>';
    });
    picker += '<button class="pick' + (state.compat.mode === 'manual' ? ' is-on' : '') + '" type="button" data-action="pick-partner" data-mode="manual">' +
      '<span class="pa">+</span>직접 입력</button>';

    var h = intro;
    h += '<div class="card"><div class="sec-head"><h2>견줄 사람</h2><span class="hint">' + esc(me.name || '나') + ' 님 기준</span></div>' +
      '<div class="picker">' + picker + '</div>' +
      '</div>';

    if (state.compat.mode === 'manual') {
      h += '<div class="card"><div class="sec-head"><h2>상대 정보</h2><span class="hint">저장하지 않고 바로 계산</span></div>' +
        manualFormHTML(state.compat.partner) + '</div>';
    }

    var chartMe;
    try { chartMe = chartFor(me); } catch (e) { chartMe = null; }

    var chartB = null;
    if (partner && chartMe) {
      try { chartB = E.buildChart(inputOf(partner)); } catch (e) { chartB = null; }
      if (!chartB && state.compat.mode === 'profile') {
        h += '<div class="card"><p class="gauge-text">' + esc(partner.name) + ' 님의 생년월일을 읽지 못했습니다. 프로필 메뉴에서 정보를 확인해 주세요.</p></div>';
      }
    }

    if (chartMe && chartB) {
      var res = E.compatibility(chartMe, chartB);
      h += '<div class="card"><div class="sec-head"><h2>두 사람의 궁합</h2><span class="hint">중심 기운 · 배우자 자리 · 오행</span></div>' +
        compatResultHTML(chartMe, chartB, res, partner.name) + '</div>';
    } else if (!partner) {
      h += '<div class="card"><div class="empty" style="text-align:center;padding:10px 4px 14px">' +
        '<p class="ilgan-symbol" style="font-size:16px">아직 견줄 사람이 없습니다</p>' +
        '<p class="gauge-text">가족이나 지인을 프로필 메뉴에 추가하면 저장된 사람끼리 궁합을 볼 수 있어요.<br>또는 위에서 <b>직접 입력</b>을 골라 생년월일만 넣어 보세요.</p>' +
        '<button class="btn-ghost" type="button" data-action="pick-partner" data-mode="manual">직접 입력으로 보기</button>' +
        '</div></div>';
    }

    $('#view-compat').innerHTML = h;

    var mf = $('#manualForm');
    if (mf) bindManualForm();
  }

  function bindManualForm() {
    var leapWrap = $('#mfLeapWrap');
    function syncLeap() {
      var isL = $('input[name="mfCal"]:checked').value === 'L';
      if (leapWrap) leapWrap.hidden = !isL;
    }
    function syncDays() {
      var y = parseInt($('#mfYear').value, 10);
      var m = parseInt($('#mfMonth').value, 10);
      var isL = $('input[name="mfCal"]:checked').value === 'L';
      var max = isL ? 30 : new Date(y, m, 0).getDate();
      var cur = parseInt($('#mfDay').value, 10) || 1;
      var opts = '';
      for (var d = 1; d <= max; d++) opts += '<option value="' + d + '"' + (d === Math.min(cur, max) ? ' selected' : '') + '>' + d + '</option>';
      $('#mfDay').innerHTML = opts;
    }
    document.querySelectorAll('input[name="mfCal"]').forEach(function (r) {
      r.addEventListener('change', function () { syncLeap(); syncDays(); });
    });
    $('#mfYear').addEventListener('change', syncDays);
    $('#mfMonth').addEventListener('change', syncDays);
    syncLeap(); syncDays();
  }

  function readManualForm() {
    var nameEl = $('#mfName');
    return {
      id: 'guest',
      name: (nameEl && nameEl.value.trim()) || '상대',
      y: parseInt($('#mfYear').value, 10),
      m: parseInt($('#mfMonth').value, 10),
      d: parseInt($('#mfDay').value, 10),
      isLunar: $('input[name="mfCal"]:checked').value === 'L',
      isLeap: $('input[name="mfCal"]:checked').value === 'L' ? !!($('#mfLeap') && $('#mfLeap').checked) : false,
      hourIdx: $('#mfHour').value === '' ? null : parseInt($('#mfHour').value, 10),
      gender: $('input[name="mfGender"]:checked').value,
      relation: '지인'
    };
  }

  /* ---------------- 프로필 메뉴 (MY 대체) ---------------- */
  function peopleHTML() {
    return state.profiles.map(function (p) {
      var on = p.id === state.activeId;
      var cc = null;
      try { cc = chartFor(p); } catch (e) { cc = null; }
      var stem = cc ? E.STEMS[cc.pillars.day.stem] : '?';
      return '<div class="person' + (on ? ' is-on' : '') + '" data-action="switch-profile" data-id="' + esc(p.id) + '" role="button" tabindex="0">' +
        '<span class="person-avatar">' + stem + '</span>' +
        '<div><b>' + esc(p.name || '이름 없음') + (on ? ' <i style="font-style:normal;color:var(--emerald);font-weight:600">· 내 사주</i>' : '') + '</b>' +
        '<span>' + birthFull(p) + ' · ' + esc(p.relation || '가족') + '</span></div>' +
        '<span class="p-actions">' +
        '<button class="icon-btn" type="button" data-action="edit-profile" data-id="' + esc(p.id) + '" aria-label="수정"><svg><use href="#i-pen"/></svg></button>' +
        '<button class="icon-btn danger" type="button" data-action="delete-profile" data-id="' + esc(p.id) + '" aria-label="삭제"><svg><use href="#i-trash"/></svg></button>' +
        '</span></div>';
    }).join('');
  }

  function renderProfileSheet() {
    var me = activeProfile();
    if (!me) { closeSheet(); return; }
    var c = null;
    try { c = chartFor(me); } catch (e) { c = null; }
    var dayStem = c ? E.STEMS[c.pillars.day.stem] : '命';
    var nowDw = c ? currentDaewoon(c, today()) : null;

    var h = '';
    h += '<div class="card tight"><div class="me-card">' +
      '<span class="me-avatar">' + dayStem + '</span>' +
      '<div><p class="me-name">' + esc(me.name || '이름 없음') + '</p>' +
      '<p class="me-meta">' + birthFull(me) + '<span class="badge">' + esc(me.relation || '나') + '</span></p></div>' +
      '<button class="icon-btn" type="button" data-action="edit-profile" data-id="' + esc(me.id) + '" aria-label="내 정보 수정"><svg><use href="#i-pen"/></svg></button>' +
      '</div>' +
      (c ? '<div class="strength-note">' + tagHTML('나(일간)', E.STEMS[c.pillars.day.stem]) + tagHTML('그릇', (c.gyeokguk.easy || c.gyeokguk.name)) + tagHTML('살리는 기운', c.yongsin.elem) + tagHTML('지금 10년', nowDw ? koPillar(nowDw) : '-') + '</div>' : '') +
      '</div>';

    h += '<div class="card tight"><div class="sec-head"><h2>사람들</h2><span class="hint">' + state.profiles.length + '명</span></div>' +
      '<div class="people">' + peopleHTML() + '</div>' +
      '<button class="btn-ghost" type="button" data-action="add-profile"><svg aria-hidden="true"><use href="#i-plus"/></svg>가족 · 지인 추가</button>' +
      '</div>';

    h += '<div class="card tight gate-card">' +
      '<div class="sec-head"><h2>이용 권한</h2><span class="hint">' + (G.isUnlocked() ? '전체 열람' : '무료 이용 중') + '</span></div>' +
      '<div class="gate-card-row">' +
      (G.isUnlocked()
        ? '<span class="gc-icon ok"><svg aria-hidden="true"><use href="#i-check"/></svg></span><div><b>' + esc(G.state().label) + ' 인증됨</b><span>24개 리포트와 궁합 전체(점수·등급·해설)가 모두 열려 있습니다.</span></div>'
        : '<span class="gc-icon"><svg aria-hidden="true"><use href="#i-lock"/></svg></span><div><b>무료 리포트 3개 이용 중</b><span>심층 21개와 궁합 전체는 지인 초대코드로 열립니다.</span></div>') +
      '</div>' +
      '<div class="btn-row">' +
      (G.isUnlocked()
        ? '<button class="btn" type="button" data-action="lock-again">잠금 상태로 되돌리기</button>'
        : gateButtonHTML('초대코드 입력하기')) +
      '</div>' +
      '<button class="link-btn gc-reset" type="button" data-action="restart-onboard">내 사주 처음부터 다시 입력</button>' +
      '</div>';

    h += '<div class="card tight"><div class="sec-head"><h2>이 웹앱에 대하여</h2></div>' +
      '<div class="note-list">' +
      '<div class="note"><div><b>저장</b> — 이름과 생년월일은 이 브라우저(localStorage)에만 저장되고, 서버로 보내지 않아요.</div></div>' +
      '<div class="note"><div><b>계산</b> — 사주 원국과 운세는 1900~2050년 만세력 엔진이 기기 안에서 직접 계산해요.</div></div>' +
      '<div class="note"><div><b>시간</b> — 태어난 시각을 모르면 시주를 비우고 연·월·일주로 해석해요.</div></div>' +
      '<div class="note"><div><b>안내</b> — 사주는 참고의 지도예요. 중요한 결정은 스스로의 판단과 현실 조건을 함께 보세요.</div></div>' +
      '</div>' +
      '<div class="legal-links">' +
      '<button class="link-btn" type="button" data-action="open-legal" data-doc="privacy">개인정보처리방침</button>' +
      '<button class="link-btn" type="button" data-action="open-legal" data-doc="terms">이용약관</button>' +
      '<button class="link-btn" type="button" data-action="open-legal" data-doc="disclaimer">면책 고지</button>' +
      '</div>' +
      '<p class="pillar-note" style="text-align:center;margin-top:12px">담묵사주(淡墨) · 기기 안에서 계산하는 만세력</p></div>';

    $('#sheetTitle').textContent = '내 프로필';
    $('#sheetBody').innerHTML = h;
    $('#sheetFoot').innerHTML = '<button class="btn" type="button" data-action="close-sheet" style="width:100%">닫기</button>';
  }

  function openProfileMenu() {
    if (!activeProfile()) { showOnboarding(); return; }
    renderProfileSheet();
    $('#sheetWrap').hidden = false;
    document.body.classList.add('lock-scroll');
  }

  /* ---------------- 프로필 폼 시트 ---------------- */
  function openProfileSheet(profile) {
    var isNew = !profile;
    var p = profile ? Object.assign({}, profile) : {
      id: '', name: '', y: 1990, m: 1, d: 1, isLunar: false, isLeap: false,
      hourIdx: null, gender: 'M', relation: '가족'
    };
    var y0 = 1900, y1 = 2050, yrs = '';
    for (var y = y1; y >= y0; y--) yrs += '<option value="' + y + '"' + (y === p.y ? ' selected' : '') + '>' + y + '년</option>';
    var mons = '';
    for (var m = 1; m <= 12; m++) mons += '<option value="' + m + '"' + (m === p.m ? ' selected' : '') + '>' + m + '월</option>';
    var days = '';
    for (var d = 1; d <= 31; d++) days += '<option value="' + d + '"' + (d === p.d ? ' selected' : '') + '>' + d + '일</option>';
    var hours = '<option value=""' + (p.hourIdx == null ? ' selected' : '') + '>시간 모름</option>';
    HOURS.forEach(function (lbl, i) {
      hours += '<option value="' + i + '"' + (p.hourIdx === i ? ' selected' : '') + '>' + lbl + '</option>';
    });
    var rels = ['나', '배우자', '자녀', '가족', '지인'];
    var relOpts = rels.map(function (r) {
      return '<option value="' + r + '"' + (p.relation === r ? ' selected' : '') + '>' + r + '</option>';
    }).join('');

    var body = '<div class="form" id="profileForm">' +
      '<div class="field"><label class="fl" for="pfName">이름</label>' +
      '<input class="inp" id="pfName" type="text" maxlength="20" placeholder="예: 똥쓰" value="' + esc(p.name) + '"></div>' +
      '<div class="field"><label class="fl" for="pfRel">관계</label>' +
      '<select class="inp" id="pfRel">' + relOpts + '</select></div>' +
      '<div class="field"><label class="fl">성별</label><div class="seg">' +
      '<label><input type="radio" name="pfGender" value="M"' + (p.gender !== 'F' ? ' checked' : '') + '><span>남성</span></label>' +
      '<label><input type="radio" name="pfGender" value="F"' + (p.gender === 'F' ? ' checked' : '') + '><span>여성</span></label>' +
      '</div></div>' +
      '<div class="field"><label class="fl">달력</label><div class="seg">' +
      '<label><input type="radio" name="pfCal" value="S"' + (!p.isLunar ? ' checked' : '') + '><span>양력</span></label>' +
      '<label><input type="radio" name="pfCal" value="L"' + (p.isLunar ? ' checked' : '') + '><span>음력</span></label>' +
      '</div></div>' +
      '<div class="field"><label class="fl">생년월일</label>' +
      '<div class="date-row">' +
      '<select class="inp" id="pfYear" aria-label="년">' + yrs + '</select>' +
      '<select class="inp" id="pfMonth" aria-label="월">' + mons + '</select>' +
      '<select class="inp" id="pfDay" aria-label="일">' + days + '</select>' +
      '</div>' +
      '<label class="check-line" id="pfLeapWrap" style="margin-top:8px"><input type="checkbox" id="pfLeap"' + (p.isLeap ? ' checked' : '') + '> 윤달입니다</label>' +
      '</div>' +
      '<div class="field"><label class="fl" for="pfHour">태어난 시간</label>' +
      '<select class="inp" id="pfHour">' + hours + '</select>' +
      '<p class="pillar-note" style="margin-top:6px">시간을 모르면 비워 두세요. 시주 없이도 사주 해석의 큰 줄기는 나옵니다.</p></div>' +
      '</div>';

    var foot = '<div class="btn-row"><button class="btn" type="button" data-action="close-sheet">취소</button>' +
      '<button class="btn solid" type="button" data-action="save-profile" data-id="' + esc(p.id) + '">저장</button></div>';

    openSheet(isNew ? '사람 추가' : '프로필 수정', body, foot);

    function syncLeap() {
      var isL = $('input[name="pfCal"]:checked').value === 'L';
      $('#pfLeapWrap').hidden = !isL;
    }
    function syncDays() {
      var y = parseInt($('#pfYear').value, 10);
      var m = parseInt($('#pfMonth').value, 10);
      var isL = $('input[name="pfCal"]:checked').value === 'L';
      var max = isL ? 30 : new Date(y, m, 0).getDate();
      var cur = parseInt($('#pfDay').value, 10) || 1;
      var opts = '';
      for (var d = 1; d <= max; d++) opts += '<option value="' + d + '"' + (d === Math.min(cur, max) ? ' selected' : '') + '>' + d + '일</option>';
      $('#pfDay').innerHTML = opts;
    }
    document.querySelectorAll('input[name="pfCal"]').forEach(function (r) {
      r.addEventListener('change', function () { syncLeap(); syncDays(); });
    });
    $('#pfYear').addEventListener('change', syncDays);
    $('#pfMonth').addEventListener('change', syncDays);
    syncLeap(); syncDays();
  }

  function saveProfileFromSheet(id) {
    var name = ($('#pfName').value || '').trim() || '이름 없음';
    var obj = {
      name: name,
      relation: $('#pfRel').value,
      gender: $('input[name="pfGender"]:checked').value,
      isLunar: $('input[name="pfCal"]:checked').value === 'L',
      isLeap: $('input[name="pfCal"]:checked').value === 'L' ? !!$('#pfLeap').checked : false,
      y: parseInt($('#pfYear').value, 10),
      m: parseInt($('#pfMonth').value, 10),
      d: parseInt($('#pfDay').value, 10),
      hourIdx: $('#pfHour').value === '' ? null : parseInt($('#pfHour').value, 10)
    };
    try {
      E.buildChart({ year: obj.y, month: obj.m, day: obj.d, isLunar: obj.isLunar, isLeap: obj.isLeap, hourIdx: obj.hourIdx, gender: obj.gender });
    } catch (err) {
      showToast('생년월일을 확인해 주세요');
      return;
    }

    if (id) {
      state.profiles = state.profiles.map(function (p) {
        return p.id === id ? Object.assign({}, p, obj) : p;
      });
    } else {
      obj.id = 'p' + Date.now().toString(36);
      state.profiles.push(obj);
      state.activeId = obj.id;
      writeRaw(ACTIVE_KEY, obj.id);
    }
    saveProfiles();
    state.chart = null; state.chartKey = ''; state.report = null;
    state.openSec = null;
    state.cookieOpen = cookieCount(today());
    closeSheet();
    updateHeader();
    renderAll();
    showToast(id ? '프로필을 수정했습니다' : (obj.name + ' 님을 추가했습니다'));
  }

  function confirmDelete(id) {
    var p = state.profiles.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    if (state.profiles.length <= 1) {
      showToast('프로필은 최소 하나가 필요합니다');
      return;
    }
    openSheet('프로필 삭제', '<p class="rep-p" style="margin:0">' + esc(p.name || '이 프로필') + ' 님의 사주를 목록에서 지웁니다. 저장된 생년월일도 함께 사라지며 되돌릴 수 없습니다.</p>',
      '<div class="btn-row"><button class="btn" type="button" data-action="close-sheet">취소</button>' +
      '<button class="btn danger" type="button" data-action="confirm-delete" data-id="' + esc(id) + '">삭제</button></div>');
  }

  function deleteProfile(id) {
    var p = state.profiles.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    state.profiles = state.profiles.filter(function (x) { return x.id !== id; });
    if (state.activeId === id && state.profiles.length) {
      state.activeId = state.profiles[0].id;
      writeRaw(ACTIVE_KEY, state.activeId);
    }
    saveProfiles();
    state.chart = null; state.chartKey = ''; state.report = null;
    state.openSec = null;
    state.cookieOpen = cookieCount(today());
    closeSheet();
    updateHeader();
    renderAll();
    showToast((p.name || '프로필') + ' 님을 삭제했습니다');
  }

  /* ---------------- 시트/토스트 ---------------- */
  function openSheet(title, bodyHTML, footHTML) {
    $('#sheetTitle').textContent = title;
    $('#sheetBody').innerHTML = bodyHTML;
    $('#sheetFoot').innerHTML = footHTML || '';
    $('#sheetWrap').hidden = false;
    document.body.classList.add('lock-scroll');
  }
  function closeSheet() {
    $('#sheetWrap').hidden = true;
    unlockBodyIfClear();
  }
  var toastTimer = null;
  function showToast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2400);
  }

  /* ---------------- 리포트 ---------------- */
  function buildReportHTML() {
    var p = activeProfile();
    state.chart = chartFor(p);
    var rep = reportFor();
    var gl = [
      ['일간', '태어난 날의 위 글자. ‘나’를 뜻해요.'],
      ['사주(원국)', '태어난 연·월·일·시를 여덟 글자로 적은 것.'],
      ['오행', '목·화·토·금·수 다섯 기운.'],
      ['십성', '나와 다른 글자의 관계를 열 가지로 나눈 이름(내 힘·표현·직장운 등).'],
      ['격국', '타고난 성향과 그릇. 재능이 어디로 쓰일 때 커지는지를 말해요.'],
      ['용신', '나를 살리는 기운. 희신은 돕는 기운, 기신은 조심할 기운이에요.'],
      ['조후', '사주의 온도. 몸과 마음이 어느 계절에 놓여 있는지.'],
      ['대운 · 세운 · 월운', '10년 · 1년 · 1달마다 바뀌는 기운.'],
      ['12운성', '기운의 12단계. 새싹 → 전성기 → 정리로 이어지는 과정.'],
      ['합 · 충', '서로 끌어당김(합)과 부딪힘(충). 삶이 움직이는 방식이에요.'],
      ['신살', '사주에 붙는 별 이름. 재능·인연·담력을 뜻해요.'],
      ['삼재', '12년마다 3년씩 오는 조심 구간.'],
      ['공망', '비워 두는 자리. 붙잡을수록 멀어지는 부분.'],
      ['복음', '같은 글자가 겹친 사주. 같은 일이 되풀이되는 구조.'],
      ['투출', '달의 기운 속에 숨은 글자가 밖으로 드러난 것.'],
      ['들삼재 · 눌삼재 · 날삼재', '삼재 3년의 순서. 들어오는 때 · 견디는 때 · 빠져나가는 때.']
    ];
    var glossary = '<details class="glossary"><summary>이 리포트에 나오는 어려운 말 풀이</summary><div class="gl-list">' +
      gl.map(function (r) { return '<div class="gl-row"><b>' + r[0] + '</b><span>' + r[1] + '</span></div>'; }).join('') +
      '</div></details>';
    var overview = '<div class="rep-overview">' +
      '<h1>' + esc(p.name || '나') + ' 님의 평생 종합운세</h1>' +
      '<p>' + birthFull(p) + ' · 약 ' + num(rep.charCount) + '자 · ' + rep.sections.length + '개 항목</p>' +
      '<div class="ov-plan' + (G.isUnlocked() ? ' is-unlocked' : '') + '">' +
      (G.isUnlocked()
        ? '<b>초대코드 인증됨</b> — ' + rep.sections.length + '개 항목을 모두 읽을 수 있습니다.'
        : '<b>무료 이용 중</b> — 3개 항목은 열려 있고, 나머지 ' + (rep.sections.length - G.FREE_SECTIONS.length) + '개는 잠금입니다.' +
          ' <button class="link-btn" type="button" data-action="open-gate">초대코드 입력</button>') +
      '</div>' +
      '<p class="ov-guide">어렵게 느껴지면 각 항목 맨 위의 <b>‘쉽게 말하면’</b> 상자만 읽어 보세요. 한두 문장으로 그 항목의 핵심을 먼저 알려 줍니다.</p>' +
      glossary +
      '<div class="rep-toc">' + rep.sections.map(function (s) {
        var ok = G.canReadSection(s.id);
        return '<button type="button" class="' + (ok ? '' : 'is-locked') + '" data-action="' + (ok ? 'jump' : 'open-report') + '" data-sec="' + s.id + '">' +
          s.emoji + ' ' + esc(s.title) + (ok ? '' : ' · 잠금') + '</button>';
      }).join('') + '</div></div>';

    return overview + rep.sections.map(function (s) {
      if (G.canReadSection(s.id)) return s.html;
      return '<section class="rep-sec rep-sec-locked" id="' + s.id + '">' +
        '<h3 class="rep-h">' + s.emoji + ' ' + esc(s.title) + '</h3>' +
        '<div class="rep-locked-note">' + lockBadgeHTML('초대코드 전용') +
        '<p>이 항목은 지인 초대코드를 넣으면 바로 열립니다. 초대코드 하나로 24개 심층 리포트와 궁합 전체를 모두 볼 수 있어요.</p>' +
        gateButtonHTML('초대코드 입력') +
        '<span class="lock-note">추후 유료 리포트 오픈 예정</span></div></section>';
    }).join('');
  }

  function openReport(secId, silent) {
    if (!activeProfile()) return;
    if (secId && !G.canReadSection(secId)) {
      showToast('잠금된 항목입니다. 초대코드를 넣으면 바로 열립니다');
      openGate();
      return;
    }
    var body = $('#reportBody');
    body.innerHTML = buildReportHTML();
    $('#ovSub').textContent = (activeProfile().name || '나') + ' · ' + pillarsText(state.chart);
    $('#reportOverlay').hidden = false;
    document.body.classList.add('lock-scroll');
    body.scrollTop = 0;
    if (secId && !silent) {
      setTimeout(function () { jumpTo(secId); }, 40);
    }
  }
  function jumpTo(secId) {
    var el = document.getElementById(secId);
    if (!el) return;
    el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    el.classList.remove('is-focus');
    void el.offsetWidth;
    el.classList.add('is-focus');
    setTimeout(function () { el.classList.remove('is-focus'); }, 2000);
  }
  function closeReport() {
    $('#reportOverlay').hidden = true;
    unlockBodyIfClear();
  }

  /* ---------------- 이벤트 ---------------- */
  document.addEventListener('click', function (e) {
    var tab = e.target.closest('[data-tab]');
    if (tab) { setTab(tab.getAttribute('data-tab')); return; }

    var el = e.target.closest('[data-action]');
    if (!el) return;
    var action = el.getAttribute('data-action');

    if (action === 'close-report') { closeReport(); return; }
    if (action === 'report-top') { $('#reportBody').scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (action === 'open-report') { openReport(el.getAttribute('data-sec') || null); return; }
    if (action === 'jump') { jumpTo(el.getAttribute('data-sec')); return; }
    if (action === 'toggle-sec') { toggleSec(el.getAttribute('data-sec')); return; }

    if (action === 'crack-cookie') { crackCookie(); return; }
    if (action === 'copy-caption') { copyCaption(); return; }

    if (action === 'demo') { useDemoProfile(); return; }

    if (action === 'open-gate') { openGate(); return; }
    if (action === 'close-gate') { closeGate(); return; }
    if (action === 'lock-again') { lockAgain(); return; }
    if (action === 'do-lock') { doLock(); return; }

    if (action === 'open-share') { openShare(); return; }
    if (action === 'close-share') { closeShare(); return; }
    if (action === 'save-card') { saveCard(); return; }
    if (action === 'share-native') { shareNative(); return; }

    if (action === 'open-legal') { openLegal(el.getAttribute('data-doc')); return; }
    if (action === 'close-legal') { closeLegal(); return; }

    if (action === 'restart-onboard') { confirmRestartOnboarding(); return; }
    if (action === 'do-restart') { restartOnboarding(); return; }

    if (action === 'close-sheet') { closeSheet(); return; }
    if (action === 'add-profile') { openProfileSheet(null); return; }
    if (action === 'edit-profile') { var id = el.getAttribute('data-id'); openProfileSheet(state.profiles.filter(function (p) { return p.id === id; })[0]); return; }
    if (action === 'delete-profile') { confirmDelete(el.getAttribute('data-id')); return; }
    if (action === 'confirm-delete') { deleteProfile(el.getAttribute('data-id')); return; }
    if (action === 'save-profile') { saveProfileFromSheet(el.getAttribute('data-id')); return; }
    if (action === 'switch-profile') {
      setActive(el.getAttribute('data-id'));
      renderProfileSheet();
      return;
    }

    if (action === 'pick-partner') {
      if (el.getAttribute('data-mode') === 'manual') {
        state.compat = { mode: 'manual', id: null, partner: state.compat.partner || null };
      } else {
        state.compat = { mode: 'profile', id: el.getAttribute('data-id'), partner: null };
      }
      saveCompat();
      renderCompat();
      return;
    }
    if (action === 'calc-manual') {
      var partner;
      try { partner = readManualForm(); } catch (err) { showToast('입력값을 확인해 주세요'); return; }
      try {
        E.buildChart(inputOf(partner));
      } catch (err2) {
        showToast('생년월일을 확인해 주세요');
        return;
      }
      if (partner.isLunar && !partner.isLeap) partner.isLeap = false;
      state.compat = { mode: 'manual', id: null, partner: partner };
      saveCompat();
      renderCompat();
      showToast('궁합을 계산했습니다');
      return;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!$('#sheetWrap').hidden) { closeSheet(); return; }
    if (!$('#gateModal').hidden) { closeGate(); return; }
    if (!$('#shareModal').hidden) { closeShare(); return; }
    if (!$('#legalModal').hidden) { closeLegal(); return; }
    if (!$('#reportOverlay').hidden) closeReport();
  });

  $('#headProfile').addEventListener('click', openProfileMenu);

  window.addEventListener('scroll', function () {
    var h = $('#appHead');
    if (!h) return;
    h.classList.toggle('is-scrolled', window.scrollY > 6);
  }, { passive: true });

  /* ---------------- 시작 ---------------- */
  function bindStaticForms() {
    var obForm = $('#obForm');
    if (obForm) obForm.addEventListener('submit', submitOnboarding);
    var gateForm = $('#gateForm');
    if (gateForm) gateForm.addEventListener('submit', submitGate);
  }

  function boot() {
    bindStaticForms();
    buildOnboardForm();

    // ?invite=CODE 자동 해제 (주소창에서 코드는 곧바로 지운다)
    var invite = G.consumeUrlInvite();

    init();

    if (!activeProfile()) {
      showOnboarding();
      if (invite) {
        invite.then(function (r) {
          if (r && r.ok) showToast(r.label + ' 인증 — 지인 전용 리포트까지 열렸습니다');
          else if (r && r.fromUrl) showToast('초대코드를 확인하지 못했습니다');
        });
      }
      return;
    }

    updateHeader();
    hideOnboarding();
    setTab(state.tab, { keepScroll: true });
    renderGateStatus();

    if (invite) {
      invite.then(function (r) {
        if (!r || !r.fromUrl) return;
        if (r.ok) {
          refreshAll();
          showToast(r.label + ' 인증 — 지인 전용 리포트까지 열렸습니다');
        } else {
          showToast('초대코드를 확인하지 못했습니다. 코드를 다시 넣어 주세요');
        }
      });
    }

    G.onChange(function () {
      updateHeader();
      var gateBtn = $('#footGateBtn');
      if (gateBtn) gateBtn.classList.toggle('is-on', G.isUnlocked());
    });
  }

  boot();
})();
