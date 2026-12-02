/* ============================================================
   천명(天命) · 수묵 사주 — report-generator.js
   사주 원국 → 초보자도 술술 읽히는 명리 리포트 (24개 항목)
   - 모든 항목 맨 위에 '쉽게 말하면' 요약 상자를 둔다
   - 전문 용어는 일상어로 먼저 말하고 괄호 안에 원래 이름을 적는다
   ============================================================ */
var ReportGenerator = (function () {
  'use strict';
  var E = SajuEngine;
  var S = E.STEMS, B = E.BRANCHES, ELEMS = E.ELEMS;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function P(html) { return '<p class="rep-p">' + html + '</p>'; }
  function LEAD(html) { return '<p class="rep-lead">' + html + '</p>'; }
  function H(html) { return '<h3 class="rep-h">' + html + '</h3>'; }
  function QUOTE(html) { return '<blockquote class="rep-quote">' + html + '</blockquote>'; }
  function CALLOUT(title, html) {
    return '<div class="rep-callout"><span class="rc-title">' + title + '</span><div class="rc-body">' + html + '</div></div>';
  }
  /* 항목 맨 위의 '쉽게 말하면' 요약 상자 */
  function EASY(html) {
    return '<div class="easy-summary"><span class="es-label">쉽게 말하면</span><p>' + html + '</p></div>';
  }
  function UL(items) {
    return '<ul class="rep-list">' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
  }
  function TABLE(head, rows) {
    return '<div class="rep-tablewrap"><table class="rep-table"><thead><tr>' +
      head.map(function (h) { return '<th>' + h + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rows.map(function (r) {
        return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
  }
  function elemChip(e) { return '<span class="mini-elem elem-' + e + '">' + e + '</span>'; }

  // 받침에 맞춰 조사를 붙인다. pair 예: '이/가', '은/는', '을/를'
  function josa(word, pair) {
    var s = String(word);
    if (!s) return s;
    var parts = pair.split('/');
    var c = s.charCodeAt(s.length - 1);
    var hasBatchim = true;
    if (c >= 0xAC00 && c <= 0xD7A3) hasBatchim = ((c - 0xAC00) % 28) !== 0;
    else hasBatchim = false;
    return s + (hasBatchim ? parts[0] : parts[1]);
  }
  function koOf(p) { return E.STEM_KO[p.stem] + E.BRANCH_KO[p.branch]; }
  // 단어 뒤에 붙을 조사만 돌려준다
  function particle(word, pair) { var j = josa(word, pair); return j.slice(String(word).length); }

  /* ============ 쉽게 쓰는 이름표 ============ */
  // 좁은 칸(원국표·표)에 쓰는 짧은 이름
  var SS_EASY = {
    '비견': '내 힘', '겁재': '경쟁', '식신': '재주', '상관': '표현', '편재': '큰 재물',
    '정재': '모으는 돈', '편관': '도전', '정관': '직장', '편인': '직관', '정인': '배움'
  };
  // 본문에 쓰는 긴 이름
  var SS_LONG = {
    '비견': '내 힘·자존심', '겁재': '승부욕·경쟁', '식신': '표현력·재주', '상관': '재능·말솜씨',
    '편재': '큰 한 방 재물', '정재': '꾸준히 모으는 돈', '편관': '도전·카리스마', '정관': '책임감·직장운',
    '편인': '직관·전문성', '정인': '배움·생각의 힘'
  };
  var UNSUNG_EASY = {
    '장생': '갓 피어난 새싹', '목욕': '씻고 단장하는 때', '관대': '옷을 갖춰 입는 때', '임관': '자리를 잡는 때',
    '제왕': '한창 전성기', '쇠': '차분히 정리하는 때', '병': '쉬어 가야 하는 때', '사': '끝을 맺는 때',
    '묘': '창고에 저장하는 때', '절': '끊겼다 이어지는 때', '태': '씨앗을 품는 때', '양': '다음을 기르는 때'
  };
  var JOHU_EASY = { '한랭': '차가운 편', '조열': '뜨거운 편', '청랭': '서늘한 편', '온화': '따뜻한 편', '중온': '무난한 편' };
  var YONG_ACTION = {
    '목': '새로 시작하고 자라나는 일', '화': '사람들 앞에 서고 열정을 드러내는 일',
    '토': '중심을 잡고 오래 버티는 일', '금': '정리하고 결단하는 일', '수': '생각하고 흐르게 하는 일'
  };
  var YONG_PLACE = {
    '목': '기획하고 가르치는 자리', '화': '밝고 따뜻한 자리', '토': '신뢰를 쌓는 자리',
    '금': '기준을 세우고 마무리하는 자리', '수': '지혜와 정보가 모이는 자리'
  };

  function ssEasy(k) { return SS_EASY[k] || k; }
  function ssLong(k) { return (SS_LONG[k] || k) + '(' + k + ')'; }
  function unsungEasy(k) { return UNSUNG_EASY[k] || k; }
  function brKo(han) {
    var out = '';
    for (var i = 0; i < han.length; i++) {
      var idx = B.indexOf(han.charAt(i));
      out += idx >= 0 ? E.BRANCH_KO[idx] : han.charAt(i);
    }
    return out;
  }

  /* ============ 텍스트 뱅크: 나를 뜻하는 글자(일간) ============ */
  var ILGAN = {
    '甲': {
      symbol: '하늘을 향해 곧게 자라는 큰 나무',
      nature: '큰 나무를 닮은 사람이에요. 옆으로 휘지 않고 위로 자라서, 한번 정한 방향을 쉽게 바꾸지 않아요. 겉은 점잖고 곧아 보이지만, 속에는 "내가 먼저 바로 서야 한다"는 자존심이 단단히 자리하고 있어요. 새 일을 열고 사람들 앞에서 방향을 알려 주는 자리에서 특히 힘이 나요.',
      strength: '리더십, 새로 시작하는 힘, 명분을 세우는 능력, 큰 그림을 보는 눈',
      shadow: '휘어지는 법을 몰라 부러지기 쉬워요. 남의 속도에 맞추는 일을 답답해하고, 시작은 빠른데 마무리를 넘겨 버리면 신뢰를 잃어요.',
      line: '곧게 자라는 것은 재능이고, 바람에 흔들리며 자라는 것은 지혜예요.'
    },
    '乙': {
      symbol: '담장을 타고 오르는 덩굴과 화초',
      nature: '담장을 타고 오르는 덩굴을 닮았어요. 곧게 서지 않아도 담장과 나무를 타고 끝내 위에 올라요. 겉은 유순해 보이나 속은 질기고, 살아남기 위해 환경을 읽는 감각이 뛰어나요. 눈치가 빠르다는 말을 자주 듣고, 사람들 사이에서 자연스럽게 자리를 잡아요.',
      strength: '적응력, 섬세함, 사람을 잇는 감각, 끝까지 살아남는 끈기',
      shadow: '속마음을 잘 드러내지 않아 오해를 사기 쉬워요. 기대던 사람을 잃으면 크게 흔들리니, 스스로 서는 연습이 평생의 숙제예요.',
      line: '휘어질 줄 아는 것은 약함이 아니라 살아남는 방식이에요.'
    },
    '丙': {
      symbol: '세상을 환히 비추는 태양',
      nature: '세상을 환히 비추는 태양을 닮았어요. 숨기지 않고 드러내며, 자기가 있는 곳을 밝혀요. 기분이 얼굴에 그대로 나타나고, 사람을 끌어당기는 열이 있어요. 겉치레를 싫어하고 시원한 말투로 사람을 웃게 만들어요.',
      strength: '추진력, 시원한 화통함, 사람을 밝히는 힘, 숨김없는 정직',
      shadow: '열이 오르면 주변까지 태우고, 관심이 없으면 금세 식어요. 기세에 기대어 디테일을 놓치면 그 열이 신뢰를 태워요.',
      line: '해는 누구를 비추려 애쓰지 않아도 이미 따뜻해요.'
    },
    '丁': {
      symbol: '어둠 속에서 흔들리는 등불',
      nature: '어둠 속에서 흔들리는 등불을 닮았어요. 크게 타오르지 않지만 가까이 있는 사람의 얼굴을 비춰요. 섬세하고 감정이 깊어서 남이 지나치는 것을 알아보고, 조용한 자리에서 오래 기억되는 사람이에요.',
      strength: '통찰, 배려, 세심한 관찰력, 사람 마음을 읽는 힘',
      shadow: '바람에 흔들리듯 감정 기복이 있어요. 혼자 끙끙 앓다가 한꺼번에 터뜨리니, 나를 너무 오래 태우지 않도록 경계가 필요해요.',
      line: '작은 빛 하나가 어둠의 크기를 바꿔요.'
    },
    '戊': {
      symbol: '만물을 품은 큰 산',
      nature: '만물을 품은 큰 산을 닮았어요. 움직이지 않아도 그 자리에 있음으로써 사람이 모여요. 쉽게 흔들리지 않고 무게가 있어, 말 한마디에 힘이 실려요. 겉은 무뚝뚝해 보여도 속이 넓어서 결국 사람들이 돌아와요.',
      strength: '중심, 신뢰, 책임감, 흔들리지 않는 안정감',
      shadow: '고집이 세고 변화가 느려요. "내가 버티면 된다"며 혼자 짊어지다 보면 몸이 먼저 상해요.',
      line: '산은 오르는 사람을 재촉하지 않아요.'
    },
    '己': {
      symbol: '곡식을 기르는 기름진 밭',
      nature: '곡식을 기르는 기름진 밭을 닮았어요. 화려하지 않지만 무엇이든 심으면 자라게 하는 땅이에요. 사람을 먹이고 돌보는 데 익숙하고, 실무를 조용히 끝내 놓아요. 드러내지 않으면서도 판을 다 기억하고 있다가 필요할 때 정확히 꺼내 써요.',
      strength: '포용, 실무 능력, 꼼꼼한 관리, 사람을 기르는 힘',
      shadow: '속을 잘 드러내지 않아 서운함이 쌓이고, 부탁을 거절하지 못해 내 몫을 잃기 쉬워요. "이만큼은 내 것"이라고 선을 그어야 오래가요.',
      line: '땅은 심은 것만 길러요. 무엇을 심을지가 전부예요.'
    },
    '庚': {
      symbol: '아직 벼려지지 않은 단단한 쇠',
      nature: '아직 벼려지지 않은 쇠를 닮았어요. 결단이 빠르고 옳고 그름을 가르는 데 주저하지 않아요. 불필요한 것을 쳐내는 데 능하고, 위기에서 오히려 선명해져요. 말이 직선적이라 적도 만들지만, 그 솔직함을 알아보는 사람은 오래 곁에 남아요.',
      strength: '결단, 실행력, 위기 대응, 끊어야 할 것을 끊는 용기',
      shadow: '날이 서서 사람을 베고, 융통성이 부족해 한번 부딪히면 관계가 끊겨요. 한 박자 늦게 말하는 연습이 인생을 바꿔요.',
      line: '칼은 잘 드는 것보다 어디에 쓰이는지가 중요해요.'
    },
    '辛': {
      symbol: '정교하게 세공된 보석',
      nature: '정교하게 세공된 보석을 닮았어요. 작지만 빛나고, 정교하며, 예민해요. 아무거나 받아들이지 않고 내 기준이 분명해요. 겉은 부드럽지만 속은 날카로워서, 부당한 것을 정확히 짚어내요.',
      strength: '정교함, 심미안, 섬세한 판단, 품위를 지키는 힘',
      shadow: '예민함이 지나치면 상처가 많아지고, 완벽을 기다리다 때를 놓쳐요. 90%에서 시작하는 용기가 필요해요.',
      line: '보석은 깎이는 만큼 빛나요. 다만 깎는 손은 스스로 골라야 해요.'
    },
    '壬': {
      symbol: '멀리 흐르는 큰 강과 바다',
      nature: '멀리 흐르는 큰 강과 바다를 닮았어요. 어디로든 흐르고, 막히면 돌아가며, 결국 바다에 닿아요. 생각이 깊고 스케일이 크며, 사람과 정보를 모으는 힘이 있어요. 겉은 유연해 보이지만 속에는 "결국 내 길로 간다"는 뜻이 있어요.',
      strength: '지략, 포용력, 큰 흐름을 보는 눈, 사람을 모으는 그릇',
      shadow: '흐르는 대로 가다 보면 중심을 잃고, 생각이 많아 실행이 늦어요. 스스로 둑을 세워야 물이 발전이 돼요.',
      line: '큰 물은 막는 것을 이기지 않고 돌아가서 이겨요.'
    },
    '癸': {
      symbol: '조용히 스며드는 비와 이슬',
      nature: '조용히 스며드는 비와 이슬을 닮았어요. 소리 없이 스며들어 마른 것을 살려요. 직관이 빠르고, 말하지 않아도 분위기를 읽어요. 겉은 조용하지만 속에는 섬세한 감정과 깊은 생각이 흘러요.',
      strength: '직관, 섬세함, 스며드는 영향력, 조용한 지혜',
      shadow: '감정에 오래 잠기고, 겉으로 티를 내지 않아 주변이 그 무게를 몰라요. 말로 꺼내는 연습이 필요해요.',
      line: '비는 조용하지만, 그 조용함이 봄을 만들어요.'
    }
  };

  /* ============ 텍스트 뱅크: 다섯 기운(오행) ============ */
  var ELEM_TRAIT = {
    '목': {
      key: '성장과 시작',
      excess: '넘치면 시작만 하고 마무리를 못해요. 계획이 늘고, 남의 성장까지 재촉하게 돼요.',
      lack: '모자라면 "나는 왜 사는가" 하는 물음이 자주 찾아와요. 방향을 스스로 세우는 힘이 약해 남의 목표를 대신 좇기 쉬워요.',
      body: '간·담·눈·힘줄',
      mind: '어질 인(仁) · 기획 · 성장하려는 마음'
    },
    '화': {
      key: '열정과 표현',
      excess: '넘치면 감정이 말보다 먼저 나와요. 열이 올랐다 내렸다 해서 주변도 함께 지쳐요.',
      lack: '모자라면 속에 열이 고이지 않아 무기력해지고, 기쁨을 표현하는 일이 서툴러져요.',
      body: '심장·소장·혈관',
      mind: '예의 예(禮) · 열정 · 표현하려는 마음'
    },
    '토': {
      key: '안정과 신뢰',
      excess: '넘치면 생각이 무거워지고 고집과 걱정이 쌓여요. "내가 책임진다"는 마음이 지나쳐 몸이 먼저 상해요.',
      lack: '모자라면 중심이 흔들려 결정을 미루고, 생활 리듬이 무너지기 쉬워요.',
      body: '비장·위장·소화기',
      mind: '믿을 신(信) · 책임 · 안정되려는 마음'
    },
    '금': {
      key: '결단과 질서',
      excess: '넘치면 너무 날카로워져 용서가 어려워져요. 규칙에 집착해 사람을 밀어내기 쉬워요.',
      lack: '모자라면 끊어야 할 것을 끊지 못해요. 미련이 겹겹이 쌓여 삶이 무거워져요.',
      body: '폐·대장·피부',
      mind: '옳을 의(義) · 결단 · 질서를 지키려는 마음'
    },
    '수': {
      key: '지혜와 흐름',
      excess: '넘치면 생각이 많아 잠을 잃고, 불안이 흐름을 막아요.',
      lack: '모자라면 쉬는 법을 잊고 몸을 혹사해요. 융통성과 휴식이 부족해져요.',
      body: '신장·방광·생식기',
      mind: '지혜 지(智) · 생각 · 쉬려는 마음'
    }
  };

  /* 십성 — 일상어로 먼저 풀어 쓴 설명 */
  var SIPSUNG_TEXT = {
    '비견': '나와 똑같은 기운이에요. 내 힘으로 서려는 마음, 자존심, 그리고 동료나 경쟁 상대를 뜻해요.',
    '겁재': '내 것을 나눠 가지려는 기운이에요. 승부욕과 밀어붙이는 힘이 세지만, 몫을 나누는 일에 약해요.',
    '식신': '내가 낳아 기르는 기운이에요. 꾸준히 만들고 표현하고 먹고 나누는 복으로, 결과물을 차곡차곡 쌓아요.',
    '상관': '재능이 밖으로 터져 나오는 기운이에요. 재주와 말솜씨가 좋고, 기존 규칙을 "왜 그래야 하지?" 하고 의심하는 눈이 있어요.',
    '편재': '내 손 밖에서 굴러 들어오는 돈이에요. 큰돈과 인맥, 판을 읽는 감각으로, 들어오고 나가는 흐름이 커요.',
    '정재': '내 손에 쥐고 관리하는 돈이에요. 성실함과 약속으로 차곡차곡 쌓는 재산이에요.',
    '편관': '나를 눌러 단단하게 만드는 힘이에요. 압박과 결단, 위기 속에서 벼려지는 전문성이에요.',
    '정관': '나를 바로 세우는 규칙이에요. 직장과 질서, 조직 안에서 쌓는 신뢰예요.',
    '편인': '나를 낳아 주는 남다른 기운이에요. 직관과 전문 지식, 혼자 깊이 파고드는 힘이에요.',
    '정인': '나를 감싸는 배움의 기운이에요. 공부와 보살핌, 문서와 스승의 인연이에요.'
  };

  /* 기운의 12단계 — 단계 비유로 직관화 */
  var UNSUNG_TEXT = {
    '장생': '갓 태어난 새싹처럼 배움이 빠르고, 주변의 도움을 잘 받는 자리예요.',
    '목욕': '물로 씻고 단장하는 자리예요. 감정의 기복과 유혹이 있지만 다음 단계를 준비해요.',
    '관대': '옷을 갖춰 입는 자리예요. 책임과 품위가 붙고 사람이 따라와요.',
    '임관': '자리를 잡는 자리예요. 실권과 인정을 받으며 일이 본격적으로 열려요.',
    '제왕': '기운이 가장 왕성한 자리예요. 힘이 세고 존재감이 크지만, 오만을 조심해야 해요.',
    '쇠': '기운이 살짝 꺾이는 자리예요. 경험으로 버티며 안정을 찾아요.',
    '병': '기운이 약해지는 자리예요. 몸과 마음을 챙기는 것이 곧 재산이 돼요.',
    '사': '끝을 정리하는 자리예요. 놓아야 할 것을 놓아야 다음이 열려요.',
    '묘': '기운을 감추어 저장하는 자리예요. 쌓아 두는 힘과 내면이 깊어져요.',
    '절': '기운이 끊겼다가 다시 이어지는 자리예요. 전환과 재출발이 잦아요.',
    '태': '씨앗을 품는 자리예요. 아직 드러나지 않았지만 가능성이 가득해요.',
    '양': '다음 생을 기르는 자리예요. 지키고 준비하며 힘을 모아요.'
  };

  /* ============ 도우미 ============ */
  function pillarStr(p) { return S[p.stem] + B[p.branch]; }
  function ko(p) { return E.STEM_KO[p.stem] + E.BRANCH_KO[p.branch]; }
  function ageAt(chart, today) {
    var y = today.y, m = today.m, d = today.d;
    var age = y - chart.solar.y;
    if (m < chart.solar.m || (m === chart.solar.m && d < chart.solar.d)) age--;
    return age;
  }
  function daewoonAt(chart, age) {
    var list = chart.daewoon.list;
    for (var i = 0; i < list.length; i++) {
      if (age >= list[i].startAge && age <= list[i].endAge) return list[i];
    }
    return age < list[0].startAge ? null : list[list.length - 1];
  }
  function currentSeun(chart, y) { return E.seunOf(chart, y); }
  function sipseongCounts(chart) {
    var c = {};
    E.SIPSUNG.forEach(function (k) { c[k] = 0; });
    ['year', 'month', 'hour'].forEach(function (k) {
      var p = chart.pillars[k];
      if (p) c[E.sipseongOf(chart.pillars.day.stem, p.stem)]++;
    });
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      var p = chart.pillars[k];
      if (p) c[E.sipseongOf(chart.pillars.day.stem, S.indexOf(E.JIJANGGAN[p.branch][0]))]++;
    });
    return c;
  }
  function topOf(counts) {
    return Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
  }
  function elemLine(chart) {
    var pct = chart.elements.pct;
    return ELEMS.map(function (e) { return e + ' ' + pct[e] + '%'; }).join(' · ');
  }
  function domElem(chart) {
    var pct = chart.elements.pct, best = '토';
    ELEMS.forEach(function (e) { if (pct[e] > pct[best]) best = e; });
    return best;
  }
  function lowElem(chart) {
    var pct = chart.elements.pct, worst = '목';
    ELEMS.forEach(function (e) { if (pct[e] < pct[worst]) worst = e; });
    return worst;
  }
  function weakElems(chart) {
    return ELEMS.filter(function (e) { return chart.elements.pct[e] < 8; });
  }
  function missingElems(chart) {
    return ELEMS.filter(function (e) { return chart.elements.score[e] === 0; });
  }
  function gyeokName(chart) { return chart.gyeokguk.name; }
  function strengthWord(chart) {
    return { '신강': '힘찬 편(신강)', '중화': '고른 편(중화)', '신약': '여린 편(신약)' }[chart.strength.label];
  }
  function repeatPillar(chart) {
    var ps = chart.pillars;
    var pairs = [];
    if (ps.year && ps.day && ps.year.stem === ps.day.stem && ps.year.branch === ps.day.branch) pairs.push('년주와 일주');
    if (ps.year && ps.month && ps.year.stem === ps.month.stem && ps.year.branch === ps.month.branch) pairs.push('년주와 월주');
    if (ps.month && ps.day && ps.month.stem === ps.day.stem && ps.month.branch === ps.day.branch) pairs.push('월주와 일주');
    if (ps.month && ps.hour && ps.month.stem === ps.hour.stem && ps.month.branch === ps.hour.branch) pairs.push('월주와 시주');
    return pairs;
  }

  /* ============ 각 섹션 ============ */
  function sec01(chart) {
    var day = chart.pillars.day;
    var il = ILGAN[S[day.stem]];
    var el = chart.elements.pct;
    var dom = domElem(chart);
    var counts = sipseongCounts(chart);
    var top = topOf(counts).filter(function (k) { return counts[k] > 0; }).slice(0, 3);
    var weak = weakElems(chart);
    var h = '';
    h += EASY('사주에서 <b>나</b>를 뜻하는 글자는 <b>' + S[day.stem] + E.ELEM_HAN[chart.ilgan.elem] + '</b>, ' + josa(il.symbol, '이에요/예요') + '. ' +
      il.strength.split(',')[0] + ' 같은 힘이 타고났으니, 그 힘을 어디에 쓸지가 이 사주의 출발점이에요.');
    h += LEAD('사주 여덟 글자 가운데 <b>나를 뜻하는 글자는 딱 하나</b>예요. 태어난 날의 위 글자, 일간(日干)이에요. 평생 바뀌지 않는 내 중심이고, 나머지 일곱 글자는 모두 이 글자를 기준으로 읽어요.');
    h += P(il.nature);
    h += P('여덟 글자의 기운을 세어 보면 ' + elemLine(chart) + '이에요. <b>' + dom + '</b>의 기운이 ' + el[dom] + '%로 가장 많고, 전체적으로는 ' + strengthWord(chart) + '이에요. ' +
      (weak.length ? ('그중 ' + weak.join('·') + ' 기운이 옅어요. ' + weak.map(function (w) { return ELEM_TRAIT[w].lack; }).join(' ')) : '다섯 기운이 고르게 갖추어져 어느 한쪽으로 치우치지 않았어요.'));
    h += P('성격의 바탕에는 <b>' + top.map(ssEasy).join(' · ') + '</b>의 기운이 깔려 있어요. ' + top.map(function (k) { return ssLong(k) + ' — ' + SIPSUNG_TEXT[k]; }).join(' '));
    var rp = repeatPillar(chart);
    if (rp.length) {
      h += P('<b>' + rp.join(', ') + '가 같은 글자로 겹쳐 있어요(복음)</b>. 같은 자리에서 같은 일이 되풀이되는 구조라, 젊을 때는 비슷한 고민이 반복돼 답답하게 느껴질 수 있어요. 하지만 그 반복이 힘으로 바뀌는 40대 중반 이후에는 가장 단단한 무기가 돼요. 서두르지 말고 한 우물을 파 보세요.');
    }
    h += CALLOUT('이런 점이 강해요', il.strength + ' — 이 힘은 <b>혼자 있을 때보다 맡은 일이 있을 때</b> 가장 선명해져요.');
    h += CALLOUT('이런 점은 조심해요', il.shadow);
    h += QUOTE(il.line);
    return H('타고난 기질과 성격') + h;
  }

  function sec02(chart, today) {
    var ps = chart.pillars;
    var yp = ps.year, mp = ps.month;
    var age = ageAt(chart, today);
    var h = '';
    h += EASY('0세부터 20살 무렵은 집안 분위기와 부모의 그늘이 만드는 시기예요. 이때 몸에 밴 습관이 지금의 바탕이 되었으니, 뿌리를 보면 지금의 내가 보여요.');
    h += LEAD('0세부터 20살 무렵은 <b>년주(年柱)와 월주(月柱)</b>가 이끄는 시기예요. 태어난 집안, 자라난 환경, 학창 시절의 습관이 여기서 만들어져요.');
    h += P('년주 <b>' + pillarStr(yp) + '(' + ko(yp) + ')</b>는 뿌리를 뜻해요. 조상과 집안, 어린 시절의 분위기가 담긴 자리예요. ' + S[yp.stem] + '의 기운이 ' + ELEM_TRAIT[ELEMS[E.STEM_ELEM[yp.stem]]].key + ' 쪽으로 향하고, 아래 글자 ' + B[yp.branch] + '의 기운이 받쳐 주니 ' +
      (['신강', '중화'].indexOf(chart.strength.label) >= 0 ? '집안의 기대 속에서 무난히 자랐어요. 다만 기대가 클수록 어른의 속도가 아이의 속도보다 앞섰을 수 있어요.' : '주변의 보호를 받으면서도 스스로 서야 한다는 부담을 일찍 느꼈을 수 있어요.'));
    h += P('월주 <b>' + pillarStr(mp) + '</b>는 청소년기와 학창 시절, 그리고 사회에 첫발을 디디는 시기를 맡아요. 월지 ' + B[mp.branch] + '의 기운이 ' + josa(ELEM_TRAIT[ELEMS[E.BRANCH_ELEM[mp.branch]]].key, '을/를') + ' 품고 있어서, ' +
      (chart.gyeokguk.name.indexOf('재') >= 0 ? '돈과 실속, 쓸모 있는 기술에 일찍 눈을 떴을 가능성이 커요. 공부보다 "무엇이 되는 일"에 끌렸던 시절이 있었을 거예요.' :
        chart.gyeokguk.name.indexOf('관') >= 0 ? '규칙과 책임을 일찍 배웠고, 어른들이 세운 기준에 맞추려 애썼어요.' :
          chart.gyeokguk.name.indexOf('식') >= 0 ? '재주를 인정받는 경험이 많았고, 만들고 표현하는 일에서 즐거움을 느꼈어요.' :
            chart.gyeokguk.name.indexOf('인') >= 0 ? '배우고 익히는 데 흥미가 깊었고, 스승이나 책을 통해 세상을 배웠어요.' :
              '또래보다 내 주장이 또렷했고, 스스로 결정하려는 마음이 일찍 자랐어요.'));
    var dw1 = chart.daewoon.list[0], dw2 = chart.daewoon.list[1];
    var earlyAge = chart.daewoon.startAge;
    h += P('10년 흐름(대운)은 <b>' + earlyAge + '세에 ' + dw1.label + '(' + koOf(dw1) + ')</b>로 들어가 ' + (earlyAge + 9) + '세까지, 이어서 <b>' + dw2.startAge + '세부터 ' + dw2.endAge + '세까지 ' + dw2.label + '(' + koOf(dw2) + ')</b> 흐름으로 이어져요. ' +
      (earlyAge >= 6 ? '10년 흐름이 늦게 열리는 편이라 열 살 전후까지는 부모의 그늘이 컸고, 내 힘은 그 뒤에 붙었어요.' : '10년 흐름이 일찍 열려서, 어린 나이에 이미 내 몫의 경험을 쌓기 시작했어요.'));
    h += P('이 시기의 총평은 <b>"뿌리가 깊고, 도중에 방향을 한 번 크게 틀었을 것"</b>이에요. ' + (missingElems(chart).length ? '사주에 ' + missingElems(chart).join('·') + ' 기운이 거의 없어서, 그 결핍이 초년의 갈증으로 나타났을 수 있어요. 그 갈증이 오히려 "나중에 채워야 할 것"을 일찍 알려 주었어요.' : '기운이 고르게 갖추어져 초년의 큰 굴곡보다는 꾸준한 성장의 결이 강해요.'));
    h += QUOTE('초년의 환경은 운명이 아니라 재료예요. 재료는 바꿀 수 없어도 요리는 바꿀 수 있어요.');
    return H('초년운 — 뿌리와 처음의 습관') + h;
  }

  function sec03(chart, today) {
    var ps = chart.pillars;
    var dp = ps.day;
    var age = ageAt(chart, today);
    var list = chart.daewoon.list;
    var mid = list.filter(function (d) { return d.endAge >= 21 && d.startAge <= 45; });
    var jjMain = E.JIJANGGAN[dp.branch][0];
    var dbSS = E.sipseongOf(dp.stem, S.indexOf(jjMain));
    var iljuTone = {
      '비견': '내 방식과 내 판단을 먼저 세우고, 남이 알아주지 않아도 끝까지 해내는 편이에요.',
      '겁재': '물러서지 않는 승부근성이 있어서, 맡은 판에서는 쉽게 지지 않아요.',
      '식신': '손으로 만들고 꾸준히 쌓아 결과로 증명하는 편이에요. 설명보다 결과물이 앞서요.',
      '상관': '재주와 표현이 밖으로 드러나서, 남다른 방식으로 일을 풀어내요.',
      '편재': '판을 읽고 사람을 움직이는 감각이 있어서, 큰 흐름을 잡는 데 강해요.',
      '정재': '현실적인 이익과 성과를 기준으로 판단하고, 쓸모 있는 일에 집중해요.',
      '편관': '압박을 견디는 힘이 있어서, 어려운 일을 맡아 뒤집는 데 재주가 있어요.',
      '정관': '책임과 규율을 중시하고, 맡은 자리에서 신뢰를 쌓는 편이에요.',
      '편인': '남다른 직관으로 일의 이면을 읽고, 혼자 깊이 파고들어요.',
      '정인': '배우고 익힌 것을 바탕으로 조용히 실력을 쌓는 편이에요.'
    };
    var h = '';
    h += EASY('21세부터 45세 무렵은 실제로 무언가를 만들어 내는 시기예요. 지금 이 구간이라면, 하고 있는 일 중 <b>무엇을 남기고 무엇을 놓을지</b> 정하는 것이 다음 10년을 바꿔요.');
    h += LEAD('중년은 21세부터 45세 무렵으로, <b>일주(日柱)</b>와 그 시기의 10년 흐름이 함께 움직이는 구간이에요. 인생에서 가장 많은 것을 실제로 만들어 내는 때예요.');
    h += P('일주 <b>' + pillarStr(dp) + '(' + ko(dp) + ')</b>는 나 자신과 배우자, 그리고 내가 세상과 맞서는 방식을 담아요. 일지 ' + B[dp.branch] + '에 <b>' + ssLong(dbSS) + '</b>의 기운이 앉아 있어서, ' + (iljuTone[dbSS] || ''));
    h += P('중년에 지나는 10년 흐름은 ' + mid.map(function (d) { return '<b>' + d.startAge + '~' + d.endAge + '세 ' + d.label + '(' + koOf(d) + ')</b>'; }).join(', ') + '이에요. ' +
      mid.map(function (d) { return d.startAge + '세 ' + d.label + '(' + koOf(d) + ') 흐름은 ' + ssLong(d.sipseong) + '의 기운으로, ' + SIPSUNG_TEXT[d.sipseong]; }).join(' '));
    h += P('이 시기의 핵심은 <b>"버티는 힘보다 고르는 힘"</b>이에요. ' + (age >= 21 && age <= 45 ? '지금 이 구간에 있으니, 하고 있는 일 중 무엇을 남기고 무엇을 놓을지 정하는 것이 다음 10년을 좌우해요.' : '이미 지나온 구간이라면, 그때 남긴 선택이 지금의 판을 만들고 있음을 확인하게 될 거예요.'));
    h += CALLOUT('중년의 조언', '중년의 사주는 <b>관계의 정리</b>에서 갈려요. 같이 가는 사람을 세 명만 남겨도 속도가 두 배가 돼요. 반대로 책임을 전부 떠안으면 몸이 먼저 신호를 보내요 — 그 신호를 무시하지 마세요.');
    return H('중년운 — 만들고 증명하는 시간') + h;
  }

  function sec04(chart, today) {
    var ps = chart.pillars;
    var hp = ps.hour;
    var list = chart.daewoon.list;
    var late = list.filter(function (d) { return d.startAge >= 44; }).slice(0, 4);
    var h = '';
    h += EASY('46살 이후는 "무엇을 남기는가"로 채워지는 시간이에요. 이 사주는 사람을 기르는 힘이 있어서, 나누고 가르치는 자리에서 가장 빛나요.');
    h += LEAD('말년은 46세 이후로, <b>시주(時柱)</b>와 후반의 10년 흐름이 함께 그리는 구간이에요. 이때의 사주는 "무엇을 남기는가"로 읽어요.');
    if (!hp) {
      h += P('태어난 시각을 몰라서 시주는 비워 두었어요. 시주가 없어도 사주 해석의 7~8할은 일주와 월주로 이루어지니, 말년운은 <b>일주와 10년 흐름</b>으로 읽었어요. 시각을 알게 되면 말년과 자녀운이 더 선명해져요.');
    } else {
      h += P('시주 <b>' + pillarStr(hp) + '</b>는 말년과 자녀, 그리고 내가 세상에 남기는 결실을 뜻해요. 아래 글자 ' + B[hp.branch] + '의 기운이 ' + josa(ELEM_TRAIT[ELEMS[E.BRANCH_ELEM[hp.branch]]].key, '을/를') + ' 품고 있어서, 말년에는 ' +
        (['정관', '정재', '정인'].indexOf(E.sipseongOf(ps.day.stem, hp.stem)) >= 0 ? '안정과 명예가 함께 따르는 결로 흘러요.' : '한 번 더 판을 벌이는 결로 흐르는 편이에요. 조용한 노년보다는 여전히 무언가를 만들고 있는 노년이 어울려요.'));
    }
    h += P('후반의 10년 흐름은 ' + late.map(function (d) { return '<b>' + d.startAge + '~' + d.endAge + '세 ' + d.label + '(' + koOf(d) + ') · ' + ssEasy(d.sipseong) + '</b>'; }).join(' → ') + ' 순서로 흘러요. ' +
      late.map(function (d) {
        return d.startAge + '세 이후에는 ' + E.ELEM_HAN[ELEMS[E.STEM_ELEM[d.stem]]] + '의 기운이 ' + ssLong(d.sipseong) + '으로 작동하며 ' + (['정관', '정재', '정인', '식신'].indexOf(d.sipseong) >= 0 ? '안정과 결실을 더해요.' : '변화와 긴장을 더해요.');
      }).join(' '));
    h += P('말년의 사주에서 특히 눈여겨볼 것은 <b>내 힘이 아직 살아 있는지</b>예요. 이 사주는 ' + strengthWord(chart) + '으로 ' + (chart.strength.label === '신약' ? '기운이 여려서 무리한 확장보다 관리가 중요해요. 재산은 늘리기보다 지키는 쪽이 유리하고, 건강은 예방이 곧 재산이에요.' : '기운이 살아 있어서 70대에도 무언가를 계속할 힘이 있어요. 다만 그 힘을 어디에 쓸지 정해 두지 않으면 몸이 먼저 지쳐요.'));
    h += CALLOUT('말년의 그릇', '말년운은 남은 재산보다 <b>남은 관계</b>로 결정돼요. 이 사주는 사람을 기르는 힘이 있어서, 가르치고 나누는 자리에 서면 노년이 가장 빛나요.');
    return H('말년운 — 남기는 것의 크기') + h;
  }

  function lifeCurve(chart, today) {
    var pts = [];
    var startAge = 6;
    for (var age = startAge; age <= 86; age += 2) {
      var year = chart.solar.y + age;
      var dw = daewoonAt(chart, age);
      var seun = currentSeun(chart, year);
      var base = chart.strength.label === '신강' ? 66 : chart.strength.label === '신약' ? 58 : 62;
      var v = base;
      if (dw) {
        v += (dw.score || 0) * 0.35;
        if (dw.sipseong === '정관' || dw.sipseong === '정재' || dw.sipseong === '식신' || dw.sipseong === '정인') v += 5;
        if (dw.sipseong === '편관' || dw.sipseong === '겁재') v -= 3;
      }
      v += (seun.score - 55) * 0.28;
      var wave = Math.sin((age - 6) / 9.5) * 3.2;
      v += wave;
      pts.push({ age: age, year: year, score: Math.max(34, Math.min(96, Math.round(v))) });
    }
    return pts;
  }

  function svgCurve(pts) {
    var W = 640, Hh = 220, padL = 34, padR = 14, padT = 18, padB = 26;
    var minS = 30, maxS = 100;
    function X(age) { return padL + (age - 6) / (86 - 6) * (W - padL - padR); }
    function Y(s) { return padT + (maxS - s) / (maxS - minS) * (Hh - padT - padB); }
    var path = '';
    pts.forEach(function (p, i) { path += (i ? ' L' : 'M') + X(p.age).toFixed(1) + ' ' + Y(p.score).toFixed(1); });
    var area = path + ' L' + X(86).toFixed(1) + ' ' + Y(minS).toFixed(1) + ' L' + X(6).toFixed(1) + ' ' + Y(minS).toFixed(1) + ' Z';
    var grid = '';
    [40, 55, 70, 85].forEach(function (s) {
      grid += '<line x1="' + padL + '" y1="' + Y(s).toFixed(1) + '" x2="' + (W - padR) + '" y2="' + Y(s).toFixed(1) + '" class="lc-grid"/>';
      grid += '<text x="' + (padL - 8) + '" y="' + (Y(s) + 3.5).toFixed(1) + '" class="lc-lbl" text-anchor="end">' + s + '</text>';
    });
    var ticks = '';
    [10, 20, 30, 40, 50, 60, 70, 80].forEach(function (a) {
      ticks += '<text x="' + X(a).toFixed(1) + '" y="' + (Hh - 8) + '" class="lc-lbl" text-anchor="middle">' + a + '</text>';
    });
    var best = pts.slice().sort(function (a, b) { return b.score - a.score; })[0];
    var dot = '<circle cx="' + X(best.age).toFixed(1) + '" cy="' + Y(best.score).toFixed(1) + '" r="3.6" class="lc-peak"/>';
    return '<svg class="life-curve" viewBox="0 0 ' + W + ' ' + Hh + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="평생 운의 흐름 곡선">' +
      '<defs><linearGradient id="lcg" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#2D5E63" stop-opacity="0.24"/><stop offset="100%" stop-color="#2D5E63" stop-opacity="0"/></linearGradient></defs>' +
      grid + '<path d="' + area + '" fill="url(#lcg)"/>' +
      '<path d="' + path + '" fill="none" stroke="#2D5E63" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' +
      dot + ticks + '</svg>';
  }

  function sec05(chart, today, curve) {
    var best = curve.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 3);
    var bestByAge = best.slice().sort(function (a, b) { return a.age - b.age; });
    var low = curve.slice().sort(function (a, b) { return a.score - b.score; }).slice(0, 2);
    var h = '';
    h += EASY('평생의 기운을 산 모양으로 그린 그래프예요. 가장 높은 봉우리는 <b>' + best[0].age + '세 무렵</b>, 가장 낮은 골짜기는 <b>' + low[0].age + '세 무렵</b>이에요. 봉우리에서는 크게 벌이고, 골짜기에서는 쉬면서 다음을 준비하면 돼요.');
    h += LEAD('태어난 순간부터 여든여섯까지의 흐름을 10년 흐름과 해마다의 기운을 겹쳐 그린 곡선이에요. 선이 높은 곳은 순풍이 부는 구간, 낮은 곳은 힘을 아껴야 하는 구간이에요.');
    h += '<div class="curve-wrap">' + svgCurve(curve) + '</div>';
    h += '<div class="curve-caption"><span>세로축 · 운의 세기</span><span>가로축 · 나이</span></div>';
    h += P('가장 높은 봉우리는 <b>' + bestByAge.map(function (b) { return b.age + '세(' + b.year + '년)'; }).join(', ') + '</b>이에요. 이 무렵에는 ' + bestByAge.map(function (b) {
      var dw = daewoonAt(chart, b.age);
      return (dw ? dw.label + '(' + koOf(dw) + ') 흐름과 ' : '') + b.year + '년 ' + currentSeun(chart, b.year).label + ' 기운';
    }).join(', ') + '이 겹쳐 힘이 정점에 이르러요. 큰일을 벌인다면 이 구간에 뿌리를 내리세요.');
    h += P('반대로 <b>' + low.map(function (b) { return b.age + '세(' + b.year + '년)'; }).join(', ') + '</b> 무렵은 곡선이 가장 낮아요. 이때는 새 일을 벌이기보다 몸과 관계를 정비하고, 이미 가진 것을 지키는 데 집중하는 편이 좋아요. 낮은 구간은 실패의 구간이 아니라 <b>다음 봉우리를 채우는 저수지</b>예요.');
    h += P('이 사주는 ' + (chart.strength.label === '신강' ? '기운이 강해서 곡선의 오르내림이 큰 대신 회복도 빨라요. 넘어져도 일어나는 힘이 이 사주의 재산이에요.' : '기운이 여려서 곡선의 기복이 몸에 직접 와요. 무리한 확장보다 리듬을 지키는 것이 오래 가는 길이에요.'));
    return H('평생운 그래프') + h;
  }

  function sec06(chart, today) {
    var fromY = today.y;
    var rows = [], lines = [];
    for (var i = 0; i < 10; i++) {
      var y = fromY + i;
      var se = currentSeun(chart, y);
      var age = y - chart.solar.y;
      rows.push([
        '<b>' + y + '</b>',
        (age >= 0 ? age + '세' : '-'),
        se.label + '<br><span class="dim">' + se.sipseong + '(' + ssEasy(se.sipseong) + ')</span>',
        '<span class="score-pill s' + Math.floor(se.score / 10) + '">' + se.score + '</span>',
        se.isSamjae ? '삼재' : '-'
      ]);
      lines.push(i === 0 ? '올해 ' + y + '년은 ' + se.label + '(' + koOf(se) + ') 기운으로, ' + sipseongYearLine(se.sipseong) : y + '년 ' + se.label + '(' + koOf(se) + ')년은 ' + sipseongYearLine(se.sipseong));
    }
    var maxSe = null;
    for (var k = 0; k < 10; k++) {
      var s = currentSeun(chart, fromY + k);
      if (!maxSe || s.score > maxSe.score) maxSe = s;
    }
    var h = '';
    h += EASY('앞으로 10년을 한 해씩 점수로 놓았어요. 가장 힘이 실리는 해는 <b>' + maxSe.year + '년</b>이에요. 점수가 높은 해에 승부를 걸고, 낮은 해에는 기초를 다지면 10년의 총합이 달라져요.');
    h += LEAD('앞으로 10년의 흐름을 한 표에 놓았어요. 해마다 바뀌는 기운(세운)은 10년짜리 큰 물길(대운) 위에 부는 바람과 같아요.');
    h += TABLE(['연도', '나이', '그해의 기운', '총운', '비고'], rows);
    h += P('흐름을 요약하면 이래요. ' + lines.slice(0, 5).join(' ') + ' ' + lines.slice(5).join(' '));
    h += P('이 가운데 가장 힘이 실리는 해는 <b>' + maxSe.year + '년 ' + maxSe.label + '년(' + ssLong(maxSe.sipseong) + ')</b>이에요. 그해에 미뤄 둔 결정을 내리고, 큰 지출보다 큰 준비를 시작하기에 좋아요.');
    h += CALLOUT('10년 사용법', '해마다 오는 기운은 바꿀 수 없지만 <b>어느 해에 무엇을 놓을지</b>는 정할 수 있어요. 점수가 높은 해에 승부를 걸고, 낮은 해에 기초를 다지면 10년의 총합이 완전히 달라져요.');
    return H('10년 흐름 한눈에') + h;
  }

  function sipseongYearLine(ss) {
    var map = {
      '비견': '내 힘으로 밀어붙이는 해예요. 동업이나 경쟁이 늘고, 내 몫을 지키는 일이 과제가 돼요.',
      '겁재': '돈이 새기 쉬운 해예요. 큰 지출과 보증을 피하고, 사람 사이의 금전 경계를 분명히 하세요.',
      '식신': '꾸준히 만든 것이 결실로 드러나는 해예요. 건강과 식복이 따르고, 새로 시작하기에 좋아요.',
      '상관': '재능과 말이 밖으로 나오는 해예요. 창작과 개선에는 좋지만, 윗사람과의 언쟁을 조심하세요.',
      '편재': '큰 물이 들어오는 해예요. 뜻밖의 기회와 인연이 오지만, 들어온 만큼 새는 곳도 생겨요.',
      '정재': '실속이 남는 해예요. 계약·정산·저축에 좋고, 성실함이 곧 돈이 돼요.',
      '편관': '압박과 책임이 커지는 해예요. 어려운 일을 맡아 단단해지지만, 건강 관리가 필수예요.',
      '정관': '질서와 인정이 따르는 해예요. 승진·자격·공식 절차에 좋고, 신뢰가 자산이 돼요.',
      '편인': '혼자 깊이 파고드는 해예요. 공부·연구·전문성에 좋지만, 생각이 많아 실행이 늦어지기 쉬워요.',
      '정인': '배움과 도움이 들어오는 해예요. 문서·자격·스승의 인연이 있고, 몸과 마음이 채워져요.'
    };
    return map[ss] || '';
  }

  function sec07(chart, today) {
    var year = 2027;
    var yStem = ((year - 4) % 10 + 10) % 10;
    var rows = [], details = [];
    var monthNames = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
    var bestM = null, worstM = null;
    for (var m = 1; m <= 12; m++) {
      var mp = E.monthPillarFor(year, m);
      var mpLabel = E.STEMS[mp.stem] + E.BRANCHES[mp.branch];
      var score = monthScore(chart, mp, year, m);
      var mss = E.sipseongOf(chart.pillars.day.stem, mp.stem);
      rows.push([monthNames[m - 1], mpLabel, ssEasy(mss), '<span class="score-pill s' + Math.floor(score / 10) + '">' + score + '</span>', monthLine(chart, mp, score)]);
      if (!bestM || score > bestM.score) bestM = { score: score, m: m, mp: mp };
      if (!worstM || score < worstM.score) worstM = { score: score, m: m, mp: mp };
    }
    var h = '';
    h += EASY('2027년 열두 달의 기운을 달마다 한 줄로 정리했어요. 가장 좋은 달은 <b>' + bestM.m + '월</b>, 가장 조심할 달은 <b>' + worstM.m + '월</b>이에요. 좋은 달에 큰 결정을, 조심할 달에 정리를 모으면 돼요.');
    h += LEAD('2027년 정미(丁未)년의 월별 흐름이에요. 달마다 오는 기운(월운)은 절기로 문을 여는 계절의 기운이라, 그달의 절입(節入) 이후부터 다음 절입 전까지를 봐요.');
    h += TABLE(['월', '그달의 글자', '기운', '운세', '한 줄'], rows);
    h += P('가장 좋은 달은 <b>' + bestM.m + '월(' + E.STEMS[bestM.mp.stem] + E.BRANCHES[bestM.mp.branch] + ', ' + bestM.score + '점)</b>이에요. 이달의 기운은 ' + monthLine(chart, bestM.mp, bestM.score) + ' 중요한 결정과 큰 지출은 이 무렵으로 모으세요.');
    h += P('가장 조심할 달은 <b>' + worstM.m + '월(' + E.STEMS[worstM.mp.stem] + E.BRANCHES[worstM.mp.branch] + ', ' + worstM.score + '점)</b>이에요. ' + monthLine(chart, worstM.mp, worstM.score) + ' 이달에는 새 계약보다 기존의 일을 정리하는 편이 안전해요.');
    h += CALLOUT('2027년의 큰 그림', '정미년은 ' + ssLong(E.sipseongOf(chart.pillars.day.stem, yStem)) + '의 해예요. ' + sipseongYearLine(E.sipseongOf(chart.pillars.day.stem, yStem)) + ' 월별 흐름을 보면 봄과 가을에 힘이 실리고, 한여름과 연말에 숨을 고르는 모양이에요.');
    return H('2027년 월별 운세') + h;
  }

  function monthScore(chart, mp, year, m) {
    var base = 58;
    var ss = E.sipseongOf(chart.pillars.day.stem, mp.stem);
    if (['정관', '정재', '식신', '정인'].indexOf(ss) >= 0) base += 9;
    if (['편관', '상관', '겁재'].indexOf(ss) >= 0) base -= 7;
    var se = E.seunOf(chart, year);
    base += (se.score - 58) * 0.4;
    var eb = ELEMS[E.BRANCH_ELEM[mp.branch]];
    if (eb === chart.yongsin.elem) base += 7;
    else if (eb === chart.yongsin.hee) base += 4;
    else if (eb === chart.yongsin.gi) base -= 4;
    var db = chart.pillars.day.branch;
    if (mp.branch === db) base -= 2;
    return Math.max(35, Math.min(95, Math.round(base)));
  }
  function monthLine(chart, mp, score) {
    var ss = E.sipseongOf(chart.pillars.day.stem, mp.stem);
    var base = {
      '비견': '내 일을 밀고 나가기 좋아요. 다만 동업이나 지출은 메모를 남기세요.',
      '겁재': '경쟁과 지출이 늘어나요. 큰 결제는 미루는 편이 좋아요.',
      '식신': '먹고 나누는 복이 있고, 꾸준한 일이 결실을 봐요.',
      '상관': '재주가 드러나지만 말이 실수로 이어지기 쉬워요.',
      '편재': '뜻밖의 기회와 인연이 와요. 조건을 꼭 확인하세요.',
      '정재': '실속이 남고 정산·계약에 좋아요.',
      '편관': '압박이 세지고 일이 몰려요. 건강을 먼저 챙기세요.',
      '정관': '인정과 질서가 따르는 달이에요. 공식 업무에 좋아요.',
      '편인': '생각이 깊어지고 혼자 있는 시간이 늘어요.',
      '정인': '도움과 배움이 들어오는 달이에요. 쉬어 가기 좋아요.'
    }[ss];
    return base;
  }

  function sec08(chart) {
    var g = chart.gyeokguk;
    var caps = {
      '정관격': '아주 큰', '편관격': '큰', '정재격': '단단한', '편재격': '큰', '식신격': '든든한', '상관격': '큰',
      '정인격': '든든한', '편인격': '깊은', '건록격': '단단한', '양인격': '날카로운'
    }[g.name] || '든든한';
    var h = '';
    h += EASY('타고난 성향과 그릇(격국)은 "내 재능이 어디로 쓰일 때 가장 커지는가"를 알려 줘요. 이 사주는 <b>' + (g.easy || g.name) + '</b>이고, 그릇이 <b>' + caps + '</b> 편이에요.');
    h += LEAD('격국(格局)은 사주의 <b>그릇</b>이에요. 태어난 달의 기운 가운데 밖으로 드러난 글자를 기준으로 정하고, 큰 재능이 어디로 쓰이는지를 말해 줘요.');
    h += P('이 사주는 월지 <b>' + B[g.monthBranch] + '</b>의 기운 가운데 <b>' + S[g.stem] + '</b>이 중심을 이뤄 <b>' + g.name + '</b>을 이뤘어요' + (g.level ? '(' + g.level + ' 투출)' : '') + '. ' + g.desc);
    h += P('그릇의 결을 보면 <b>' + caps + ' 그릇</b>이에요. 이 그릇은 ' + ({
      '정관격': '조직과 제도 안에서 오래 쌓아 올릴 때 가장 크게 열려요. 반대로 틀 밖으로 나가면 힘을 쓰기 어려워요.',
      '편관격': '난이도 높은 현장과 위기 상황에서 커져요. 편한 자리에 오래 있으면 오히려 답답해져요.',
      '정재격': '한 우물을 파서 쌓을 때 가장 안정적으로 커져요. 급하게 크게 벌이려 하면 그릇이 깨져요.',
      '편재격': '판을 키우고 사람을 모을 때 커져요. 다만 관리가 없으면 물이 새듯 돈이 빠져나가요.',
      '식신격': '무언가를 꾸준히 만들어 내는 일에서 커져요. 결과물이 곧 명예가 돼요.',
      '상관격': '기존의 틀을 깨는 기술과 창작에서 커져요. 규범을 존중하는 절제가 함께 가야 오래가요.',
      '정인격': '배움과 자격, 문서에서 커져요. 공부를 멈추면 그릇도 멈춰요.',
      '편인격': '전문성과 특별한 기술에서 커져요. 남다른 우물을 파되 고립되지 않아야 해요.',
      '건록격': '내 이름으로 서는 일에서 커져요. 조직에 묶이면 힘을 다 쓰지 못해요.',
      '양인격': '칼을 쓰는 전문 영역에서 커져요. 규율 있는 조직이 칼집이 되어 줘요.'
    }[g.name] || ''));
    h += P('그릇은 변하지 않지만, 그릇에 무엇을 담는지는 10년 흐름과 선택이 정해요. ' + (chart.strength.label === '신강' ? '이 사주는 그릇에 담을 힘이 넘치는 편이라, 담을 것을 고르는 눈이 곧 운의 크기예요.' : '이 사주는 그릇이 크고 힘이 여린 편이라, 담을 것을 줄이고 확실한 것부터 채우는 편이 좋아요.'));
    return H('타고난 성향과 그릇(격국)') + h;
  }

  function sec09(chart) {
    var j = chart.johu;
    var ys = chart.yongsin;
    var h = '';
    var needWord = j.need === '화' ? '따뜻한 기운(火)' : j.need === '수' ? '서늘한 그늘과 물기(水)' : j.need ? j.need + '(' + E.ELEM_HAN[j.need] + ')' : '';
    h += EASY('사주의 온도(조후)는 몸과 마음이 어느 계절에 놓여 있는지를 뜻해요. 이 사주는 <b>' + JOHU_EASY[j.temp] + '(' + j.temp + ')</b>이라 ' + (j.need ? josa(needWord, '을/를') + ' 곁에 두면 훨씬 편안해져요.' : '계절의 변화에 몸이 잘 적응하는 편이에요.'));
    h += LEAD('조후(調候)는 사주의 <b>온도감</b>이에요. 태어난 달의 계절과 오행의 차고 뜨거움을 보고, 이 사주가 데워져야 하는지 식혀야 하는지 봐요.');
    h += P('이 사주는 <b>' + JOHU_EASY[j.temp] + '(' + j.temp + ')</b>이에요. ' + j.desc);
    h += P('열기를 세어 보면 화(火)의 기운이 ' + chart.elements.score['화'].toFixed(1) + ', 수(水)의 기운이 ' + chart.elements.score['수'].toFixed(1) + '이에요. ' +
      (chart.elements.score['화'] > chart.elements.score['수'] + 0.8 ? '불이 물보다 많아 사주가 건조한 편이에요. 물기(水)를 가까이하는 것이 곧 건강과 운의 균형이에요.' :
        chart.elements.score['수'] > chart.elements.score['화'] + 0.8 ? '물이 불보다 많아 사주가 차가운 편이에요. 온기(火)와 사람의 온도가 이 사주를 살려요.' :
          '불과 물의 양이 비슷해 극단으로 치우치지는 않았어요. 위에 적은 계절의 온도가 이 사주의 기본 결이에요.'));
    if (j.need) {
      h += CALLOUT('온도를 맞추는 법', '이 사주에는 <b>' + j.need + '(' + E.ELEM_HAN[j.need] + ')</b>의 기운을 곁에 두면 좋아요. 나를 살리는 ' + ys.elem + ' 기운과 함께 쓰이면 훨씬 편안해져요. ' +
        (j.need === '화' ? '햇빛, 따뜻한 음식, 사람이 모이는 자리, 남쪽 방향이 도움이 돼요.' : j.need === '수' ? '물을 자주 마시고, 밤의 고요함과 음악, 북쪽 방향이 도움이 돼요.' : ''));
    }
    h += P('조후는 "지금 내 몸이 어떤 계절에 있는가"를 알려 줘요. 같은 사주라도 겨울에 태어난 사람과 여름에 태어난 사람은 같은 일에 다르게 반응해요. 이 온도를 알면, 어떤 환경에서 힘이 나고 어떤 환경에서 지치는지 스스로 알 수 있어요.');
    return H('내 사주의 온도감(조후)') + h;
  }

  function sipseongStatus(chart, name) {
    var c = sipseongCounts(chart);
    return c[name] || 0;
  }
  function hasSipseong(chart, name) { return sipseongStatus(chart, name) > 0; }

  function sec10(chart, today) {
    var c = sipseongCounts(chart);
    var jae = (c['편재'] || 0) + (c['정재'] || 0);
    var bi = (c['비견'] || 0) + (c['겁재'] || 0);
    var sik = (c['식신'] || 0) + (c['상관'] || 0);
    var cur = currentSeun(chart, today.y);
    var jaeEasy = jae >= 2 ? '재물의 기운이 <b>' + jae + '개</b>로 기회가 여러 번 오는 편이고, ' : jae === 1 ? '재물의 기운이 <b>1개</b>로 또렷해 한 길에서 모으는 편이고, ' : '재물의 기운이 사주에 드러나지 않아 기술과 전문성으로 버는 편이고, ';
    var h = '';
    h += EASY('돈은 "버는 손"과 "담는 그릇"이 함께 있어야 모여요. ' + jaeEasy +
      '<b>' + (bi >= 3 ? '사람과의 약속·보증' : '충동적인 지출과 잦은 소액 결제') + '</b>에서 돈이 새기 쉬워요.');
    h += LEAD('재물운은 <b>재물의 기운(재성)</b>과 <b>표현·생산의 기운(식상)</b>, 그리고 내 힘을 함께 봐요. 돈을 담을 그릇과 돈을 만드는 손이 모두 있어야 오래가요.');
    h += P('이 사주에는 재물의 기운이 <b>' + jae + '개</b>, 표현·생산의 기운이 <b>' + sik + '개</b>, 나와 같은 기운이 <b>' + bi + '개</b> 있어요. ' +
      (jae >= 2 ? '재물의 기운이 여럿이라 돈을 보는 눈과 만들 기회가 여러 번 와요. 다만 재물이 많다는 것은 들어오는 만큼 나가는 곳도 많다는 뜻이에요.' :
        jae === 1 ? '재물의 기운이 하나로 또렷해요. 크게 벌기보다 한 길에서 꾸준히 모으는 방식이 체질에 맞아요.' :
          '재물의 기운이 사주에 드러나지 않았어요. 돈은 "벌어서 모으는 것"보다 "만들어서 남기는 것"에 가깝고, 기술과 전문성이 곧 재산이 돼요.') +
      ' ' + (sik >= 2 ? '표현·생산의 기운이 넉넉해 만들고 표현하는 힘으로 돈을 불러요.' : '표현·생산의 기운이 많지 않아 결과물을 내는 데 시간이 걸리지만, 한번 만들면 오래가요.'));
    h += P('내 힘이 ' + strengthWord(chart) + '이므로 ' + (chart.strength.label === '신강' ? '돈을 감당할 그릇은 충분해요. 문제는 버는 속도보다 관리예요. 돈을 <b>한 곳에 모으는 계좌</b> 하나를 정해 두면 새는 물이 크게 줄어요.' : '돈을 감당하는 힘이 아직 얇아요. 큰 판보다 작은 확실한 것부터 쌓고, 빚을 내는 확장은 피하는 편이 좋아요.'));
    h += P('올해(' + today.y + '년 ' + cur.label + ')는 ' + sipseongYearLine(cur.sipseong) + ' ' + (['편재', '정재'].indexOf(cur.sipseong) >= 0 ? '특히 돈의 움직임이 큰 해이니, 들어오는 것과 나가는 것을 달 단위로 확인하세요.' : '돈은 큰 변화보다 관리의 해로 보면 돼요.'));
    var best = chart.daewoon.list.filter(function (d) { return ['정재', '편재', '식신'].indexOf(d.sipseong) >= 0 && d.startAge >= 20 && d.startAge <= 70; }).slice(0, 3);
    if (best.length) h += P('살아가며 돈이 크게 움직이는 10년 흐름은 ' + best.map(function (d) { return '<b>' + d.startAge + '~' + d.endAge + '세 ' + d.label + '(' + ssEasy(d.sipseong) + ')</b>'; }).join(', ') + '이에요. 이 구간에 재산의 뼈대를 세워 두면 이후가 편안해요.');
    else h += P('이 사주는 돈이 크게 몰리는 10년이 따로 있기보다, <b>해마다 오는 기운을 보며 꾸준히 관리할 때</b> 모이는 구조예요. 큰 한 방을 기다리기보다 새는 곳을 막는 쪽이 빨라요.');
    h += CALLOUT('돈이 드나드는 길', '이 사주에서 돈이 새는 곳은 <b>' + (bi >= 3 ? '사람과의 약속, 보증, 함께하는 사업' : '충동적인 지출과 관리되지 않는 구독·소액 결제') + '</b>이에요. 돈이 들어오는 곳은 <b>' + (sik >= 1 ? '직접 만든 결과물과 전문성' : '맡은 일의 신뢰와 오래된 인연') + '</b>이에요.');
    return H('재물운') + h;
  }

  function sec11(chart, today) {
    var c = sipseongCounts(chart);
    var gwan = (c['편관'] || 0) + (c['정관'] || 0);
    var sik = (c['식신'] || 0) + (c['상관'] || 0);
    var in_ = (c['편인'] || 0) + (c['정인'] || 0);
    var h = '';
    h += EASY('이 사주는 <b>' + professionLine(chart) + '</b> 쪽 일에서 힘이 나요. 설명보다 결과물로 말하는 사람이라, 그게 통하는 곳에 남으면 돼요.');
    h += LEAD('직업운은 <b>타고난 그릇(격국)</b>과 <b>직장·표현·배움의 기운</b>이 어떻게 섞여 있는지로 봐요. 무슨 일을 해서 먹고사는가, 그리고 어디에서 인정받는가를 함께 살펴요.');
    h += P('이 사주는 ' + (chart.gyeokguk.easy || gyeokName(chart)) + '(' + gyeokName(chart) + ')이고, 직장·책임의 기운이 ' + gwan + '개 · 표현·생산의 기운이 ' + sik + '개 · 배움의 기운이 ' + in_ + '개 있어요. ' +
      (gwan === 0 ? '직장·책임의 기운이 사주에 없어서 "조직이 정해 준 자리"보다 "내가 만든 자리"에서 힘이 나요. 직함보다 실력으로 인정받는 구조예요.' :
        gwan >= 2 ? '직장·책임의 기운이 여럿이라 조직과 책임의 자리가 잘 어울려요. 다만 너무 많으면 스스로를 옥죄어 판단이 늦어져요.' :
          '직장·책임의 기운이 하나로 또렷해서, 한 조직에서 신뢰를 쌓는 방식이 잘 맞아요.') +
      ' ' + (sik >= 1 ? '표현·생산의 기운이 있어서 손으로 만들고 고치는 일, 기술과 결과물에서 두각을 나타내요.' : '표현·생산의 기운이 적어서 몸으로 만드는 일보다 판단하고 관리하는 일에 적합해요.'));
    h += P('적성의 결을 따라가면 <b>' + professionLine(chart) + '</b> 쪽이 가장 잘 맞아요. ' + (in_ >= 1 ? '배움의 기운이 있어서 자격과 전문 지식을 쌓는 데 유리하고, 배운 것을 문서로 남기는 능력이 있어요.' : '배움의 기운이 얇아서 이론보다 현장에서 배우는 속도가 빨라요.'));
    h += P('직장과 사업 사이에서는 ' + (chart.strength.label === '신강' && gwan === 0 ? '<b>내 이름을 걸 수 있는 일</b>이 유리해요. 조직에 오래 묶이면 힘이 남아 돌아 스스로를 소진해요.' : '<b>안정된 조직이나 오래된 거래처</b> 안에서 실력을 쌓는 편이 유리해요.') + ' 다만 한 직장에 오래 있되, 같은 일만 반복하지는 마세요. ' + (gwan === 0 ? '직장의 기운이 없는 사주는 내 기준을 스스로 세워야 성장해요.' : ''));
    var best = chart.daewoon.list.filter(function (d) { return ['정관', '편관', '정인', '식신'].indexOf(d.sipseong) >= 0 && d.startAge >= 20 && d.startAge <= 70; }).slice(0, 3);
    if (best.length) h += P('일하면서 크게 도약하는 10년 흐름은 ' + best.map(function (d) { return '<b>' + d.startAge + '~' + d.endAge + '세 ' + d.label + '(' + koOf(d) + ') · ' + ssEasy(d.sipseong) + '</b>'; }).join(', ') + '이에요. 이 시기에 직책이나 전문 영역이 한 단계 올라가요.');
    h += CALLOUT('일하는 태도', '이 사주는 <b>설명보다 결과물</b>로 말하는 사람이에요. 그 방식이 통하는 곳에 남고, 말로만 평가하는 곳에는 오래 머물지 마세요.');
    return H('직업운') + h;
  }

  function professionLine(chart) {
    var c = sipseongCounts(chart);
    var list = [];
    if ((c['정관'] || 0) + (c['편관'] || 0) > 0) list.push('조직·관리·공공');
    if ((c['식신'] || 0) + (c['상관'] || 0) > 0) list.push('기술·제조·엔지니어링');
    if ((c['편재'] || 0) + (c['정재'] || 0) > 0) list.push('영업·사업·자산관리');
    if ((c['정인'] || 0) + (c['편인'] || 0) > 0) list.push('교육·자격·연구');
    if (!list.length) list.push('전문 기술과 자립');
    return list.join(' · ');
  }

  function sec12(chart, today) {
    var db = chart.pillars.day.branch;
    var dbElem = ELEMS[E.BRANCH_ELEM[db]];
    var c = sipseongCounts(chart);
    var partnerDesc = {
      '자': '차분하고 생각이 깊은 사람', '축': '성실하고 현실적인 사람', '인': '추진력 있고 곧은 사람',
      '묘': '부드럽고 감성적인 사람', '진': '포부가 크고 부지런한 사람', '사': '총명하고 말이 빠른 사람',
      '오': '밝고 화통한 사람', '미': '정 많고 배려 깊은 사람', '신': '재치 있고 행동이 빠른 사람',
      '유': '단정하고 기준이 분명한 사람', '술': '의리 있고 책임감 강한 사람', '해': '넓고 여유 있는 사람'
    };
    var seasons = { '봄': ['인', '묘', '진'], '여름': ['사', '오', '미'], '가을': ['신', '유', '술'], '겨울': ['해', '자', '축'] };
    var sec = '봄';
    Object.keys(seasons).forEach(function (k) { if (seasons[k].indexOf(E.BRANCH_KO[db]) >= 0) sec = k; });
    var seasonLabel = { '봄': '봄(2~4월)', '여름': '여름(5~7월)', '가을': '가을(8~10월)', '겨울': '겨울(11~1월)' }[sec];
    var h = '';
    h += EASY('인연은 "배우자 자리(일지)" 한 칸을 보고 읽어요. 이 사주에는 <b>' + (partnerDesc[E.BRANCH_KO[db]] || '무난한 사람') + '</b>이 들어오고, <b>' + seasonLabel + '</b> 같은 때 인연이 잘 붙어요.');
    h += LEAD('애정운은 <b>배우자 자리(일지)</b>와 돈·직장의 기운 배치로 봐요. 어떤 사람에게 끌리고, 어떤 관계에서 오래 가는지를 살펴요.');
    h += P('일지 <b>' + josa(B[db], '은/는') + ' 배우자가 들어오는 자리이고, ' + dbElem + '의 기운이 앉아 있어요. ' +
      (dbElem === chart.yongsin.elem ? '배우자가 이 사주에 꼭 필요한 기운을 가져다줘요. 인연이 곧 운을 여는 드문 배치예요.' :
        dbElem === chart.yongsin.hee ? '배우자가 힘을 보태 주는 자리예요. 함께 있을 때 일이 풀려요.' :
          dbElem === chart.yongsin.gi ? '가까운 사이일수록 서운함이 쌓이기 쉬워요. 애정이 있어도 말로 확인하는 습관이 필요해요.' :
            '큰 굴곡 없이 오래 가는 인연이 들어오는 자리예요.'));
    h += P('배우자 자리와 그릇을 함께 보면 인연의 결은 <b>' + (partnerDesc[E.BRANCH_KO[db]] || '무난한 사람') + '</b> 쪽이에요. ' +
      (c['정재'] || c['정관'] ? '한 사람과 오래 가는 힘이 있는 인연이 들어와요.' : '인연이 여러 번 스치거나, 늦게 깊어질 수 있어요.') +
      (chart.strength.label === '신강' ? ' 이 사주는 기운이 강해 상대에게 기대기보다 이끄는 쪽이에요. 그 힘이 상대를 누르지 않도록 주의하세요.' : ' 이 사주는 기운이 여려 상대에게 기대는 마음이 커요. 혼자 서는 시간도 필요해요.'));
    h += P('인연이 특히 잘 붙는 때는 <b>' + seasonLabel + '</b>과, 배우자 자리와 서로 끌어당기는 해예요. ' + (chart.timeKnown ? '' : '태어난 시각을 모르므로 자녀·가정의 세부는 단정하지 않았어요.'));
    h += P('관계에서 반복되는 결을 하나 짚자면, ' + (c['겁재'] || c['비견'] ? '가까운 사람에게 먼저 다가가고 싶은 마음이 크지만, 그 마음이 상대에게는 부담으로 닿을 수 있어요. 한 걸음 물러서서 기다리는 연습이 관계를 오래 만들어요.' : '혼자 해결하려는 습관이 관계의 거리를 만들어요. 작은 서운함을 그때그때 말하는 것이 오히려 가까워지는 길이에요.'));
    h += CALLOUT('인연의 원칙', '이 사주에 맞는 인연은 <b>나를 편하게 해 주는 사람</b>이에요. 자극과 설렘보다, 말이 통하고 함께 있으면 몸이 편한 사람이 오래가요.');
    return H('애정운') + h;
  }

  function sec13(chart, today) {
    var ps = chart.pillars;
    var c = sipseongCounts(chart);
    var sik = (c['식신'] || 0) + (c['상관'] || 0);
    var h = '';
    h += EASY('자식 인연은 "내가 낳아 기르는 힘(식상)"으로 봐요. 이 사주는 그 힘이 <b>' + sik + '개</b>로 ' +
      (sik >= 2 ? '자식을 향한 마음이 깊고 기르는 일에 정성을 다하는 편이에요.' : sik === 1 ? '자식 인연이 또렷하게 하나 있어, 적은 수만큼 정도 깊어요.' : '자식보다 다른 방식으로 무엇을 길러 내는 삶일 수 있어요.'));
    h += LEAD('가족·자식운은 <b>시주(時柱)</b>와 <b>표현·생산의 기운(식상)</b>으로 봐요. 자식은 나를 이어 가는 기운이고, 식상은 내가 낳아 기르는 힘 그 자체예요.');
    h += P('이 사주에는 표현·생산의 기운이 <b>' + sik + '개</b> 있어요. ' +
      (sik >= 2 ? '자식을 향한 마음이 깊고, 기르는 일에 정성을 다하는 편이에요. 다만 자식의 인생까지 대신 설계하려는 마음이 생기기 쉬우니, 돕되 결정은 맡기세요.' :
        sik === 1 ? '자식 인연이 또렷하게 하나 있어요. 적은 수일수록 오히려 정도 깊고 책임이 각별해요.' :
          '표현·생산의 기운이 사주에 드러나지 않아서 자식 인연이 늦거나, 자식보다 다른 방식으로 무엇을 길러 내는 삶일 수 있어요. 후배·제자·만든 결과물이 자식의 자리를 대신해요.'));
    if (ps.hour) {
      h += P('시주 <b>' + pillarStr(ps.hour) + '</b>는 자식과 말년의 결실을 뜻해요. 아래 글자 ' + B[ps.hour.branch] + '의 기운이 ' + josa(ELEM_TRAIT[ELEMS[E.BRANCH_ELEM[ps.hour.branch]]].key, '을/를') + ' 품고 있어서, 자식은 ' +
        (['정관', '정인', '정재'].indexOf(E.sipseongOf(ps.day.stem, ps.hour.stem)) >= 0 ? '차분하고 반듯한 결로 자라요. 부모의 기대와 아이의 속도가 크게 어긋나지 않아요.' : '부모와 다른 결로 자라며, 그 다름이 오히려 이 가문의 새로움이 돼요.'));
    } else {
      h += P('태어난 시각을 몰라 시주는 비워 두었어요. 자식의 결은 <b>표현·생산의 기운이 어떤 오행인지</b>로 대신 읽어요. 이 사주의 그 기운은 ' + ELEMS[E.STEM_ELEM[(E.STEM_ELEM[ps.day.stem] + 1) % 5]] + '이라서, 자식은 ' + ELEM_TRAIT[ELEMS[E.STEM_ELEM[(E.STEM_ELEM[ps.day.stem] + 1) % 5]]].key + '의 성향을 띠어요. 시각을 알면 더 선명해져요.');
    }
    var famHap = chart.relations.hap.length;
    var famChung = chart.relations.chung.length;
    h += P('가족 사이의 기운을 보면 ' + (famHap ? '서로 끌어당기는 합이 ' + famHap + '개 있어서 가족 간의 인연이 서로를 묶어 줘요. ' : '') + (famChung ? '부딪히는 충이 ' + famChung + '개 있어서 세대 간의 부딪힘이 있을 수 있어요. 말의 온도가 가족의 온도를 바꿔요.' : '큰 충이 없어서 가족 간의 마찰이 적은 편이에요.'));
    h += CALLOUT('가족의 과제', '이 사주는 <b>돌보는 역할</b>을 자연스럽게 맡아요. 하지만 돌보는 사람이 먼저 지치면 가족 전체가 흔들려요. 먼저 내 몸과 마음을 챙기는 것이 이로워요.');
    return H('가족·자식운') + h;
  }

  function sec14(chart, today) {
    var pct = chart.elements.pct;
    var weak = weakElems(chart);
    var strong = [];
    ELEMS.forEach(function (e) { if (pct[e] > 30) strong.push(e); });
    var dom = domElem(chart), low = lowElem(chart);
    var h = '';
    h += EASY('사주에서 넘치는 기운은 몸의 어디가 과로하기 쉬운지, 모자란 기운은 어디를 챙겨야 하는지 알려 줘요. 이 사주는 ' + josa(dom, '이/가') + ' 가장 많고 ' + josa(low, '이/가') + ' 가장 적어서, ' + josa(ELEM_TRAIT[dom].body, '을/를') + ' 아끼고 ' + josa(ELEM_TRAIT[low].body, '을/를') + ' 챙기면 좋아요.');
    h += LEAD('건강운은 오행의 <b>넘침과 모자람</b>을 몸의 장부에 대입해 봐요. 사주에서 비어 있는 곳은 그만큼 관리가 필요한 곳이에요.');
    h += P('이 사주의 기운은 ' + elemLine(chart) + '이에요. ' + (strong.length ? strong.map(function (e) { return josa(e, '이/가') + ' ' + pct[e] + '%로 두터워서 ' + ELEM_TRAIT[e].body + ' 쪽이 과로하기 쉬워요.'; }).join(' ') : '') + ' ' +
      (weak.length ? weak.map(function (e) { return josa(e, '이/가') + ' ' + pct[e] + '%로 옅어서 ' + ELEM_TRAIT[e].body + '의 기운이 약해요. 이곳이 평생의 관리 포인트예요.'; }).join(' ') : '오행이 고르게 갖추어져 큰 결핍은 없어요. 다만 생활 리듬이 무너지면 어느 곳이든 먼저 신호를 보내요.'));
    h += P('특히 ' + josa(strong[0] || dom, '이/가') + ' 강한 사주는 ' + ELEM_TRAIT[strong[0] || dom].excess + ' ' + (weak.length ? '반대로 ' + weak.map(function (w) { return josa(w, '이/가') + ' ' + ELEM_TRAIT[w].lack; }).join(' ') : ''));
    h += P('생활로 옮기면 이래요. ' + healthTips(chart).join(' '));
    var se = currentSeun(chart, today.y);
    h += P('올해(' + today.y + '년)는 ' + ssEasy(se.sipseong) + '의 기운이 도는 해로, ' + (['편관', '상관', '겁재'].indexOf(se.sipseong) >= 0 ? '긴장과 소모가 큰 편이에요. 잠의 시간을 먼저 지키세요.' : '몸이 회복되는 편이에요. 미뤄 둔 검진을 이 해에 받아 두면 좋아요.'));
    h += CALLOUT('건강의 원칙', '이 사주는 <b>쉬는 법을 배우는 것</b>이 최고의 보약이에요. 몸이 보내는 신호를 "괜찮다"고 넘기지 마세요.');
    return H('건강운') + h;
  }

  function healthTips(chart) {
    var tips = [];
    var pct = chart.elements.pct, ys = chart.yongsin;
    if (pct['토'] > 30) tips.push('소화기와 허리 — 식사 시간을 일정하게 하고, 오래 앉아 있으면 한 시간마다 일어나 걸으세요.');
    if (pct['화'] > 25) tips.push('심장과 혈압 — 짠 음식과 늦은 카페인을 줄이고, 화가 나면 숨을 길게 내쉬세요.');
    if (pct['수'] > 25) tips.push('신장과 방광 — 물을 나눠 마시고, 밤에 찬 기운을 피하세요.');
    if (pct['금'] > 25) tips.push('폐와 피부 — 건조한 환경을 피하고, 가벼운 유산소로 폐를 열어 주세요.');
    if (pct['목'] > 25) tips.push('간과 눈 — 술과 야식을 줄이고, 눈을 자주 쉬게 하세요.');
    if (pct['목'] < 8) tips.push('간·담·힘줄이 약한 편이에요 — 스트레칭과 산책을 매일 십 분, 초록 잎을 자주 보세요.');
    if (pct['수'] < 8) tips.push('신장·방광이 옅은 편이에요 — 물을 자주 마시고 밤늦게까지 깨어 있지 마세요.');
    if (pct['화'] < 8) tips.push('심혈관의 열이 부족해요 — 따뜻한 음식과 햇빛, 가벼운 유산소가 약이 돼요.');
    if (pct['금'] < 8) tips.push('폐와 피부가 옅은 편이에요 — 호흡을 깊게, 환기를 자주 하세요.');
    if (pct['토'] < 8) tips.push('위장이 약한 편이에요 — 끼니를 거르지 말고 따뜻한 밥을 먼저 챙기세요.');
    tips.push(ys.elem + '의 기운을 보태는 생활 — ' + E.ELEM_COLOR[ys.elem] + ' 계열을 곁에 두고, ' + E.ELEM_DIR[ys.elem] + ' 방향으로 자주 걷는 것이 좋아요.');
    return tips;
  }

  function sec15(chart, today) {
    var c = sipseongCounts(chart);
    var in_ = (c['정인'] || 0) + (c['편인'] || 0);
    var sik = (c['식신'] || 0) + (c['상관'] || 0);
    var munchang = chart.sinsal.some(function (s) { return s.name === '문창귀인'; });
    var h = '';
    h += EASY(munchang ? '글과 말의 재능을 뜻하는 <b>문창귀인</b>이 있고, 배움의 기운도 있어서 시험장에서 평소 실력이 잘 나오는 배치예요.' :
      '공부운은 "받아들이고 붙드는 힘(인성)"으로 봐요. ' +
      (in_ >= 2 ? '이 사주는 그 힘이 <b>' + in_ + '개</b>로 넉넉해서 공부한 것이 오래 남는 편이에요.' : in_ === 1 ? '이 사주는 그 힘이 <b>1개</b>로 배움의 문이 하나 열려 있어요. 그 문을 통과할 때 집중력이 크게 올라가요.' : '이 사주는 그 힘이 드러나지 않아 책보다 손으로 익히는 방식이 빠른 편이에요.'));
    h += LEAD('학업·시험운은 <b>배움의 기운(인성)</b>과 <b>문창귀인</b>, 그리고 그 시기의 10년 흐름으로 봐요. 배움을 받아들이고 붙드는 힘의 문제예요.');
    h += P(in_ === 0 ? '이 사주에는 배움의 기운이 드러나 있지 않아요. 책으로 배우는 방식보다 손으로 익히는 방식이 빠른 편이라, 학위보다 자격과 실기가 이 사주의 길이에요.' : '이 사주는 배움의 기운이 <b>' + in_ + '개</b>예요. ' +
      (in_ >= 2 ? '받아들이고 기억하는 힘이 좋아서 공부한 것이 오래 남아요. 다만 생각이 많아 시험장에서 망설이기 쉬우니, 답을 고르는 시간을 미리 정해 두세요.' :
        '배움의 문이 하나 열려 있어요. 그 문을 통과할 때 집중력이 크게 올라가요.'));
    h += P((munchang ? '문창귀인이 있어서 글과 말, 문서의 재능이 있어요. 시험이나 면접에서 평소보다 실력이 잘 나오는 배치예요. ' : '') +
      '표현·생산의 기운이 ' + sik + '개로 ' + (sik >= 1 ? '이해한 것을 내 말로 바꾸는 힘이 있어서 설명과 발표에서 강해요.' : '조용히 익히고 정리하는 방식이 맞아요.'));
    var examYears = [];
    for (var y = today.y; y <= today.y + 8; y++) {
      var se = E.seunOf(chart, y);
      if (['정인', '편인', '정관', '식신'].indexOf(se.sipseong) >= 0 && se.score >= 62) examYears.push(y + '년(' + ssEasy(se.sipseong) + ')');
    }
    if (examYears.length) h += P('앞으로 시험·자격·면접에 기운이 실리는 해는 <b>' + examYears.slice(0, 3).join(', ') + '</b>이에요. 준비를 이 해에 맞춰 두면 결과가 따라요.');
    h += P('공부 방식으로는 ' + (in_ >= 1 ? '한 번에 오래 하는 것보다 매일 같은 시간에 짧게 반복하는 편이 맞아요. 이해한 것을 글로 정리하면 기억이 두 배로 남아요.' : '이론을 먼저 읽기보다 실제로 해 보면서 익히는 편이 빨라요. 손으로 쓰고 만들어 보세요.'));
    h += CALLOUT('시험의 기술', '이 사주는 <b>아는 것을 다 쓰지 못해</b> 손해를 보기 쉬워요. 답안을 끝까지 쓰는 연습, 시간 배분 연습이 실력을 그대로 점수로 바꿔요.');
    return H('학업·시험운') + h;
  }

  function sec16(chart) {
    var ps = chart.pillars;
    var rows = [];
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      var p = ps[k];
      if (!p) { rows.push([E.PILLAR_LABEL[k], '—', '—', '—']); return; }
      rows.push([E.PILLAR_LABEL[k], S[p.stem] + B[p.branch], ssLong(chart.sipseong[k].stem === '일간' ? '비견' : chart.sipseong[k].stem), ssLong(chart.sipseong[k].branch)]);
    });
    var c = sipseongCounts(chart);
    var order = topOf(c);
    var active = order.filter(function (k) { return c[k] > 0; });
    var missing = order.filter(function (k) { return c[k] === 0; });
    var h = '';
    var activeNames = active.slice(0, 3).map(ssEasy).join(' · ');
    var missNames = missing.map(ssEasy).join(' · ');
    h += EASY('십성은 나를 설명하는 열 가지 기운이에요. 어느 것이 많은지가 "내가 어디에 힘을 쓰는 사람인지"를 보여 줘요. 이 사주는 <b>' + activeNames + '</b>' + particle(activeNames, '이/가') + ' 많고, ' + (missing.length ? '<b>' + missNames + '</b>' + particle(missNames, '이/가') + ' 비어 있어요.' : '모든 기운이 하나씩은 자리하고 있어요.'));
    h += LEAD('십성(十星)은 나(일간)와 다른 글자의 관계를 열 가지로 나눈 이름이에요. 같은 사주라도 어느 기운이 많은지에 따라 인생의 힘이 쓰이는 방향이 달라져요.');
    h += TABLE(['기둥', '간지', '위 글자의 기운', '아래 글자의 기운'], rows);
    h += P('이 사주의 십성 분포는 ' + active.map(function (k) { return ssEasy(k) + ' ' + c[k]; }).join(' · ') + '이에요.');
    h += P(active.slice(0, 4).map(function (k) {
      return '<b>' + ssLong(k) + '</b> — ' + SIPSUNG_TEXT[k] + (c[k] >= 2 ? ' 이 사주에는 ' + c[k] + '개로 강하게 자리해, 삶의 중심 줄기가 돼요.' : '');
    }).join('<br>'));
    if (missing.length) h += P('반대로 <b>' + missing.map(ssLong).join(' · ') + '</b>' + '이 사주에는 드러나지 않았어요. 없는 것이 곧 약점은 아니지만, 그 영역은 스스로 의식해서 채워야 해요. ' + missing.map(function (k) { return k + '의 부재는 ' + ({ '비견': '혼자 서는 연습', '겁재': '경쟁에서 이기는 연습', '식신': '꾸준히 만드는 습관', '상관': '재능을 밖으로 꺼내는 용기', '편재': '큰 기회를 잡는 과감함', '정재': '돈을 관리하는 규칙', '편관': '압박을 견디는 훈련', '정관': '규칙과 신뢰의 습관', '편인': '혼자 파고드는 몰입', '정인': '배움과 자격' }[k] || '') + '이 필요하다는 뜻이에요.'; }).join(' '));
    h += P('십성은 좋고 나쁨이 아니라 <b>쓰임</b>이에요. 강한 기운은 그 사람의 무기이고, 약한 기운은 보완의 과제예요. 무기를 먼저 세우고 과제를 하나씩 채우면 사주의 균형이 잡혀요.');
    return H('십성 — 나를 설명하는 10가지 기운') + h;
  }

  function sec17(chart) {
    var ys = chart.yongsin, j = chart.johu;
    var e = ys.elem;
    var h = '';
    h += EASY('나를 살리는 기운(용신)은 <b>' + e + '(' + E.ELEM_HAN[e] + ')</b>이에요. ' + YONG_ACTION[e] + ', ' + YONG_PLACE[e] + '에서 힘이 나고, 색·방위·습관으로 이 기운을 곁에 두면 같은 노력으로 더 좋은 결과가 나와요.');
    h += LEAD('용신(用神)은 이 사주가 <b>힘을 얻는 방향</b>이에요. 같은 노력이라도 어느 쪽으로 쓰느냐에 따라 결과가 두 배가 돼요.');
    h += P('이 사주의 용신은 <b>' + e + '(' + E.ELEM_HAN[e] + ')</b>, 도움을 주는 기운(희신)은 <b>' + ys.hee + '</b>, 조심할 기운(기신)은 <b>' + ys.gi + '</b>이에요. ' + ys.reason + '.');
    h += P('쉽게 말해 이 사주는 ' + YONG_ACTION[e] + '에서 힘을 얻어요. ' + (j.need && j.need !== e ? '여기에 ' + j.need + '의 기운을 조금 더하면 훨씬 편안해져요.' : ''));
    h += '<div class="rep-grid2">' +
      '<div class="rep-mini"><span>색</span><b>' + E.ELEM_COLOR[e] + '</b></div>' +
      '<div class="rep-mini"><span>방위</span><b>' + E.ELEM_DIR[e] + '</b></div>' +
      '<div class="rep-mini"><span>숫자</span><b>' + ({ '목': '3', '화': '2', '토': '5', '금': '4', '수': '1' }[e]) + '</b></div>' +
      '<div class="rep-mini"><span>계절</span><b>' + ({ '목': '봄', '화': '여름', '토': '환절기', '금': '가을', '수': '겨울' }[e]) + '</b></div>' +
      '</div>';
    h += P('기운을 보태는 실제 방법을 세 가지로 정리했어요.');
    h += UL([
      '환경 — ' + E.ELEM_DIR[e] + ' 방향에 가까운 자리에 책상이나 침대를 두고, ' + E.ELEM_COLOR[e] + ' 계열의 물건을 곁에 두세요. 방의 ' + E.ELEM_DIR[e] + ' 자리를 밝게 유지하는 것만으로도 기운이 달라져요.',
      '생활 — ' + ({
        '목': '아침 산책, 식물 기르기, 새로 배우는 습관 하나. 몸을 늘리고 숨을 깊게 쉬는 것이 목을 채워요.',
        '화': '햇빛을 오래 쬐고, 사람을 만나 웃는 시간을 늘리세요. 찬 음식보다 따뜻한 국물이 좋아요.',
        '토': '손으로 무언가를 정리하고 기르세요. 화분, 정리정돈, 꾸준한 식사 시간이 토를 채워요.',
        '금': '미뤄 둔 결단을 하나씩 내리세요. 단정한 옷차림과 정돈된 공간이 금을 채워요.',
        '수': '물을 자주 마시고, 조용한 시간을 확보하세요. 밤의 음악과 짧은 명상이 수를 채워요.'
      }[e]),
      '관계 — ' + (e === '목' ? '나를 북돋아 주는 사람, 배울 것이 있는 사람과 가까이하세요.' : e === '화' ? '에너지가 밝고 말이 따뜻한 사람과 어울리세요.' : e === '토' ? '한결같고 말을 지키는 사람 곁에 있으세요.' : e === '금' ? '기준이 분명하고 정리된 사람과 일하세요.' : '지혜롭고 조용히 깊은 사람과 시간을 보내세요.')
    ]);
    h += P('반대로 조심할 기운인 <b>' + ys.gi + '</b>이 지나치게 많은 환경은 피하세요. ' + josa(({
      '목': '너무 많은 시작과 약속', '화': '과한 흥분과 늦은 술자리', '토': '무거운 책임과 지나친 걱정', '금': '지나친 규칙과 날카로운 판단', '수': '끝없는 생각과 밤샘'
    }[ys.gi]), '이/가') + ' 이 사주를 지치게 해요.');
    return H('살리는 기운과 개운법(용신)') + h;
  }

  function sec18(chart) {
    var ps = chart.pillars;
    var rows = [];
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      var p = ps[k];
      rows.push([E.PILLAR_LABEL[k], p ? S[p.stem] + B[p.branch] : '—', chart.unsung[k] || '—', chart.unsung[k] ? UNSUNG_TEXT[chart.unsung[k]] : '태어난 시각 미상']);
    });
    var dayUng = chart.unsung.day;
    var h = '';
    h += EASY('기운의 12단계(12운성)는 씨앗이 싹트고 꽃피고 열매를 맺는 과정을 12칸으로 나눈 지도예요. 이 사주는 일주가 <b>' + dayUng + '(' + unsungEasy(dayUng) + ')</b> 단계라서, ' +
      (['장생', '관대', '임관', '제왕'].indexOf(dayUng) >= 0 ? '스스로를 세우는 힘이 강해요.' : ['쇠', '병', '사', '묘', '절'].indexOf(dayUng) >= 0 ? '겉보다 내면의 축적이 커요.' : '때를 기다리는 힘이 있어요.'));
    h += LEAD('12운성은 내 기운이 각 기둥에서 <b>어느 단계</b>에 있는지 보여 줘요. 사람의 일생을 열두 단계로 나눈 오래된 지도예요.');
    h += TABLE(['기둥', '간지', '단계', '뜻'], rows);
    h += P('년주가 <b>' + (chart.unsung.year || '—') + '</b>, 월주가 <b>' + (chart.unsung.month || '—') + '</b>, 일주가 <b>' + (chart.unsung.day || '—') + '</b>' + (chart.unsung.hour ? ', 시주가 <b>' + chart.unsung.hour + '</b>' : '') + ' 단계예요. ' +
      (['장생', '관대', '임관', '제왕'].indexOf(dayUng) >= 0 ? '일주가 힘 있는 자리에 있어서 스스로를 세우는 힘이 강해요.' : ['쇠', '병', '사', '묘', '절'].indexOf(dayUng) >= 0 ? '일주가 기운을 감춘 자리에 있어서 겉으로 드러나는 것보다 내면의 축적이 커요.' : '일주가 준비의 자리에 있어서 때를 기다리는 힘이 있어요.'));
    h += P('12단계는 "지금 내 기운이 어느 칸에 있는가"를 알려 줘요. 같은 사람도 해마다 이 단계가 바뀌니, 그 리듬을 알면 무리할 때와 쉴 때를 구분할 수 있어요.');
    return H('기둥별 기운의 단계(12운성)') + h;
  }

  function sec19(chart) {
    var r = chart.relations;
    var h = '';
    h += EASY('여덟 글자끼리 끌어당기면 <b>합</b>, 부딪히면 <b>충</b>이에요. 합은 인연으로, 충은 변화로 삶이 움직인다는 뜻이라 좋고 나쁨이 아니라 <b>움직이는 방식</b>이에요.');
    h += LEAD('합(合)은 서로 끌어당기는 힘, 충(衝)은 부딪히는 힘이에요. 형(刑)·파(破)·해(害)는 사이가 벌어지는 작은 틈이에요. 여덟 글자의 배치가 곧 삶의 리듬이 돼요.');
    var any = false;
    function block(title, arr, desc) {
      if (!arr.length) return '';
      any = true;
      return '<div class="rep-rel"><span class="rr-title">' + title + '</span><span class="rr-items">' +
        arr.map(function (x) { return x.text; }).join(' · ') + '</span><p class="rr-desc">' + desc + '</p></div>';
    }
    h += block('합', r.hap.concat(r.samhap), '서로 끌어당기는 힘이에요. 사람과 일이 자연스럽게 엮이고, 한번 엮이면 좀처럼 끊기지 않아요. 다만 합이 많은 사주는 정도 많아 끊어야 할 것을 붙잡기도 해요.');
    h += block('충', r.chung, '부딪히며 변화를 만드는 힘이에요. 충이 오는 해에는 이사·이직·관계의 재편이 일어나기 쉬워요. 나쁘게만 볼 것이 아니라, 막힌 것을 뚫는 힘으로 쓰면 크게 나아가요.');
    h += block('형', r.hyung, '안에서 서로를 긁는 힘이에요. 가까운 사이일수록 서운함이 쌓이고 말이 꼬이기 쉬워요. 규칙과 거리를 정해 두면 크게 다치지 않아요.');
    h += block('파 · 해', r.pa.concat(r.hae), '약한 틈이에요. 큰 사건보다 잔잔한 오해가 쌓이는 결이라, 확인하고 물어보는 습관이 약이 돼요.');
    if (!any) {
      h += P('이 사주의 여덟 글자에는 두드러진 합·충·형·파·해가 없어요. 서로 부딪히지 않고 제자리를 지키는 <b>안정형 배치</b>예요. 큰 사건보다 꾸준함으로 만들어지는 인생이고, 대신 스스로 변화를 만들지 않으면 흐름이 정체되기 쉬워요.');
      h += P('사주에 충이 없다는 것은, 10년 흐름이나 해마다 오는 기운에서 오는 충이 오히려 크게 느껴진다는 뜻이기도 해요. 이직·이사·관계의 변화는 대개 그런 충이 들어올 때 일어나요.');
    }
    h += P('합과 충은 좋고 나쁨이 아니라 <b>움직임의 방식</b>이에요. 합이 많은 사람은 사람으로, 충이 많은 사람은 변화로 인생이 움직이에요. 이 사주는 ' + (r.hap.length ? '합의 힘으로' : '충이 적은 만큼 스스로 만드는 계기로') + ' 판을 바꾸는 편이 맞아요.');
    return H('끌어당김과 부딪힘(합·충)') + h;
  }

  function sec20(chart) {
    var h = '';
    var names = chart.sinsal.slice(0, 2).map(function (s) { return s.name; });
    h += EASY(chart.sinsal.length ? '신살은 사주에 붙는 별 이름이에요. 좋은 별은 재능과 인연으로, 센 별은 담력과 시련으로 나타나요. 이 사주에는 <b>' + names.join(' · ') + '</b> 같은 별이 붙어 있어요.' :
      '신살은 사주에 붙는 별 이름이에요. 이 사주에는 두드러진 별이 없어서, 삶이 잔잔하고 재능이 한 곳에 기대지 않고 고르게 퍼지는 편이에요.');
    h += LEAD('신살(神煞)은 사주에 붙는 별이에요. 좋은 별은 재능과 인연을, 센 별은 시련과 담력을 뜻해요.');
    if (chart.sinsal.length) {
      h += TABLE(['별', '자리', '뜻'], chart.sinsal.map(function (s) {
        return ['<b>' + s.name + '</b>', s.where, s.desc];
      }));
      h += P('이 가운데 특히 눈여겨볼 것은 <b>' + names.join(' · ') + '</b>이에요. ' + chart.sinsal.slice(0, 2).map(function (s) {
        return s.name === '천을귀인' ? '천을귀인은 어려울 때 사람이 나타나는 별로, 이 사주를 지키는 가장 든든한 힘이에요.' :
          s.name === '백호대살' ? '백호대살은 기세가 센 별로, 위기에서 오히려 힘이 나는 사람이에요. 혈기와 사고만 조심하면 큰 담력으로 쓰여요.' :
            s.name === '양인살' ? '양인살은 칼날의 별로, 결단이 빠르고 밀어붙이는 힘이 강해요. 혼자 결정하는 것만 피하면 큰 추진력이 돼요.' :
              s.name === '화개살' ? '화개살은 예술과 종교의 별로, 혼자 깊이 파고드는 힘이 있어요. 외로움과 지혜가 함께 와요.' :
                s.name === '문창귀인' ? '문창귀인은 글과 말의 별로, 문서와 교육에서 재능이 드러나요.' :
                  s.name === '역마살' ? '역마살은 움직임의 별로, 한자리보다 옮겨 다닐 때 길이 열려요.' :
                    s.name === '도화살' ? '도화살은 매력의 별로, 사람을 끄는 힘이 있어요. 관계의 선은 스스로 그어야 해요.' :
                      s.desc;
      }).join(' '));
      if (chart.gongmang.length) h += P('비워 두는 자리(공망)는 <b>' + chart.gongmang.join(' · ') + '</b>이에요. 이 두 글자에 해당하는 인연과 재물은 붙잡을수록 멀어지고, 비워 둘 때 오히려 편안해져요. 공망은 "없는 것"이 아니라 "붙잡지 말아야 할 것"이에요.');
    } else {
      h += P('이 사주에는 두드러진 별이 없어요. 별이 적은 사주는 삶이 잔잔하고, 재능이 특정 별에 기대지 않고 고르게 퍼져요. 대신 스스로 목표를 세우지 않으면 흐름이 밋밋해질 수 있어요.');
    }
    h += CALLOUT('별을 쓰는 법', '신살은 좋다·나쁘다가 아니라 <b>어떤 힘이 붙어 있는가</b>예요. 천을귀인은 사람으로, 양인·백호는 결단으로, 화개는 깊이로 쓰면 돼요.');
    return H('사주에 붙은 별(신살)') + h;
  }

  function sec21(chart) {
    var pct = chart.elements.pct, sc = chart.elements.score;
    var dom = domElem(chart), low = lowElem(chart);
    var h = '';
    h += EASY('목·화·토·금·수 다섯 기운의 비율이에요. 많은 곳은 성격과 재능으로, 적은 곳은 평생의 숙제로 나타나요. 이 사주는 <b>' + dom + '</b>' + particle(dom, '이/가') + ' 가장 많고 <b>' + low + '</b>' + particle(low, '이/가') + ' 가장 적어요.');
    h += LEAD('오행은 목·화·토·금·수 다섯 기운이에요. 어느 것이 많고 적은지가 이 사람의 성격·건강·재능의 배합을 이뤄요.');
    h += '<div class="elem-bars">' + ELEMS.map(function (e) {
      return '<div class="eb-row"><span class="eb-name">' + e + '<i>' + E.ELEM_HAN[e] + '</i></span>' +
        '<span class="eb-track"><i class="eb-fill elem-' + e + '" style="width:' + Math.min(100, pct[e]) + '%"></i></span>' +
        '<span class="eb-val">' + pct[e] + '%</span></div>';
    }).join('') + '</div>';
    h += radarSvg(chart);
    var strong = [], mid = [], weak = [];
    ELEMS.forEach(function (e) {
      if (pct[e] >= 30) strong.push(e); else if (pct[e] >= 12) mid.push(e); else weak.push(e);
    });
    if (strong.length) h += P('<b>' + strong.join('·') + '</b> 기운이 두터워요. ' + strong.map(function (e) { return ELEM_TRAIT[e].excess; }).join(' '));
    if (mid.length) h += P('<b>' + mid.join('·') + '</b>' + particle(mid[mid.length - 1], '은/는') + ' 적당히 자리하고 있어요. ' + mid.map(function (e) { return josa(e, '은/는') + ' ' + ELEM_TRAIT[e].key + '의 기운으로, 필요할 때 꺼내 쓰는 예비 동력이에요.'; }).join(' '));
    if (weak.length) h += P('<b>' + weak.join('·') + '</b> 기운이 옅어요. ' + weak.map(function (e) { return josa(e, '이/가') + ' ' + ELEM_TRAIT[e].lack; }).join(' '));
    h += P('오행의 배합은 바꿀 수 없지만, <b>모자란 오행을 생활로 채우는 것</b>은 가능해요. 색·방위·음식·습관으로 조금씩 보태면 사주의 균형이 눈에 띄게 달라져요. 이 사주에서 보태야 할 기운은 <b>' + chart.yongsin.elem + '</b>이에요.');
    return H('오행 분석') + h;
  }

  function radarSvg(chart) {
    var pct = chart.elements.pct;
    var cx = 110, cy = 105, R = 78;
    var pts = ELEMS.map(function (e, i) {
      var a = (-90 + i * 72) * Math.PI / 180;
      var r = R * Math.min(1, pct[e] / 45);
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
    var poly = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    var rings = '';
    [0.33, 0.66, 1].forEach(function (k) {
      var ring = ELEMS.map(function (e, i) {
        var a = (-90 + i * 72) * Math.PI / 180;
        return (cx + Math.cos(a) * R * k).toFixed(1) + ',' + (cy + Math.sin(a) * R * k).toFixed(1);
      }).join(' ');
      rings += '<polygon points="' + ring + '" class="rd-ring"/>';
    });
    var axes = ELEMS.map(function (e, i) {
      var a = (-90 + i * 72) * Math.PI / 180;
      return '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + Math.cos(a) * R).toFixed(1) + '" y2="' + (cy + Math.sin(a) * R).toFixed(1) + '" class="rd-axis"/>';
    }).join('');
    var labels = ELEMS.map(function (e, i) {
      var a = (-90 + i * 72) * Math.PI / 180;
      var x = cx + Math.cos(a) * (R + 17), y = cy + Math.sin(a) * (R + 17);
      return '<text x="' + x.toFixed(1) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="middle" class="rd-lbl">' + e + '</text>';
    }).join('');
    return '<div class="radar-wrap"><svg viewBox="0 0 220 210" class="radar">' + rings + axes +
      '<polygon points="' + poly + '" class="rd-shape"/>' + labels + '</svg></div>';
  }

  function sec22(chart, today) {
    var list = chart.daewoon.list;
    var age = ageAt(chart, today);
    var tbl = list.map(function (d) {
      return [
        '<b>' + d.startAge + '~' + d.endAge + '세</b>',
        d.startYear + '~' + d.endYear,
        d.label + '<br><span class="dim">' + koOf(d) + '</span>',
        ssEasy(d.sipseong) + ' · ' + unsungEasy(d.unsung),
        d.startAge <= age && age <= d.endAge ? '<span class="now-chip">지금</span>' : ''
      ];
    });
    var cur = daewoonAt(chart, age);
    var h = '';
    h += EASY('10년 흐름(대운)은 10년마다 바뀌는 큰 물길이에요. ' + (cur ? '지금은 <b>' + cur.label + '(' + koOf(cur) + ')</b> 흐름 안에 있어서, ' + YONG_ACTION[cur.elem] + ' 쪽으로 힘이 실리는 10년이에요.' : '첫 10년 흐름이 열리기 전이에요.'));
    h += LEAD('대운은 10년마다 바뀌는 큰 물길이에요. 해마다 오는 기운이 바람이라면 대운은 강물의 방향이라, 10년의 성격을 정해요.');
    h += P('이 사주는 ' + chart.daewoon.startAge + '세에 첫 10년 흐름을 열어 ' + (chart.daewoon.forward ? '앞으로 나아가는 순행' : '뒤로 돌아가는 역행') + '으로 흘러요. ' + (chart.daewoon.forward ? '순행은 시간이 갈수록 기운이 앞으로 나아가는 구조라, 젊을 때보다 뒤에 힘이 실려요.' : '역행은 젊은 시절의 경험이 뒤로 갈수록 자산이 되는 구조예요. 일찍 고생한 만큼 뒤가 편안해져요.'));
    h += TABLE(['나이', '연도', '10년 흐름', '기운 · 단계', ''], tbl);
    if (cur) {
      h += P('지금(' + age + '세)은 <b>' + cur.label + '(' + koOf(cur) + ') 흐름</b>(' + cur.startAge + '~' + cur.endAge + '세) 안에 있어요. 이 흐름은 ' + ssLong(cur.sipseong) + '의 기운으로, ' + SIPSUNG_TEXT[cur.sipseong] + ' ' + UNSUNG_TEXT[cur.unsung] + ' ' +
        ({ '정관': '이 10년은 자리를 세우고 신뢰를 쌓기에 가장 좋은 구간이에요.', '편관': '이 10년은 압박을 통해 전문성이 벼려지는 구간이에요. 몸을 아끼면서 밀고 나가세요.', '정재': '이 10년은 돈의 뼈대를 세우는 구간이에요. 꾸준함이 곧 재산이 돼요.', '편재': '이 10년은 판이 커지는 구간이에요. 사람과 기회가 몰리지만, 관리가 없으면 새기 쉬워요.', '식신': '이 10년은 만들어 내는 힘이 가장 좋은 구간이에요. 결과물을 남기세요.', '상관': '이 10년은 재능이 밖으로 터지는 구간이에요. 표현과 기술로 이름을 얻어요.', '정인': '이 10년은 배우고 정리하는 구간이에요. 자격과 문서가 자산이 돼요.', '편인': '이 10년은 전문성을 깊게 파는 구간이에요. 고립되지 않도록 사람을 챙기세요.', '비견': '이 10년은 내 힘으로 서는 구간이에요. 동업보다 내 이름이 유리해요.', '겁재': '이 10년은 경쟁과 지출이 많은 구간이에요. 경계를 분명히 하세요.' }[cur.sipseong] || '') + '');
    }
    var adults = list.filter(function (d) { return d.startAge >= 20; });
    var best = (adults.length ? adults : list).slice().sort(function (a, b) { return b.score - a.score; })[0];
    if (best) {
      var bestPast = best.endAge < age;
      h += P('살아가며 가장 힘이 실리는 10년은 <b>' + best.startAge + '~' + best.endAge + '세 ' + best.label + '(' + ssEasy(best.sipseong) + ')</b>이에요. ' +
        (bestPast ? '이미 지나온 구간이지만, 그때 세운 것이 지금의 판을 만들고 있어요. 같은 방식으로 다음 흐름을 준비하면 됩니다.' :
          best.startAge > age ? '앞으로 다가올 구간이니, 그때를 위해 지금 기초를 쌓아 두세요.' : '지금이 바로 그 구간이에요. 큰 결정을 미루지 말고 이 안에 풀어 보세요.'));
    }
    h += CALLOUT('10년 흐름 사용법', '흐름이 좋아도 아무것도 하지 않으면 지나가요. 좋은 물길에 배를 띄우는 것은 <b>그 시기에 시작한 일</b>이에요.');
    return H('10년 큰 흐름(대운)') + h;
  }

  function sec23(chart, today) {
    var sj = chart.samjae;
    var win = E.samjaeWindowOf ? E.samjaeWindowOf(sj.branches, today.y) : null;
    var currentStart = null;
    // 지금이 삼재 3년 안인지 확인 (시작년이 올해·작년·재작년)
    for (var k = 0; k < 3; k++) {
      var cand = E.samjaeWindowOf(sj.branches, today.y - k);
      if (cand && cand[0] === today.y - k) { currentStart = cand[0]; break; }
    }
    var next = win;
    var h = '';
    var when = currentStart ? '지금(' + currentStart + '~' + (currentStart + 2) + '년)이 삼재 구간이에요' :
      (next ? '다음 삼재는 <b>' + next[0] + '~' + next[2] + '년</b>이에요' : '');
    h += EASY('삼재는 12년마다 3년씩 오는 조심 구간이에요. 나쁜 일이 반드시 오는 게 아니라 "욕심을 줄이면 잘 지나가는 때"예요. ' + when + '.');
    h += LEAD('삼재(三災)는 12년마다 3년간 찾아오는 구간이에요. 나쁜 일이 반드시 오는 것이 아니라, <b>욕심을 부리면 탈이 나는 때</b>로 읽어요.');
    h += P('이 사주는 ' + E.BRANCH_KO[chart.pillars.year.branch] + '(' + B[chart.pillars.year.branch] + ')년생으로 <b>' + brKo(sj.group) + '(' + sj.group + ')</b> 무리에 속해요. 이 띠의 삼재는 <b>' + sj.branches.map(function (b) { return B[b]; }).join(' · ') + '년</b>에 오는데, 우리말로는 <b>' + sj.branches.map(function (b) { return E.BRANCH_KO[b]; }).join(' · ') + '년</b>이에요.');
    if (currentStart) {
      h += P('올해가 <b>' + currentStart + '~' + (currentStart + 2) + '년</b> 삼재 안에 있어요. ' + currentStart + '년(들삼재), ' + (currentStart + 1) + '년(눌삼재), ' + (currentStart + 2) + '년(날삼재) 순서로 흘러요. 들삼재는 새로운 일이 들어오고, 눌삼재는 눌러 앉아 견디는 때, 날삼재는 빠져나가는 때예요.');
    }
    if (next) {
      h += P('가장 가까운 삼재는 <b>' + next[0] + ' · ' + next[1] + ' · ' + next[2] + '년</b>이에요(3년 연속). ' + next[0] + '년(들삼재), ' + next[1] + '년(눌삼재), ' + next[2] + '년(날삼재) 순서예요.');
    } else {
      h += P('앞으로 12년 안에는 삼재 3년이 새로 오지 않는 편안한 구간이에요. 대신 이 기간에 다음 삼재를 대비해 기초를 다져 두면 좋아요.');
    }
    h += P('삼재의 3년은 <b>크게 벌이지 않는 것</b>이 원칙이에요. 큰 투자, 큰 이사, 큰 보증은 이 3년을 피하고, 이미 가진 것을 다지며 몸과 관계를 정비하세요. 반대로 삼재를 잘 넘긴 사람은 그 뒤 9년이 크게 열려요.');
    h += P('삼재는 띠(년지)를 기준으로 보지만, 실제 체감은 <b>배우자 자리와의 관계</b>에서 결정돼요. 같은 삼재라도 배우자 자리와 부딪히는 해는 더 크게 느껴지고, 끌어당기는 해는 무난히 지나가요.');
    h += CALLOUT('삼재의 지혜', '삼재는 "조심하라"는 신호예요. <b>욕심을 줄이고 건강과 사람을 챙기면</b> 3년은 그냥 지나가요.');
    return H('조심하는 3년(삼재)') + h;
  }

  var ONE_LINE = {
    '甲': ['곧게 서서 길을 여는 사람', '이미 방향을 아는 사람이니, 곁의 사람을 같은 방향으로 세우는 일이 남았어요.'],
    '乙': ['휘어져서도 끝내 위에 오르는 사람', '버티는 힘이 이미 있으니, 기댈 곳을 스스로 고르는 눈이 운을 갈라요.'],
    '丙': ['제 자리에서 주변을 밝히는 사람', '이미 따뜻한 사람이니, 그 열을 아끼는 법이 오래 가는 비결이에요.'],
    '丁': ['가까운 것을 오래 비추는 사람', '멀리 비추기보다 곁을 밝히는 데 재능이 있으니, 그 빛을 함부로 태우지 마세요.'],
    '戊': ['버티는 것으로 사람을 모으는 사람', '무게가 이미 있으니, 무엇을 짊어질지 고르는 눈이 곧 운이에요.'],
    '己': ['심은 것을 기르는 사람', '기르는 힘이 이미 있으니, 무엇을 심을지가 전부예요.'],
    '庚': ['끊어야 할 것을 끊는 사람', '날이 이미 서 있으니, 어디에 쓸지만 정하면 돼요.'],
    '辛': ['정밀하게 빛나는 사람', '완벽을 기다리지 말고 90%에서 시작하는 용기가 남았어요.'],
    '壬': ['돌아가서도 결국 바다에 닿는 사람', '흐름이 이미 크니, 스스로 둑을 세우는 것이 관건이에요.'],
    '癸': ['조용히 스며드는 사람', '이미 스며들 줄 아니, 말로 꺼내는 연습만 남았어요.']
  };

  function sec24(chart, today) {
    var dayStem = S[chart.pillars.day.stem];
    var il = ILGAN[dayStem];
    var ys = chart.yongsin;
    var one = ONE_LINE[dayStem] || [il.symbol, ''];
    var h = '';
    h += EASY('이 사주를 한 문장으로 줄이면 <b>"' + one[0] + '"</b>이에요. ' + one[1]);
    h += LEAD('명리학자로서 이 사주를 한 문장으로 줄이면 이래요. <b>"' + one[0] + '"</b> — ' + one[1]);
    h += P('나를 뜻하는 글자는 ' + E.STEM_HAN[chart.pillars.day.stem] + '(' + dayStem + ')이고, ' + il.symbol + '이에요. ' + (chart.strength.label === '신강' ? '기운이 강해서 스스로를 믿는 힘이 커요. 그 믿음이 무기가 되는 때와 독이 되는 때를 구분하는 것이 평생 과제예요.' : '기운이 여려서 주변의 영향을 크게 받아요. 환경을 고르는 눈이 곧 운이에요.'));
    h += P('이 사주의 중심에는 <b>' + (chart.gyeokguk.easy || gyeokName(chart)) + '(' + gyeokName(chart) + ')</b>이 있어요. ' + chart.gyeokguk.desc.split('.')[0] + '. 그 그릇에 무엇을 담을지는 ' + ys.elem + '의 기운을 얼마나 가까이하느냐에 달려 있어요.');
    if (!chart.timeKnown) h += P('태어난 시각을 몰라서 시주는 비워 두었어요. 시주는 말년과 자녀, 그리고 가장 안쪽의 마음을 담는 자리예요. 시각을 알게 되면 그 두 영역이 더 선명해져요. 지금의 해석은 일주와 월주를 중심으로 한 것이고, 사주 해석의 큰 줄기는 이것으로 충분해요.');
    h += P('마지막으로 한 가지만 더. ' + (chart.sinsal.some(function (s) { return s.name === '천을귀인'; }) ? '이 사주에는 천을귀인이 있어요. 어려울 때 사람이 나타나는 별이에요. 그러니 혼자 다 해결하려 하지 말고, 도움을 청해 보세요. 이 사주에서는 도움을 청하는 것이 운을 여는 가장 빠른 길이에요.' : '이 사주는 스스로 서는 힘이 강해요. 다만 그 힘을 나눌 사람을 곁에 두세요. 혼자 잘하는 사람보다 함께 잘하는 사람이 오래가요.'));
    h += QUOTE(il.line);
    return H('명리학자의 한마디') + h;
  }

  /* ============ 빌드 ============ */
  var SECTIONS = [
    { id: 's01', emoji: '🪨', title: '타고난 기질과 성격', fn: sec01 },
    { id: 's02', emoji: '🌱', title: '초년운', fn: sec02 },
    { id: 's03', emoji: '🌿', title: '중년운', fn: sec03 },
    { id: 's04', emoji: '🍂', title: '말년운', fn: sec04 },
    { id: 's05', emoji: '📈', title: '평생운 그래프', fn: null },
    { id: 's06', emoji: '📅', title: '10년 흐름', fn: sec06 },
    { id: 's07', emoji: '🗓️', title: '2027년 월별 운세', fn: sec07 },
    { id: 's08', emoji: '🏺', title: '타고난 그릇(격국)', fn: sec08 },
    { id: 's09', emoji: '🌡️', title: '사주의 온도(조후)', fn: sec09 },
    { id: 's10', emoji: '💰', title: '재물운', fn: sec10 },
    { id: 's11', emoji: '💼', title: '직업운', fn: sec11 },
    { id: 's12', emoji: '💗', title: '애정운', fn: sec12 },
    { id: 's13', emoji: '👨‍👩‍👧', title: '가족·자식운', fn: sec13 },
    { id: 's14', emoji: '🫀', title: '건강운', fn: sec14 },
    { id: 's15', emoji: '📚', title: '학업·시험운', fn: sec15 },
    { id: 's16', emoji: '🔟', title: '십성(열 가지 기운)', fn: sec16 },
    { id: 's17', emoji: '🧭', title: '살리는 기운(용신)', fn: sec17 },
    { id: 's18', emoji: '🪜', title: '기운의 12단계', fn: sec18 },
    { id: 's19', emoji: '🔗', title: '끌어당김과 부딪힘', fn: sec19 },
    { id: 's20', emoji: '✨', title: '사주에 붙은 별', fn: sec20 },
    { id: 's21', emoji: '🎨', title: '오행 분석', fn: sec21 },
    { id: 's22', emoji: '🌊', title: '10년 큰 흐름(대운)', fn: sec22 },
    { id: 's23', emoji: '🛡️', title: '조심하는 3년(삼재)', fn: sec23 },
    { id: 's24', emoji: '🖋️', title: '명리학자의 한마디', fn: sec24 }
  ];

  function stripTags(html) {
    return html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  }

  function build(chart, opts) {
    opts = opts || {};
    var today = opts.today || { y: new Date().getFullYear(), m: new Date().getMonth() + 1, d: new Date().getDate() };
    var curve = lifeCurve(chart, today);
    var sections = SECTIONS.map(function (s, i) {
      var html;
      if (s.id === 's05') html = sec05(chart, today, curve);
      else html = s.fn(chart, today, curve);
      return {
        id: s.id, no: i + 1, emoji: s.emoji, title: s.title,
        html: '<section class="rep-sec" id="' + s.id + '">' + html + '</section>'
      };
    });
    var plain = sections.map(function (s) { return stripTags(s.html); }).join(' ');
    return {
      sections: sections,
      curve: curve,
      charCount: plain.length,
      generatedAt: today
    };
  }

  return {
    build: build,
    SECTIONS: SECTIONS,
    SIPSUNG_TEXT: SIPSUNG_TEXT,
    UNSUNG_TEXT: UNSUNG_TEXT,
    ILGAN: ILGAN,
    ELEM_TRAIT: ELEM_TRAIT,
    SS_EASY: SS_EASY,
    SS_LONG: SS_LONG,
    UNSUNG_EASY: UNSUNG_EASY,
    JOHU_EASY: JOHU_EASY,
    YONG_ACTION: YONG_ACTION,
    YONG_PLACE: YONG_PLACE,
    sipseongYearLine: sipseongYearLine,
    lifeCurve: lifeCurve
  };
})();
if (typeof module !== 'undefined' && module.exports) { module.exports = ReportGenerator; }
