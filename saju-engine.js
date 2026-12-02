/* ============================================================
   천명(天命) · 수묵 사주 — saju-engine.js
   만세력 계산 엔진 (1900~2050)
   - 양력/음력 변환 (KASI 기준 음력 데이터)
   - 24절기 태양황경 계산 → 절기 기준 월주, 입춘 기준 년주
   - 1900-01-01 甲戌日 기준 정밀 일진
   - 시주(12시진), 십성, 지장간, 12운성, 오행 비율
   - 신강/신약, 용신·조후, 격국, 대운·세운, 신살, 삼재, 궁합
   ============================================================ */
var SajuEngine = (function () {
  'use strict';

  /* ---------- 기본 상수 ---------- */
  var STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var STEM_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var BRANCH_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var STEM_HAN = ['갑목', '을목', '병화', '정화', '무토', '기토', '경금', '신금', '임수', '계수'];
  var BRANCH_ANIMAL = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  var ELEMS = ['목', '화', '토', '금', '수'];
  var ELEM_HAN = { '목': '木', '화': '火', '토': '土', '금': '金', '수': '水' };
  var STEM_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var BRANCH_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];

  // 지장간 (정기, 중기, 여기 순)
  var JIJANGGAN = [
    ['壬'],                 // 子
    ['己', '癸', '辛'],       // 丑
    ['甲', '丙', '戊'],       // 寅
    ['乙'],                 // 卯
    ['戊', '乙', '癸'],       // 辰
    ['丙', '庚', '戊'],       // 巳
    ['丁', '己'],            // 午
    ['己', '丁', '乙'],       // 未
    ['庚', '壬', '戊'],       // 申
    ['辛'],                 // 酉
    ['戊', '辛', '丁'],       // 戌
    ['壬', '甲']             // 亥
  ];

  // 12운성
  var UNSUNG = ['장생', '목욕', '관대', '임관', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  var UNSUNG_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3]; // 각 천간의 장생 지지

  var SIPSUNG = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];

  /* ---------- 음력 데이터 (1900~2050, 한국천문연구원 기준) ---------- */
  var LUNAR_INFO = [
    0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
    0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x0da95, 0x0b550, 0x056a0, 0x0ada2, 0x095d0, 0x04bb7,
    0x049b0, 0x0a4b0, 0x0b4b5, 0x06a90, 0x0ad40, 0x0bb54, 0x02b60, 0x095b0, 0x05372, 0x04970,
    0x06566, 0x0e4a0, 0x0ea50, 0x16a95, 0x05b50, 0x02b60, 0x18ae3, 0x092e0, 0x1c8d7, 0x0c950,
    0x0d4a0, 0x1d8a6, 0x0b690, 0x056d0, 0x125b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0d557,
    0x0b4a0, 0x0b550, 0x15555, 0x04db0, 0x025b0, 0x18573, 0x052b0, 0x0a9b8, 0x06950, 0x06aa0,
    0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05270, 0x07263, 0x0d950, 0x06b57, 0x056a0,
    0x09ad0, 0x04dd5, 0x04ae0, 0x0a4e0, 0x0d4d4, 0x0d250, 0x0d598, 0x0b540, 0x0d6a0, 0x195a6,
    0x095b0, 0x049b0, 0x0a9b4, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0b756, 0x02b60, 0x095b0,
    0x04b75, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06d98, 0x05ad0, 0x02b60, 0x096e5, 0x092e0,
    0x0c960, 0x0e954, 0x0d4a0, 0x0da50, 0x07552, 0x056c0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
    0x0a950, 0x0b4a0, 0x1b4a3, 0x0b550, 0x055d9, 0x04ba0, 0x0a5b0, 0x05575, 0x052b0, 0x0a950,
    0x0b954, 0x06aa0, 0x0ad50, 0x06b52, 0x04b60, 0x0a6e6, 0x0a570, 0x05270, 0x06a65, 0x0d930,
    0x05aa0, 0x0b6a3, 0x096d0, 0x04afb, 0x04ae0, 0x0a4d0, 0x1d0d6, 0x0d250, 0x0d520, 0x0dd45,
    0x0b6a0, 0x096d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0b250, 0x1b255, 0x06d40, 0x0ada0,
    0x18b43
  ];
  var LUNAR_BASE = { y: 1900, m: 1, d: 31 }; // 1900-01-31 = 음력 1900-01-01

  function leapMonth(y) { return LUNAR_INFO[y - 1900] & 0xf; }
  function leapDays(y) {
    if (!leapMonth(y)) return 0;
    return (LUNAR_INFO[y - 1900] & 0x10000) ? 30 : 29;
  }
  function monthDays(y, m) {
    return (LUNAR_INFO[y - 1900] & (0x10000 >> m)) ? 30 : 29;
  }
  function lunarYearDays(y) {
    var sum = 348, bit = 0x8000;
    while (bit > 0x8) {
      if (LUNAR_INFO[y - 1900] & bit) sum++;
      bit >>= 1;
    }
    return sum + leapDays(y);
  }

  /* ---------- 날짜 유틸 ---------- */
  function jdn(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100);
    var B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524;
  }
  function jdHour(y, m, d, hourKST) { // KST 시각 → UT 기준 JD
    var j = jdn(y, m, d);
    return j + (hourKST - 9) / 24 - 0.5;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }

  function solarToJdn(y, m, d) { return jdn(y, m, d); }

  function lunarToSolar(ly, lm, ld, isLeap) {
    if (ly < 1900 || ly > 2050) return null;
    var offset = 0, y;
    for (y = 1900; y < ly; y++) offset += lunarYearDays(y);
    var leap = leapMonth(ly), added = false;
    for (var m = 1; m <= 12; m++) {
      if (leap > 0 && m > leap && !added) { offset += leapDays(ly); added = true; }
      if (m === lm) {
        if (leap === lm && isLeap) offset += monthDays(ly, m);
        break;
      }
      offset += monthDays(ly, m);
    }
    offset += ld - 1;
    var j = jdn(LUNAR_BASE.y, LUNAR_BASE.m, LUNAR_BASE.d) + offset;
    return jdnToSolar(j);
  }

  function jdnToSolar(j) {
    // 그레고리력 역변환
    var a = j + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4);
    var d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4);
    var m = Math.floor((5 * e + 2) / 153);
    var day = e - Math.floor((153 * m + 2) / 5) + 1;
    var month = m + 3 - 12 * Math.floor(m / 10);
    var year = 100 * b + d - 4800 + Math.floor(m / 10);
    return { y: year, m: month, d: day };
  }

  function solarToLunar(y, m, d) {
    var offset = jdn(y, m, d) - jdn(LUNAR_BASE.y, LUNAR_BASE.m, LUNAR_BASE.d);
    if (offset < 0) return null;
    var ly = 1900, days = 0;
    while (ly <= 2050) {
      days = lunarYearDays(ly);
      if (offset < days) break;
      offset -= days;
      ly++;
    }
    if (ly > 2050) return null;
    var leap = leapMonth(ly), isLeap = false, m2 = 1;
    for (m2 = 1; m2 <= 12; m2++) {
      var len;
      if (leap > 0 && m2 === leap + 1) {
        len = leapDays(ly);
        if (offset < len) { isLeap = true; m2 = leap; break; }
        offset -= len;
      }
      len = monthDays(ly, m2);
      if (offset < len) break;
      offset -= len;
    }
    return { y: ly, m: m2, d: offset + 1, isLeap: isLeap };
  }

  /* ---------- 태양 황경 / 24절기 ---------- */
  function norm360(x) { x = x % 360; return x < 0 ? x + 360 : x; }
  var RAD = Math.PI / 180;

  function sunLongitude(jd) {
    var T = (jd - 2451545.0) / 36525;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * RAD;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M)
      + (0.019993 - 0.000101 * T) * Math.sin(2 * M)
      + 0.000289 * Math.sin(3 * M);
    var trueLong = L0 + C;
    var omega = (125.04 - 1934.136 * T) * RAD;
    return norm360(trueLong - 0.00569 - 0.00478 * Math.sin(omega));
  }

  var TERM_NAMES = ['소한', '대한', '입춘', '우수', '경칩', '춘분', '청명', '곡우', '입하', '소만',
    '망종', '하지', '소서', '대서', '입추', '처서', '백로', '추분', '한로', '상강',
    '입동', '소설', '대설', '동지'];
  // 각 절기의 태양황경
  var TERM_LONG = [285, 300, 315, 330, 345, 0, 15, 30, 45, 60, 75, 90,
    105, 120, 135, 150, 165, 180, 195, 210, 225, 240, 255, 270];
  var TERM_APPROX = [[1, 6], [1, 20], [2, 4], [2, 19], [3, 6], [3, 21], [4, 5], [4, 20],
    [5, 6], [5, 21], [6, 6], [6, 21], [7, 7], [7, 23], [8, 8], [8, 23],
    [9, 8], [9, 23], [10, 8], [10, 23], [11, 7], [11, 22], [12, 7], [12, 22]];

  var termCache = {};

  function findTermTime(year, idx) {
    var approx = TERM_APPROX[idx];
    var target = TERM_LONG[idx];
    var startJ = jdHour(year, approx[0], approx[1], 12) - 4.5;
    var prevJ = startJ, prevDiff = signedDiff(sunLongitude(startJ), target);
    var steps = 12, found = null;
    for (var i = 1; i <= steps; i++) {
      var curJ = startJ + i * 0.5;
      var curDiff = signedDiff(sunLongitude(curJ), target);
      if (prevDiff <= 0 && curDiff >= 0) {
        var lo = prevJ, hi = curJ;
        for (var k = 0; k < 45; k++) {
          var mid = (lo + hi) / 2;
          if (signedDiff(sunLongitude(mid), target) < 0) lo = mid; else hi = mid;
        }
        found = (lo + hi) / 2;
        break;
      }
      prevJ = curJ; prevDiff = curDiff;
    }
    if (found === null) found = jdHour(year, approx[0], approx[1], 12);
    return jdToKST(found);
  }

  function signedDiff(lon, target) {
    var d = lon - target;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  }

  function jdToKST(jd) {
    var z = jd + 9 / 24 + 0.5;
    var Z = Math.floor(z), F = z - Z;
    var alpha = Math.floor((Z - 1867216.25) / 36524.25);
    var A = Z + 1 + alpha - Math.floor(alpha / 4);
    var B = A + 1524, C = Math.floor((B - 122.1) / 365.25);
    var D = Math.floor(365.25 * C), E = Math.floor((B - D) / 30.6001);
    var dayF = B - D - Math.floor(30.6001 * E) + F;
    var day = Math.floor(dayF);
    var hourF = (dayF - day) * 24;
    var month = E < 14 ? E - 1 : E - 13;
    var year = month > 2 ? C - 4716 : C - 4715;
    return { y: year, m: month, d: day, hour: hourF };
  }

  // 해의 24절기 (KST) 반환: [{name, idx, jd, y,m,d,hour, monthBranch}]
  function getTerms(year) {
    if (termCache[year]) return termCache[year];
    var list = [];
    for (var i = 0; i < 24; i++) {
      var t = findTermTime(year, i);
      list.push({
        idx: i, name: TERM_NAMES[i], y: t.y, m: t.m, d: t.d, hour: t.hour,
        key: dateKey(t.y, t.m, t.d) + ' ' + pad2(Math.floor(t.hour)) + ':' + pad2(Math.round((t.hour % 1) * 60))
      });
    }
    termCache[year] = list;
    return list;
  }
  // 12개 節(월을 가르는 절기)만
  function getJeol(year) {
    var terms = getTerms(year);
    var out = [];
    for (var i = 0; i < 24; i++) {
      if (i % 2 === 0) out.push(terms[i]);
    }
    return out; // 소한, 입춘, 경칩, 청명, 입하, 망종, 소서, 입추, 백로, 한로, 입동, 대설
  }

  var JEOL_BRANCH = { '소한': 1, '입춘': 2, '경칩': 3, '청명': 4, '입하': 5, '망종': 6, '소서': 7, '입추': 8, '백로': 9, '한로': 10, '입동': 11, '대설': 0 };

  /* ---------- 사주 세우기 ---------- */
  function getAllJeol(y) {
    var list = [];
    var ys = [y - 1, y, y + 1];
    for (var i = 0; i < ys.length; i++) {
      var js = getJeol(ys[i]);
      for (var k = 0; k < js.length; k++) list.push(js[k]);
    }
    list.sort(function (a, b) {
      return (a.y * 10000 + a.m * 100 + a.d + a.hour / 24) - (b.y * 10000 + b.m * 100 + b.d + b.hour / 24);
    });
    return list;
  }

  function yearPillarOf(y, m, d, hour) {
    var ipchun = getTerms(y)[2]; // 입춘
    var beforeIpchun = (m < ipchun.m) || (m === ipchun.m && (d < ipchun.d || (d === ipchun.d && hour < ipchun.hour)));
    var ay = beforeIpchun ? y - 1 : y;
    return { year: ay, stem: ((ay - 4) % 10 + 10) % 10, branch: ((ay - 4) % 12 + 12) % 12 };
  }

  function monthPillarOf(y, m, d, hour, yearStem) {
    var list = getAllJeol(y);
    var target = y * 10000 + m * 100 + d + hour / 24;
    var chosen = null;
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      var v = t.y * 10000 + t.m * 100 + t.d + t.hour / 24;
      if (v <= target) chosen = t; else break;
    }
    if (!chosen) chosen = list[0];
    var branch = JEOL_BRANCH[chosen.name];
    // 五虎遁: 년간에 따른 인월 천간
    var startStem = [2, 4, 6, 8, 0][yearStem % 5];
    var stem = (startStem + ((branch - 2) + 12) % 12) % 10;
    return { stem: stem, branch: branch, jeol: chosen };
  }

  function dayPillarOf(y, m, d) {
    var idx = ((jdn(y, m, d) + 49) % 60 + 60) % 60;
    return { stem: idx % 10, branch: idx % 12 };
  }

  function hourPillarOf(dayStem, hourIdx) {
    var startStem = (dayStem % 5) * 2;
    return { stem: (startStem + hourIdx) % 10, branch: hourIdx };
  }

  function sipseongOf(dayStem, otherStem) {
    var dE = STEM_ELEM[dayStem], oE = STEM_ELEM[otherStem];
    var rel = (oE - dE + 5) % 5;
    var samePolarity = (dayStem % 2) === (otherStem % 2);
    if (rel === 0) return samePolarity ? '비견' : '겁재';
    if (rel === 1) return samePolarity ? '식신' : '상관';
    if (rel === 2) return samePolarity ? '편재' : '정재';
    if (rel === 3) return samePolarity ? '편관' : '정관';
    return samePolarity ? '편인' : '정인';
  }

  function unsungOf(stem, branch) {
    var start = UNSUNG_START[stem];
    var dir = (stem % 2 === 0) ? 1 : -1;
    var idx = ((branch - start) * dir % 12 + 12) % 12;
    return UNSUNG[idx];
  }

  function elemOfStem(s) { return ELEMS[STEM_ELEM[s]]; }
  function elemOfBranch(b) { return ELEMS[BRANCH_ELEM[b]]; }

  /* ---------- 오행 / 강약 ---------- */
  function elementScores(pillars) {
    var sc = { '목': 0, '화': 0, '토': 0, '금': 0, '수': 0 };
    var valid = pillars.filter(function (p) { return p; });
    valid.forEach(function (p) {
      sc[ELEMS[STEM_ELEM[p.stem]]] += 1;
      sc[ELEMS[BRANCH_ELEM[p.branch]]] += 1;
      var jj = JIJANGGAN[p.branch];
      if (jj.length > 1) sc[ELEMS[STEM_ELEM[STEMS.indexOf(jj[1])]]] += 0.35;
      if (jj.length > 2) sc[ELEMS[STEM_ELEM[STEMS.indexOf(jj[2])]]] += 0.18;
    });
    var total = 0;
    ELEMS.forEach(function (e) { total += sc[e]; });
    var pct = {};
    ELEMS.forEach(function (e) { pct[e] = total ? Math.round(sc[e] / total * 1000) / 10 : 0; });
    return { score: sc, pct: pct, total: total };
  }

  function strengthOf(dayStem, elements, monthBranch) {
    var dE = STEM_ELEM[dayStem];
    var bi = ELEMS[dE];
    var in_ = ELEMS[(dE + 4) % 5];
    var sik = ELEMS[(dE + 1) % 5];
    var jae = ELEMS[(dE + 2) % 5];
    var gwan = ELEMS[(dE + 3) % 5];
    var sc = elements.score;
    var support = sc[bi] + sc[in_];
    var drain = sc[sik] + sc[jae] + sc[gwan];
    var monthElem = ELEMS[BRANCH_ELEM[monthBranch]];
    var raw = support / (support + drain || 1);
    var ratio = raw + ((monthElem === bi || monthElem === in_) ? 0.04 : -0.04);
    var label = ratio >= 0.56 ? '신강' : (ratio >= 0.47 ? '중화' : '신약');
    return {
      score: Math.round(ratio * 100), label: label,
      support: support, drain: drain,
      groups: { 비겁: sc[bi], 인성: sc[in_], 식상: sc[sik], 재성: sc[jae], 관성: sc[gwan] },
      names: { 비겁: bi, 인성: in_, 식상: sik, 재성: jae, 관성: gwan }
    };
  }

  function yongsinOf(dayStem, strength, elements, monthBranch) {
    var dE = STEM_ELEM[dayStem];
    var bi = ELEMS[dE], in_ = ELEMS[(dE + 4) % 5], sik = ELEMS[(dE + 1) % 5];
    var jae = ELEMS[(dE + 2) % 5], gwan = ELEMS[(dE + 3) % 5];
    var g = strength.groups;
    var yong, hee, gi, reason;
    if (strength.label === '신강') {
      var cands = [
        { e: gwan, n: gwan, role: '관성' },
        { e: jae, n: jae, role: '재성' },
        { e: sik, n: sik, role: '식상' }
      ].sort(function (a, b) { return a.e - b.e; });
      yong = cands[0].n; hee = cands[1].n; gi = bi;
      reason = '내 힘이 넘치는 편이라, 그 힘을 ' + cands[0].n + ' 쪽으로 써서 밖에다 풀어 놓는 것이 가장 시원해요';
    } else if (strength.label === '신약') {
      var c2 = [{ e: g['인성'], n: in_, role: '인성' }, { e: g['비겁'], n: bi, role: '비겁' }]
        .sort(function (a, b) { return a.e - b.e; });
      yong = c2[0].n; hee = c2[1].n; gi = gwan;
      reason = '내 힘이 여린 편이라, ' + c2[0].n + '의 도움을 받아 몸을 먼저 세우는 것이 순서예요';
    } else {
      var weakest = null;
      [bi, in_, sik, jae, gwan].forEach(function (e) {
        if (weakest === null || elements.score[e] < elements.score[weakest]) weakest = e;
      });
      yong = weakest; hee = ELEMS[(ELEMS.indexOf(weakest) + 1) % 5]; gi = ELEMS[(ELEMS.indexOf(weakest) + 2) % 5];
      reason = '기운이 고르게 잡혀 있어, 가장 옅은 ' + weakest + '을 채워 판을 고르게 만드는 것이 요점이에요';
    }
    // 조후 보정
    var monthElem = ELEMS[BRANCH_ELEM[monthBranch]];
    var hot = elements.score['화'] + (monthElem === '화' ? 1.5 : 0);
    var cold = elements.score['수'] + (monthElem === '수' ? 1.5 : 0);
    return { elem: yong, hee: hee, gi: gi, reason: reason, hot: hot, cold: cold };
  }

  function johuOf(elements, monthBranch, yongsin) {
    var monthElem = ELEMS[BRANCH_ELEM[monthBranch]];
    var temp, need, desc;
    if (['해', '자', '축'].indexOf(BRANCH_KO[monthBranch]) >= 0 || monthElem === '수') {
      temp = '한랭'; need = elements.score['화'] < 1.8 ? '화' : null;
      desc = '겨울 물기 속에서 태어난 사주예요. 기운이 차고 가라앉기 쉬워서, 따뜻한 기운(火)이 이 사주를 녹이고 움직이게 하는 열쇠가 돼요. 몸도 마음도 따뜻한 쪽을 곁에 두면 편안해져요.';
    } else if (['사', '오', '미'].indexOf(BRANCH_KO[monthBranch]) >= 0 || monthElem === '화') {
      temp = '조열'; need = elements.score['수'] < 1.8 ? '수' : null;
      desc = '한여름 열기 속에서 태어나 사주가 뜨거운 편이에요. 물기(水)로 열을 식히고 그늘을 만들어 주어야 오래갑니다. 급하게 달아오를 때 잠깐 쉬어 가는 습관이 보약이 돼요.';
    } else if (monthElem === '금') {
      temp = '청랭'; need = elements.score['화'] < 0.9 ? '화' : null;
      desc = '가을의 서늘한 기운 속에서 태어난 사주예요. 결단은 빠른데 정도 마르기 쉬워서, 따뜻한 기운(火)으로 사람을 품는 힘을 보태면 좋아요.';
    } else if (monthElem === '목') {
      temp = '온화'; need = elements.score['수'] < 1.4 ? '수' : null;
      desc = '봄의 부드러운 기운 속에서 태어난 사주예요. 물기(水)가 뿌리를 적셔 주면 성장의 결이 한층 곱게 잡힙니다.';
    } else {
      temp = '중온'; need = null;
      desc = '흙(土)의 계절에 태어나 사주의 온도가 무난하게 잡혀 있어요. 다만 흙이 마르지 않도록 물기(水)의 윤기를 잊지 않는 것이 좋아요.';
    }
    return { temp: temp, need: need, desc: desc };
  }

  function gyeokgukOf(dayStem, monthBranch, pillars) {
    var jj = JIJANGGAN[monthBranch];
    var stems = pillars.map(function (p) { return p ? p.stem : null; }).filter(function (v) { return v !== null; });
    var chosen = null, level = '';
    for (var i = 0; i < jj.length; i++) {
      var sIdx = STEMS.indexOf(jj[i]);
      if (stems.indexOf(sIdx) >= 0 && sIdx !== dayStem) {
        chosen = sIdx;
        level = i === 0 ? '정기' : (i === 1 ? '중기' : '여기');
        break;
      }
    }
    if (chosen === null) chosen = STEMS.indexOf(jj[0]);
    var ss = chosen === dayStem ? '비견' : sipseongOf(dayStem, chosen);
    var map = {
      '정관': '정관격', '편관': '편관격', '정재': '정재격', '편재': '편재격',
      '식신': '식신격', '상관': '상관격', '정인': '정인격', '편인': '편인격',
      '비견': '건록격', '겁재': '양인격'
    };
    var name = map[ss];
    var descs = {
      '정관격': '규칙과 질서, 약속을 몸으로 아는 사람이에요. 조직이나 제도 안에서 신뢰를 쌓는 힘이 크고, 맡은 자리를 조용히 지켜내는 성실함이 재산이 돼요. 다만 규칙에 눌려 나를 너무 낮추면 그 그릇이 오히려 작아져요.',
      '편관격': '압박을 이겨 내는 결단과 추진력이 남다른 사람이에요. 어려운 판을 맡아 뒤집는 데 재주가 있어 전문직·기술직·현장에서 존재감이 커요. 힘을 세게 쓰는 만큼 화를 다스리는 연습이 평생의 숙제예요.',
      '정재격': '성실하게 모으고 정확하게 관리하는 재능이 중심에 있어요. 숫자와 약속에 강하고, 맡긴 일을 끝까지 책임져요. 한 우물에서 튼튼하게 커지는 대신, 큰 판에 뛰어드는 과감함은 일부러 연습해야 자라요.',
      '편재격': '사람과 판을 읽어 이익을 만드는 감각이 타고났어요. 한곳에 묶이기보다 여러 길을 열어 두는 편이 재능에 맞고, 인맥이 곧 돈이 돼요. 다만 물이 빨리 드나드는 만큼 새는 곳을 막는 관리가 관건이에요.',
      '식신격': '만들고 먹이고 나누는 기운이 중심이에요. 꾸준히 결과물을 쌓는 힘과 편안한 품이 사람을 모읍니다. 편안함에 머물지 않도록 목표를 하나 정해 두면 그 그릇이 크게 열려요.',
      '상관격': '재주와 표현력, 남과 다른 시선이 중심이에요. 기존 틀을 “왜 그래야 하지?” 하고 의심하며 더 나은 방법을 찾는 힘이 있어 기술·창작·기획에서 빛나요. 말이 규칙을 넘어서지 않게 절제하면 그릇이 커져요.',
      '정인격': '배우고 보살피고 신뢰를 쌓는 힘이 중심이에요. 공부와 자격, 스승의 인연이 두텁고 오래 배우는 사람의 그릇이에요. 받는 쪽에만 머물지 않고 베푸는 쪽으로 넘어갈 때 운이 크게 열려요.',
      '편인격': '남다른 직관과 깊이 파고드는 탐구심이 중심이에요. 한 우물을 파는 기술과 특별한 지식에서 두각을 나타냅니다. 생각이 많아 몸이 늦어지지 않도록, 먼저 움직이는 습관이 약이 돼요.',
      '건록격': '내 힘으로 서는 자립의 그릇이에요. 남에게 기대지 않고 스스로 길을 여는 힘이 강해서, 조직보다 내 사업이나 전문 영역에서 더 크게 쓰여요. 함께 가는 법을 익히면 그 힘이 두 배가 돼요.',
      '양인격': '칼날 같은 결단과 강한 생명력이 중심이에요. 위기를 돌파하는 힘은 탁월하지만, 그 칼을 어디에 쓸지가 평생의 숙제예요. 전문 기술과 규율 있는 조직이 칼집 역할을 해 줘요.'
    };
    var easy = {
      '정관격': '규칙과 신뢰로 서는 그릇', '편관격': '압박을 뚫고 크는 그릇', '정재격': '꾸준히 모아 키우는 그릇',
      '편재격': '판을 키우는 그릇', '식신격': '만들어 내는 그릇', '상관격': '틀을 깨는 재주꾼의 그릇',
      '정인격': '배움으로 크는 그릇', '편인격': '한 우물을 파는 그릇', '건록격': '내 힘으로 서는 그릇', '양인격': '칼을 쓰는 전문가의 그릇'
    };
    return {
      name: name, sipseong: ss, stem: chosen, level: level, monthBranch: monthBranch,
      easy: easy[name] || '월지의 기운이 중심을 이루는 그릇',
      desc: descs[name] || '월지의 기운이 사주의 중심을 이룹니다.'
    };
  }

  /* ---------- 신살 ---------- */
  var CHEONEUL = { 0: [1, 7], 4: [1, 7], 6: [1, 7], 1: [0, 8], 5: [0, 8], 2: [11, 9], 3: [11, 9], 8: [3, 5], 9: [3, 5], 7: [2, 6] };
  var MUNCHANG = { 0: 5, 1: 6, 2: 8, 3: 9, 4: 8, 5: 9, 6: 11, 7: 0, 8: 2, 9: 3 };
  var HYUNCHIM = { 0: 6, 1: 6, 2: 2, 3: 7, 4: 4, 5: 4, 6: 10, 7: 9, 8: 0, 9: 8 };
  var YANGIN = { 0: 3, 1: 4, 2: 6, 3: 7, 4: 6, 5: 7, 6: 9, 7: 10, 8: 0, 9: 1 };

  function samhapGroup(branch) {
    if ([8, 0, 4].indexOf(branch) >= 0) return { name: '수국(水局)', branches: [8, 0, 4], dohwa: 9, yeokma: 2, hwagae: 4, jangseong: 0 };
    if ([2, 6, 10].indexOf(branch) >= 0) return { name: '화국(火局)', branches: [2, 6, 10], dohwa: 3, yeokma: 8, hwagae: 10, jangseong: 6 };
    if ([5, 9, 1].indexOf(branch) >= 0) return { name: '금국(金局)', branches: [5, 9, 1], dohwa: 6, yeokma: 11, hwagae: 1, jangseong: 9 };
    return { name: '목국(木局)', branches: [11, 3, 7], dohwa: 0, yeokma: 5, hwagae: 7, jangseong: 3 };
  }

  function gongmangOf(dayStem, dayBranch) {
    var start = (dayBranch - dayStem + 12) % 12;
    return [(start + 10) % 12, (start + 11) % 12];
  }

  var SINSAL_DESC = {
    '천을귀인': '하늘의 은덕. 어려울 때 돕는 사람이 나타나고, 큰 일을 작게 넘기는 힘이 있어요.',
    '문창귀인': '글과 말의 재능. 문서·기획·교육에서 빛나고, 배움의 길이 열려 있어요.',
    '역마살': '움직임의 별. 한자리에 머무는 것보다 옮겨 다닐 때 길이 열려요.',
    '도화살': '사람을 끄는 힘. 인기와 매력이 따르지만, 관계의 선은 스스로 그어야 해요.',
    '화개살': '고요한 예술성과 종교성. 혼자 깊이 파고드는 힘이고, 외로움과 함께 지혜가 와요.',
    '장성살': '장군의 별. 맡으면 끝까지 밀어붙이는 힘과 책임감이 있어요.',
    '백호대살': '기세가 센 별. 크게 부딪히고 크게 이기는 힘이 있으니, 혈기만 다스리면 큰 담력이 돼요.',
    '양인살': '날카로운 칼날. 결단이 빠르고 추진력이 강하니, 혼자 결정만 피하면 큰 힘이 돼요.',
    '홍염살': '은근한 매력. 분위기로 사람을 움직이는 힘이 있고 인연이 잦아요.',
    '공망': '비어 있는 자리. 그 자리의 인연과 재물은 붙잡을수록 멀어지고, 비워 둘 때 편해져요.',
    '귀문관살': '예민한 촉. 직감이 뛰어나지만 생각이 꼬이지 않도록 몸을 움직여 풀어야 해요.',
    '천라지망': '얽힌 그물. 답답한 시기가 오지만 끈기로 지나가면 크게 열려요.'
  };

  function sinsalOf(chart) {
    var out = [];
    var dayStem = chart.pillars.day.stem, dayBranch = chart.pillars.day.branch;
    var yearBranch = chart.pillars.year.branch;
    var branches = [];
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      if (chart.pillars[k]) branches.push({ k: k, b: chart.pillars[k].branch });
    });
    var used = {};
    function add(name, where) {
      where = PILLAR_LABEL[where] || where;
      if (used[name]) {
        if (used[name].where.indexOf(where) < 0) used[name].where += '·' + where;
        return;
      }
      var entry = { name: name, where: where, desc: SINSAL_DESC[name] || '' };
      used[name] = entry;
      out.push(entry);
    }
    var ce = CHEONEUL[dayStem] || [];
    branches.forEach(function (x) { if (ce.indexOf(x.b) >= 0) add('천을귀인', x.k); });
    if (branches.some(function (x) { return x.b === MUNCHANG[dayStem]; })) add('문창귀인', '원국');
    var g1 = samhapGroup(yearBranch), g2 = samhapGroup(dayBranch);
    branches.forEach(function (x) {
      if (x.b === g1.yeokma || x.b === g2.yeokma) add('역마살', x.k);
      if (x.b === g1.dohwa || x.b === g2.dohwa) add('도화살', x.k);
      if (x.b === g1.hwagae || x.b === g2.hwagae) add('화개살', x.k);
      if (x.b === g1.jangseong || x.b === g2.jangseong) add('장성살', x.k);
    });
    if (branches.some(function (x) { return x.b === YANGIN[dayStem]; })) add('양인살', '원국');
    if (branches.some(function (x) { return x.b === HYUNCHIM[dayStem]; })) add('홍염살', '원국');
    var gm = gongmangOf(dayStem, dayBranch);
    if (branches.some(function (x) { return gm.indexOf(x.b) >= 0; })) add('공망', '원국');
    // 백호
    var baekho = [[0, 4], [1, 7], [2, 10], [3, 1], [4, 4], [5, 7], [6, 10], [7, 1], [8, 4], [9, 7]];
    baekho.forEach(function (pair) {
      if (dayStem === pair[0] && dayBranch === pair[1]) add('백호대살', '일주');
    });
    // 귀문관살
    var gwimun = [[0, 9], [1, 6], [2, 7], [3, 8], [4, 11], [5, 10]];
    for (var i = 0; i < branches.length; i++) {
      for (var j = i + 1; j < branches.length; j++) {
        var a = branches[i].b, b = branches[j].b;
        if (gwimun.some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); })) add('귀문관살', '원국');
      }
    }
    return out;
  }

  /* ---------- 합충형파해 ---------- */
  var CHEONGAN_HAP = [[0, 5, '토'], [1, 6, '금'], [2, 7, '수'], [3, 8, '목'], [4, 9, '화']];
  var JIJI_YUKHAP = [[0, 1, '토'], [2, 11, '목'], [3, 10, '화'], [4, 9, '금'], [5, 8, '수'], [6, 7, '토']];
  var JIJI_CHUNG = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];
  var JIJI_HYUNG = [[2, 5, 8], [1, 10, 7], [0, 3]];
  var JIJI_PA = [[0, 9], [3, 6], [4, 1], [5, 8], [2, 11], [7, 10]];
  var JIJI_HAE = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
  var SAMHAP = [[8, 0, 4, '수'], [11, 3, 7, '목'], [2, 6, 10, '화'], [5, 9, 1, '금']];

  var PILLAR_LABEL = { year: '년주', month: '월주', day: '일주', hour: '시주' };

  function relationsOf(chart) {
    var res = { hap: [], chung: [], hyung: [], pa: [], hae: [], samhap: [] };
    var ps = [];
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      if (chart.pillars[k]) ps.push({ k: k, s: chart.pillars[k].stem, b: chart.pillars[k].branch });
    });
    for (var i = 0; i < ps.length; i++) {
      for (var j = i + 1; j < ps.length; j++) {
        var A = ps[i], B = ps[j];
        CHEONGAN_HAP.forEach(function (h) {
          if ((A.s === h[0] && B.s === h[1]) || (A.s === h[1] && B.s === h[0]))
            res.hap.push({ type: '천간합', a: A.k, b: B.k, text: STEMS[A.s] + STEMS[B.s] + ' 합(化' + h[2] + ')', elem: h[2] });
        });
        JIJI_YUKHAP.forEach(function (h) {
          if ((A.b === h[0] && B.b === h[1]) || (A.b === h[1] && B.b === h[0]))
            res.hap.push({ type: '육합', a: A.k, b: B.k, text: BRANCHES[A.b] + BRANCHES[B.b] + ' 육합(化' + h[2] + ')', elem: h[2] });
        });
        JIJI_CHUNG.forEach(function (c) {
          if ((A.b === c[0] && B.b === c[1]) || (A.b === c[1] && B.b === c[0]))
            res.chung.push({ a: A.k, b: B.k, text: BRANCHES[A.b] + BRANCHES[B.b] + ' 충' });
        });
        JIJI_PA.forEach(function (c) {
          if ((A.b === c[0] && B.b === c[1]) || (A.b === c[1] && B.b === c[0]))
            res.pa.push({ a: A.k, b: B.k, text: BRANCHES[A.b] + BRANCHES[B.b] + ' 파' });
        });
        JIJI_HAE.forEach(function (c) {
          if ((A.b === c[0] && B.b === c[1]) || (A.b === c[1] && B.b === c[0]))
            res.hae.push({ a: A.k, b: B.k, text: BRANCHES[A.b] + BRANCHES[B.b] + ' 해' });
        });
      }
    }
    JIJI_HYUNG.forEach(function (trip) {
      if (trip.length === 3) {
        var found = trip.map(function (b) { return ps.filter(function (p) { return p.b === b; }).map(function (p) { return p.k; }); });
        if (found[0].length && found[1].length && found[2].length)
          res.hyung.push({ text: trip.map(function (b) { return BRANCHES[b]; }).join('') + ' 삼형' });
        else {
          var pairs = [[0, 1], [1, 2], [0, 2]];
          pairs.forEach(function (pr) {
            if (found[pr[0]].length && found[pr[1]].length)
              res.hyung.push({ text: BRANCHES[trip[pr[0]]] + BRANCHES[trip[pr[1]]] + ' 형' });
          });
        }
      } else {
        if (ps.some(function (p) { return p.b === trip[0]; }) && ps.some(function (p) { return p.b === trip[1]; }))
          res.hyung.push({ text: BRANCHES[trip[0]] + BRANCHES[trip[1]] + ' 형' });
      }
    });
    SAMHAP.forEach(function (g) {
      var have = g.slice(0, 3).filter(function (b) { return ps.some(function (p) { return p.b === b; }); });
      if (have.length === 3) res.samhap.push({ text: g.slice(0, 3).map(function (b) { return BRANCHES[b]; }).join('') + ' 삼합(' + g[3] + '국)' });
      else if (have.length === 2) res.samhap.push({ text: have.map(function (b) { return BRANCHES[b]; }).join('') + ' 반합(' + g[3] + '기)' });
    });
    return res;
  }

  /* ---------- 대운 ---------- */
  function daewoonOf(chart) {
    var ps = chart.pillars;
    var yStem = ps.year.stem;
    var yangYear = (yStem % 2 === 0);
    var male = chart.gender === 'M';
    var forward = (yangYear && male) || (!yangYear && !male);
    var birth = chart.solar;
    var target = birth.y * 10000 + birth.m * 100 + birth.d + (birth.hour || 0) / 24;
    var jeols = getAllJeol(birth.y);
   var baseline = null, next = null;
    for (var i = 0; i < jeols.length; i++) {
      var t = jeols[i];
      var v = t.y * 10000 + t.m * 100 + t.d + t.hour / 24;
      if (v <= target) baseline = { v: v, t: t };
      else { next = { v: v, t: t }; break; }
    }
    var days = next && baseline ? (next.v - baseline.v) : 30;
    // 정확한 일수: 절기 JD 차이
    var jb = jdHour(baseline.t.y, baseline.t.m, baseline.t.d, baseline.t.hour);
    var jn = jdHour(next.t.y, next.t.m, next.t.d, next.t.hour);
    var jb2 = jdHour(birth.y, birth.m, birth.d, birth.hour || 12);
    var diffDays = forward ? (jn - jb2) : (jb2 - jb);
    var startAge = Math.max(1, Math.round(diffDays / 3));
    var list = [];
    var mStem = ps.month.stem, mBranch = ps.month.branch;
    for (var k = 0; k < 9; k++) {
      var delta = (k + 1) * (forward ? 1 : -1);
      var s = ((mStem + delta) % 10 + 10) % 10;
      var b = ((mBranch + delta) % 12 + 12) % 12;
      var startY = birth.y + startAge + k * 10;
      list.push({
        idx: k, startAge: startAge + k * 10, endAge: startAge + k * 10 + 9,
        startYear: startY, endYear: startY + 9,
        stem: s, branch: b, label: STEMS[s] + BRANCHES[b],
        sipseong: sipseongOf(ps.day.stem, s),
        unsung: unsungOf(ps.day.stem, b),
        elem: ELEMS[STEM_ELEM[s]]
      });
    }
    return { forward: forward, startAge: startAge, diffDays: Math.round(diffDays * 10) / 10, list: list };
  }

  /* ---------- 운 점수 ---------- */
  function scoreOfElements(chart, stemsBranches, extra) {
    // stemsBranches: [{s,b}] 운의 간지들
    var y = chart.yongsin, E = chart.elements;
    var score = 55;
    stemsBranches.forEach(function (x) {
      var se = ELEMS[STEM_ELEM[x.s]], be = ELEMS[BRANCH_ELEM[x.b]];
      [se, be].forEach(function (e) {
        if (e === y.elem) score += 8;
        else if (e === y.hee) score += 5;
        else if (e === y.gi) score -= 6;
        else if (E.pct[e] < 8) score += 3;
      });
    });
    if (extra) score += extra;
    // 사주와의 충·합
    return Math.max(38, Math.min(96, Math.round(score)));
  }

  function seunOf(chart, year) {
    var s = ((year - 4) % 10 + 10) % 10;
    var b = ((year - 4) % 12 + 12) % 12;
    var score = scoreOfElements(chart, [{ s: s, b: b }]);
    // 일지와의 관계
    var db = chart.pillars.day.branch;
    if (JIJI_CHUNG.some(function (c) { return (c[0] === b && c[1] === db) || (c[1] === b && c[0] === db); })) score -= 7;
    if (JIJI_YUKHAP.some(function (c) { return (c[0] === b && c[1] === db) || (c[1] === b && c[0] === db); })) score += 5;
    var ung = unsungOf(chart.pillars.day.stem, b);
    if (['장생', '관대', '제왕'].indexOf(ung) >= 0) score += 5;
    if (['사', '묘', '절'].indexOf(ung) >= 0) score -= 5;
    score = Math.max(35, Math.min(97, score));
    return {
      year: year, stem: s, branch: b, label: STEMS[s] + BRANCHES[b],
      sipseong: sipseongOf(chart.pillars.day.stem, s), unsung: ung, score: score,
      isSamjae: chart.samjae && chart.samjae.years.indexOf(year) >= 0
    };
  }

  function samjaeOf(yearBranch, baseYear) {
    var g = samhapGroup(yearBranch);
    var names = ['申子辰', '巳酉丑', '寅午戌', '亥卯未'];
    // 삼재: 신자진생→인묘진, 사유축생→해자축, 인오술생→신유술, 해묘미생→사오미
    var groups = {
      '申子辰': [2, 3, 4], '巳酉丑': [11, 0, 1], '寅午戌': [8, 9, 10], '亥卯未': [5, 6, 7]
    };
    var key = g.name.indexOf('수') >= 0 ? '申子辰' : (g.name.indexOf('금') >= 0 ? '巳酉丑' : (g.name.indexOf('화') >= 0 ? '寅午戌' : '亥卯未'));
    var bs = groups[key];
    var years = [], y;
    for (y = baseYear - 12; y <= baseYear + 90; y++) {
      var b = ((y - 4) % 12 + 12) % 12;
      if (bs.indexOf(b) >= 0) years.push(y);
    }
    return { group: key, branches: bs, years: years, upcoming: years.filter(function (v) { return v >= baseYear; }) };
  }

  // 연속 3년이 모두 삼재 지지인지 확인하고, fromYear 이후 첫 삼재 3년을 찾는다.
  function samjaeWindowOf(branches, fromYear) {
    function allIn(y) {
      for (var k = 0; k < 3; k++) {
        var b = ((y + k - 4) % 12 + 12) % 12;
        if (branches.indexOf(b) < 0) return false;
      }
      return true;
    }
    for (var y = fromYear; y <= fromYear + 13; y++) {
      if (allIn(y)) return [y, y + 1, y + 2];
    }
    return null;
  }

  /* ---------- 궁합 ---------- */
  function compatibility(a, b) {
    var detail = [];
    var score = 52;
    var aStem = a.pillars.day.stem, bStem = b.pillars.day.stem;
    var aBranch = a.pillars.day.branch, bBranch = b.pillars.day.branch;
    var aE = STEM_ELEM[aStem], bE = STEM_ELEM[bStem];
    var rel = (aE - bE + 5) % 5;
    var relText;
    if (rel === 0) { score += 4; relText = '두 사람의 중심 글자가 같은 기운(' + ELEMS[aE] + ')으로 나란히 서 있어요. 말이 통하고 취향이 닮아 편안하지만, 같은 곳에서 부딪히면 먼저 물러서는 쪽이 없어요.'; }
    else if (rel === 1) { score += 13; relText = '한쪽이 다른 쪽을 살려 주는 사이(상생)예요. ' + ELEMS[bE] + '이 ' + ELEMS[aE] + '을 길러 주는 흐름이라, 함께 있으면 서로가 조금씩 커져요.'; }
    else if (rel === 4) { score += 11; relText = '한쪽이 다른 쪽을 살려 주는 사이(상생)예요. ' + ELEMS[aE] + '이 ' + ELEMS[bE] + '을 도와서, 힘을 보태는 쪽과 받는 쪽이 자연스럽게 나뉩니다.'; }
    else if (rel === 2) { score += 2; relText = '서로 다른 결을 가진 사이라 각자의 방식을 지키려 해요. ' + ELEMS[aE] + '과 ' + ELEMS[bE] + '이 부딪히지 않도록, 존중의 거리를 정하는 것이 오래 가는 비결이에요.'; }
    else { score -= 4; relText = '한쪽이 다른 쪽을 누르는 사이(상극)예요. 부딪힘이 잦을 수 있지만, 그 긴장이 서로를 단단하게 만들기도 해요. 말투와 속도를 맞추는 노력이 필요해요.'; }
    detail.push({ title: '중심 기운(일간)이 만나면', text: relText });

    var hapStems = CHEONGAN_HAP.some(function (h) { return (h[0] === aStem && h[1] === bStem) || (h[1] === aStem && h[0] === bStem); });
    if (hapStems) { score += 13; detail.push({ title: '두 글자가 끌어당겨요(천간합)', text: STEMS[aStem] + '과 ' + STEMS[bStem] + '이 서로 끌어당기는 짝(천간합)을 이뤄요. 처음 만난 순간부터 낯설지 않은 인연으로, 시간이 갈수록 정도 깊어져요.' }); }

    var jiji = '';
    if (JIJI_YUKHAP.some(function (h) { return (h[0] === aBranch && h[1] === bBranch) || (h[1] === aBranch && h[0] === bBranch); })) {
      score += 9; jiji = '배우자 자리가 서로 딱 맞물려요(육합). 살을 맞댄 듯 가까운 사이로, 함께 있는 시간이 곧 안식이 돼요.';
    } else if (JIJI_CHUNG.some(function (h) { return (h[0] === aBranch && h[1] === bBranch) || (h[1] === aBranch && h[0] === bBranch); })) {
      score -= 11; jiji = '배우자 자리가 부딪혀요(충). 생활 리듬과 고집이 달라서, 애정과 별개로 사는 방식을 맞추는 대화가 꼭 필요해요.';
    } else if (JIJI_HYUNG.some(function (h) { return (h[0] === aBranch && h[1] === bBranch) || (h[1] === aBranch && h[0] === bBranch); })) {
      score -= 5; jiji = '배우자 자리가 서로를 긁는 사이(형)예요. 서운함이 쌓이기 쉬우니, 작은 감정을 그때그때 말로 꺼내는 습관이 약이 돼요.';
    } else if (JIJI_HAE.some(function (h) { return (h[0] === aBranch && h[1] === bBranch) || (h[1] === aBranch && h[0] === bBranch); })) {
      score -= 3; jiji = '배우자 자리 사이에 작은 틈(해)이 있어요. 은근한 오해가 생기기 쉬우니, 짐작 대신 물어보는 대화가 필요해요.';
    } else {
      score += 3; jiji = '배우자 자리가 서로 무난하게 놓여 있어요. 큰 마찰 없이 오래 지낼 수 있는 배치예요.';
    }
    detail.push({ title: '배우자 자리(일지)가 만나면', text: jiji });

    // 오행 보완
    var need = function (x, y) {
      var cnt = 0;
      ELEMS.forEach(function (e) {
        if (x.elements.pct[e] < 8 && y.elements.pct[e] >= 18) cnt++;
      });
      return cnt;
    };
    var comp = need(a, b) + need(b, a);
    if (comp >= 2) { score += 12; detail.push({ title: '서로 채워 주는 기운(오행)', text: '두 사주가 서로의 빈자리를 채워 줘요. 한 사람이 가진 기운이 다른 사람에게 없던 것이라, 함께하면 생활이 한결 풍성해져요.' }); }
    else if (comp === 1) { score += 6; detail.push({ title: '서로 채워 주는 기운(오행)', text: '한쪽의 부족한 기운을 다른 쪽이 조금 채워 주는 사이예요. 무난하지만 취향 차이는 스스로 메워 가야 해요.' }); }
    else { detail.push({ title: '서로 채워 주는 기운(오행)', text: '두 사주의 기운이 비슷하게 겹쳐요. 편안한 대신 자극이 적으니, 함께 새로운 것을 시도해 보면 좋아요.' }); }

    // 음양
    var aY = aStem % 2, bY = bStem % 2;
    if (aY !== bY) { score += 4; detail.push({ title: '음과 양의 짝', text: '한쪽은 양, 한쪽은 음이라 서로의 빈 결을 채워요. 밀고 당기는 리듬이 자연스러워요.' }); }
    else { score -= 2; detail.push({ title: '음과 양의 짝', text: '두 사람의 중심 글자가 같은 음양이라 닮은 점이 많아요. 대신 주도권 다툼이 생기기 쉬우니 순서를 정해 두면 좋아요.' }); }

    score = Math.max(28, Math.min(98, Math.round(score)));
    var grade = score >= 90 ? '천생연분' : score >= 80 ? '아주 좋은 인연' : score >= 70 ? '좋은 인연' : score >= 60 ? '무난한 인연' : score >= 50 ? '노력이 필요한 인연' : '조율이 필요한 인연';
    return { score: score, grade: grade, detail: detail };
  }

  /* ---------- 오늘의 운 ---------- */
  var SIPSUNG_DAY_TEXT = {
    '비견': { key: '나', tone: '내 힘으로 밀어붙이는 날', money: '내 돈이 내 뜻대로 움직이기 어려운 날이에요. 같이 쓰는 돈은 메모를 남겨 두세요.', people: '동료와 어깨를 나란히 하면 힘이 돼요. 주도권 다툼만 피하면 좋아요.', health: '기운이 넘쳐 무리하기 쉬운 날이에요. 어깨와 목의 긴장을 풀어 주세요.', work: '혼자 결정하기보다 동료의 의견을 한 번 더 듣는 편이 이겨요.' },
    '겁재': { key: '경쟁', tone: '빼앗기고 빼앗는 날', money: '지출이 새기 쉬운 날이에요. 큰 결제는 하루만 미뤄 보세요.', people: '가까운 사람과 돈 이야기가 나오면 선을 그어 두세요.', health: '예상치 못한 피로가 몰려와요. 점심 이후에 잠깐 쉬어 가세요.', work: '남의 일을 대신 떠안기 쉬운 날이에요. 할 일의 경계를 분명히 하세요.' },
    '식신': { key: '여유', tone: '먹고 나누며 채워지는 날', money: '작지만 확실한 수입이 붙어요. 식비나 취미에 쓰는 돈은 오히려 복이 돼요.', people: '웃는 얼굴이 사람을 불러요. 먼저 건네는 한마디가 커요.', health: '소화가 좋고 입맛이 도는 날이에요. 다만 과식은 금물이에요.', work: '꾸준히 만들어 온 것이 드러나요. 결과물을 정리해 두세요.' },
    '상관': { key: '표현', tone: '말과 재주가 빛나는 날', money: '아이디어가 돈이 되는 날이에요. 다만 즉흥 결제는 피하세요.', people: '말이 칼이 되기 쉬운 날이에요. 농담의 끝을 한 번 더 살펴보세요.', health: '신경이 곤두서고 잠이 얕아져요. 저녁 카페인을 줄이세요.', work: '개선안을 내기 좋은 날이에요. 윗사람 앞에서는 표현을 부드럽게 하면 좋아요.' },
    '편재': { key: '기회', tone: '큰 물이 들어오는 날', money: '뜻밖의 수입이나 제안이 와요. 조건을 꼼꼼히 확인하세요.', people: '새로운 인연이 힌트를 줘요. 모임이 있다면 나가 보세요.', health: '바빠서 끼니를 거르기 쉬운 날이에요. 물 한 잔이라도 챙기세요.', work: '판이 크게 움직여요. 작은 실무보다 큰 그림을 보세요.' },
    '정재': { key: '실속', tone: '손에 잡히는 것이 남는 날', money: '꼼꼼한 관리가 빛을 봐요. 정산·납부·계약 확인에 좋은 날이에요.', people: '약속을 지키는 성실함이 신뢰를 만들어요.', health: '허리가 무거운 날이에요. 오래 앉아 있었다면 일어나 걸으세요.', work: '서류와 숫자 업무가 잘 풀려요. 미뤄 둔 정리를 하세요.' },
    '편관': { key: '압박', tone: '밀려오는 것을 견디는 날', money: '예상 밖의 지출이나 독촉이 올 수 있어요. 당황하지 마세요.', people: '강한 사람과 부딪힐 수 있어요. 한발 물러서면 길이 보여요.', health: '긴장으로 혈압과 어깨가 올라가요. 숨을 크게 쉬세요.', work: '어려운 일이 배정되는 날이에요. 순서를 쪼개 하나씩 처리하세요.' },
    '정관': { key: '질서', tone: '규칙 안에서 인정받는 날', money: '정당한 대가가 따라와요. 부당한 이득은 피하세요.', people: '윗사람이나 기관과의 일이 잘 풀려요. 예의가 곧 무기예요.', health: '규칙적인 생활이 몸을 살려요. 늦은 밤을 줄이세요.', work: '보고·승인·공식 절차에 좋은 날이에요. 문서를 정확히 하세요.' },
    '편인': { key: '직관', tone: '혼자만의 생각이 깊어지는 날', money: '충동구매 대신 정보를 모으는 날로 쓰세요.', people: '말수가 줄어 오해를 살 수 있어요. 한마디 덧붙이세요.', health: '잠이 얕고 생각이 많아져요. 잠들기 전에 화면을 멀리하세요.', work: '집중이 잘 되는 대신 흐름이 끊기기 쉬워요. 시간을 정해 두세요.' },
    '정인': { key: '배움', tone: '도움과 배움이 들어오는 날', money: '윗사람의 지원이나 예상 밖의 도움이 있어요.', people: '스승이나 선배의 조언이 값진 날이에요. 연락해 보세요.', health: '몸이 회복되는 날이에요. 따뜻한 차 한 잔이 좋아요.', work: '공부·자격·문서 업무에 길해요. 배운 것을 정리하세요.' }
  };

  var ELEM_DIR = { '목': '동쪽', '화': '남쪽', '토': '중앙(또는 남서)', '금': '서쪽', '수': '북쪽' };
  var ELEM_COLOR = { '목': '청록색·연두색', '화': '붉은 기운의 주홍·자주', '토': '누런 황토색·베이지', '금': '흰색·은색', '수': '짙은 남색·검정' };

  function dayFortune(chart, date) {
    var y = date.y, m = date.m, d = date.d;
    var dp = dayPillarOf(y, m, d);
    var ps = chart.pillars;
    var ss = sipseongOf(ps.day.stem, dp.stem);
    var rel = ELEMS[STEM_ELEM[dp.stem]];
    var info = SIPSUNG_DAY_TEXT[ss] || SIPSUNG_DAY_TEXT['비견'];
    var score = 62;
    var good = ['정관', '정재', '정인', '식신'];
    var bad = ['편관', '상관', '겁재'];
    if (good.indexOf(ss) >= 0) score += 11;
    if (bad.indexOf(ss) >= 0) score -= 9;
    if (rel === chart.yongsin.elem) score += 7;
    else if (rel === chart.yongsin.hee) score += 4;
    else if (rel === chart.yongsin.gi) score -= 5;
    var db = ps.day.branch;
    var hap = JIJI_YUKHAP.some(function (h) { return (h[0] === dp.branch && h[1] === db) || (h[1] === dp.branch && h[0] === db); });
    var chung = JIJI_CHUNG.some(function (h) { return (h[0] === dp.branch && h[1] === db) || (h[1] === dp.branch && h[0] === db); });
    if (hap) score += 6;
    if (chung) score -= 8;
    var ung = unsungOf(ps.day.stem, dp.branch);
    if (['장생', '관대', '제왕'].indexOf(ung) >= 0) score += 6;
    if (['사', '묘', '절'].indexOf(ung) >= 0) score -= 6;
    if (['목욕', '태', '양', '쇠'].indexOf(ung) >= 0) score += 1;
    score = Math.max(34, Math.min(97, score));

    // 세운·월운
    var seun = seunOf(chart, y);
    var mp = monthPillarOf(y, m, d, 12, yearPillarOf(y, m, d, 12).stem);
    var monthSipseong = sipseongOf(ps.day.stem, mp.stem);

    // 세부 점수
    var sub = {
      money: clamp(score + (['편재', '정재'].indexOf(ss) >= 0 ? 8 : (['겁재', '비견'].indexOf(ss) >= 0 ? -7 : 0)) + (rel === chart.yongsin.elem ? 3 : 0)),
      people: clamp(score + (['정관', '식신', '정인'].indexOf(ss) >= 0 ? 7 : (['편관', '상관'].indexOf(ss) >= 0 ? -8 : 0))),
      health: clamp(score + (['편인', '편관', '겁재'].indexOf(ss) >= 0 ? -9 : 4) + (['사', '묘', '절'].indexOf(ung) >= 0 ? -4 : 0)),
      work: clamp(score + (['정관', '상관', '식신'].indexOf(ss) >= 0 ? 6 : 0))
    };

    var keywords = [info.key];
    var kw2 = { '목': '성장', '화': '열정', '토': '안정', '금': '결단', '수': '지혜' }[rel];
    keywords.push(kw2);
    if (score >= 78) keywords.push('순풍');
    else if (score >= 60) keywords.push('균형');
    else keywords.push('정돈');
    if (['장생', '관대', '제왕'].indexOf(ung) >= 0) keywords[2] = '기세';
    if (chung) keywords[2] = '주의';
    if (['정재', '정관', '정인', '식신'].indexOf(ss) >= 0) keywords[2] = '실속';

    var luckElem = chart.yongsin.elem;
    var tips = {
      dir: ELEM_DIR[luckElem],
      color: ELEM_COLOR[luckElem],
      action: {
        '목': '아침에 밖으로 나가 걸으세요. 초록 잎을 눈에 담는 것만으로 기운이 돕니다.',
        '화': '햇빛을 오래 쬐고, 따뜻한 차나 국물로 몸을 데우세요. 사람을 만나 웃는 일이 약이 돼요.',
        '토': '손으로 무언가를 정리하세요. 책상 정리, 화분 손질, 산책이 흙의 기운을 채웁니다.',
        '금': '미뤄 둔 결단을 하나 내리세요. 단정한 옷차림과 정리의 힘이 운을 불러요.',
        '수': '물을 자주 마시고, 조용한 곳에서 십 분만 눈을 감으세요. 밤 물가나 음악이 도움이 돼요.'
      }[luckElem],
      number: { '목': 3, '화': 2, '토': 5, '금': 4, '수': 1 }[luckElem]
    };

    return {
      date: date, dayPillar: dp, label: STEMS[dp.stem] + BRANCHES[dp.branch],
      sipseong: ss, unsung: ung, score: score, sub: sub,
      keywords: keywords.slice(0, 3), info: info,
      seun: seun, monthSipseong: monthSipseong, monthLabel: STEMS[mp.stem] + BRANCHES[mp.branch],
      tips: tips, hap: hap, chung: chung, rel: rel
    };
  }

  function clamp(v) { return Math.max(30, Math.min(98, Math.round(v))); }

  /* ---------- chart 빌더 ---------- */
  function buildChart(input) {
    // input: {year, month, day, isLunar, isLeap, hourIdx(null|0-11), gender:'M'|'F'}
    var solar;
    if (input.isLunar) {
      var lo = lunarToSolar(input.year, input.month, input.day, !!input.isLeap);
      if (!lo) throw new Error('음력 날짜를 변환할 수 없습니다.');
      solar = { y: lo.y, m: lo.m, d: lo.d };
    } else {
      solar = { y: input.year, m: input.month, d: input.day };
    }
    var hourIdx = (input.hourIdx === null || input.hourIdx === undefined) ? null : input.hourIdx;
    var hour = hourIdx === null ? 12 : (hourIdx === 0 ? 0.5 : hourIdx * 2 + 1);

    var yp = yearPillarOf(solar.y, solar.m, solar.d, hour);
    var mp = monthPillarOf(solar.y, solar.m, solar.d, hour, yp.stem);

    // 자시(23~01)는 다음 날 일주 적용
    var dd = solar.d, dm = solar.m, dy = solar.y;
    if (hourIdx === 0) {
      var nx = jdnToSolar(jdn(solar.y, solar.m, solar.d) + 1);
      dd = nx.d; dm = nx.m; dy = nx.y;
    }
    var dp = dayPillarOf(dy, dm, dd);
    var hp = hourIdx === null ? null : hourPillarOf(dp.stem, hourIdx);

    var pillars = { year: { stem: yp.stem, branch: yp.branch }, month: { stem: mp.stem, branch: mp.branch }, day: { stem: dp.stem, branch: dp.branch }, hour: hp };
    var list = ['year', 'month', 'day', 'hour'].map(function (k) { return pillars[k]; }).filter(function (p) { return p; });

    var elements = elementScores(list);
    var strength = strengthOf(dp.stem, elements, mp.branch);
    var yongsin = yongsinOf(dp.stem, strength, elements, mp.branch);
    var johu = johuOf(elements, mp.branch, yongsin);
    var gyeokguk = gyeokgukOf(dp.stem, mp.branch, list);

    var chart = {
      input: input,
      solar: { y: solar.y, m: solar.m, d: solar.d, hour: hour, hourIdx: hourIdx },
      lunar: solarToLunar(solar.y, solar.m, solar.d),
      gender: input.gender || 'M',
      timeKnown: hourIdx !== null,
      pillars: pillars,
      pillarList: list,
      stems: list.map(function (p) { return p.stem; }),
      branches: list.map(function (p) { return p.branch; }),
      ilgan: { stem: dp.stem, branch: dp.branch, elem: ELEMS[STEM_ELEM[dp.stem]], han: STEM_HAN[dp.stem], ko: STEM_KO[dp.stem] + BRANCH_KO[dp.branch], yin: dp.stem % 2 === 1 },
      jijanggan: list.map(function (p) { return JIJANGGAN[p.branch]; }),
      elements: elements,
      strength: strength,
      yongsin: yongsin,
      johu: johu,
      gyeokguk: gyeokguk,
      jeolgiMonth: mp.jeol ? mp.jeol.name : ''
    };

    // 십성 매트릭스
    var sipseong = {};
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      var p = pillars[k];
      if (!p) { sipseong[k] = null; return; }
      sipseong[k] = {
        stem: k === 'day' ? '일간' : sipseongOf(dp.stem, p.stem),
        branch: sipseongOf(dp.stem, STEMS.indexOf(JIJANGGAN[p.branch][0])),
        jj: JIJANGGAN[p.branch].map(function (ch) { return { ch: ch, ss: sipseongOf(dp.stem, STEMS.indexOf(ch)) }; })
      };
    });
    chart.sipseong = sipseong;

    // 12운성
    var unsung = {};
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      unsung[k] = pillars[k] ? unsungOf(dp.stem, pillars[k].branch) : null;
    });
    chart.unsung = unsung;

    chart.relations = relationsOf(chart);
    chart.sinsal = sinsalOf(chart);
    chart.gongmang = gongmangOf(dp.stem, dp.branch).map(function (b) { return BRANCHES[b]; });
    chart.daewoon = daewoonOf(chart);
    chart.samjae = samjaeOf(yp.branch, solar.y);
    chart.yongsinElement = yongsin.elem;
    return chart;
  }

  function monthPillarFor(y, m) {
    var yp = yearPillarOf(y, m, 15, 12);
    return monthPillarOf(y, m, 15, 12, yp.stem);
  }

  /* ---------- 공개 API ---------- */
  return {
    STEMS: STEMS, BRANCHES: BRANCHES, STEM_KO: STEM_KO, BRANCH_KO: BRANCH_KO,
    STEM_HAN: STEM_HAN, BRANCH_ANIMAL: BRANCH_ANIMAL, ELEMS: ELEMS, ELEM_HAN: ELEM_HAN,
    STEM_ELEM: STEM_ELEM, BRANCH_ELEM: BRANCH_ELEM, SIPSUNG: SIPSUNG, UNSUNG: UNSUNG,
    JIJANGGAN: JIJANGGAN, PILLAR_LABEL: PILLAR_LABEL,
    buildChart: buildChart,
    lunarToSolar: lunarToSolar,
    solarToLunar: solarToLunar,
    leapMonth: leapMonth,
    monthDays: monthDays,
    getTerms: getTerms,
    dayPillarOf: dayPillarOf,
    seunOf: seunOf,
    monthPillarFor: monthPillarFor,
    dayFortune: dayFortune,
    compatibility: compatibility,
    sipseongOf: sipseongOf,
    unsungOf: unsungOf,
    samhapGroup: samhapGroup,
    samjaeWindowOf: samjaeWindowOf,
    ELEM_DIR: ELEM_DIR, ELEM_COLOR: ELEM_COLOR,
    SIPSUNG_DAY_TEXT: SIPSUNG_DAY_TEXT
  };
})();
if (typeof module !== 'undefined' && module.exports) { module.exports = SajuEngine; }
