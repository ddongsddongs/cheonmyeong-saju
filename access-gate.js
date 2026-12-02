/* ============================================================
   천명(天命) · 수묵 사주 — access-gate.js  (2단계)
   무료 열람 / 지인 초대코드 잠금 해제를 담당하는 어댑터.

   설계 원칙
   1) 화면 코드는 오직 verifyAccessCode(code) / isUnlocked() 만 쓴다.
      → 3단계에서 Supabase RPC·결제 API로 바꿀 때 이 파일만 교체하면 된다.
   2) 초대코드 평문은 소스에 두지 않는다. SHA-256 해시만 비교한다.
   3) 코드 검증은 기기 안에서 끝난다. 서버로 코드나 생년월일을 보내지 않는다.
   ============================================================ */
var AccessGate = (function () {
  'use strict';

  /* ---------- 설정 ---------- */
  var STORAGE_KEY = 'cm.access.v1';

  // 지인 초대코드 2종의 SHA-256 해시 (평문은 소스·저장소 어디에도 두지 않는다)
  var CODE_HASHES = {
    '82378e67a23d44eea4bdd08b9d8a529bd01dc61824bf6367d372721f535cfc03': { tier: 'guest', label: '지인 초대코드' },
    '59fec6153baf105efb0debc486f5e1ba82d407de0661e05c4d115cd9e237a2e3': { tier: 'family', label: '가족 초대코드' }
  };

  // 무료로 열리는 심층 리포트 (나머지 21개는 잠금)
  var FREE_SECTIONS = ['s01', 's06', 's10'];

  /* ---------- 상태 ---------- */
  var state = { unlocked: false, tier: 'free', label: '', hash: '' };
  var listeners = [];

  function notify() {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](snapshot()); } catch (e) { /* 무시 */ }
    }
  }
  function snapshot() {
    return { unlocked: state.unlocked, tier: state.tier, label: state.label };
  }

  /* ---------- SHA-256 ---------- */
  function utf8Bytes(str) {
    var out = [], i, c;
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f)); }
      else if (c < 0xd800 || c >= 0xe000) { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f)); }
      else {
        i++;
        var cp = 0x10000 + (((c & 0x3ff) << 10) | (str.charCodeAt(i) & 0x3ff));
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      }
    }
    return out;
  }

  var K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function sha256Hex(text) {
    var msg = utf8Bytes(String(text));
    return new Promise(function (resolve, reject) {
      // 브라우저 WebCrypto가 있으면 그것을 쓴다 (https 환경)
      if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
        crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(text)))
          .then(function (buf) {
            var arr = new Uint8Array(buf), hex = '', i;
            for (i = 0; i < arr.length; i++) hex += (arr[i] < 16 ? '0' : '') + arr[i].toString(16);
            resolve(hex);
          })
          .catch(function () { try { resolve(sha256HexPure(msg)); } catch (e) { reject(e); } });
        return;
      }
      try { resolve(sha256HexPure(msg)); } catch (e) { reject(e); }
    });
  }

  // 순수 JS SHA-256 (localStorage·file:// 등 WebCrypto가 막힌 환경용)
  function sha256HexPure(bytes) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var l = bytes.length;
    var withPad = bytes.slice();
    withPad.push(0x80);
    while (withPad.length % 64 !== 56) withPad.push(0);
    var bitLen = l * 8;
    withPad.push(0, 0, 0, 0);
    withPad.push((bitLen >>> 24) & 0xff, (bitLen >>> 16) & 0xff, (bitLen >>> 8) & 0xff, bitLen & 0xff);

    var w = new Array(64);
    for (var off = 0; off < withPad.length; off += 64) {
      var i;
      for (i = 0; i < 16; i++) {
        w[i] = (withPad[off + i * 4] << 24) | (withPad[off + i * 4 + 1] << 16) |
          (withPad[off + i * 4 + 2] << 8) | withPad[off + i * 4 + 3];
      }
      for (i = 16; i < 64; i++) {
        var s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        var s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[i] + w[i]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var hex = '';
    for (var k = 0; k < 8; k++) {
      var v = H[k] >>> 0;
      hex += ('00000000' + v.toString(16)).slice(-8);
    }
    return hex;
  }
  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }

  /* ---------- 코드 정규화 ---------- */
  function normalize(input) {
    return String(input == null ? '' : input).replace(/[\s\-_]/g, '').toUpperCase();
  }

  /* ---------- 3단계 교체 지점 ----------
     지금은 서버 검증이 없으므로 null을 돌려주고 아래 로컬 해시 비교로 내려간다.
     3단계에서 이 함수 본문만 아래처럼 바꾸면 화면 코드는 손대지 않아도 된다.

       return fetch(ENDPOINT + '/rpc/verify_access_code', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ code: code })
       }).then(function (r) { return r.json(); })
         .then(function (j) { return j && j.ok ? { ok: true, tier: j.tier, label: j.label } : null; });

     ※ 서버 검증으로 바꿀 때도 생년월일·이름은 절대 함께 보내지 않는다. 코드만 보낸다.
  ------------------------------------------------------------- */
  function verifyRemote(code) {
    if (typeof window === 'undefined' || !window.CHEONMYEONG_ACCESS_ENDPOINT) return Promise.resolve(null);
    try {
      return fetch(window.CHEONMYEONG_ACCESS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code })
      }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (!j || !j.ok) return null;
          return { ok: true, tier: j.tier || 'guest', label: j.label || '초대코드' };
        })
        .catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }

  /* ---------- 공개 API ---------- */
  // 화면이 쓰는 유일한 검증 함수. 항상 Promise<{ok, tier?, label?, reason?}>
  function verifyAccessCode(code) {
    var norm = normalize(code);
    if (!norm) return Promise.resolve({ ok: false, reason: 'empty' });
    if (norm.length > 32) return Promise.resolve({ ok: false, reason: 'invalid' });

    return verifyRemote(norm).then(function (remote) {
      if (remote && remote.ok) return remote;
      return sha256Hex(norm).then(function (hash) {
        var hit = CODE_HASHES[hash];
        if (!hit) return { ok: false, reason: 'invalid' };
        return { ok: true, tier: hit.tier, label: hit.label, hash: hash };
      });
    }).catch(function () {
      return { ok: false, reason: 'unavailable' };
    });
  }

  function read() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var v = JSON.parse(raw);
      if (v && v.hash && CODE_HASHES[v.hash]) {
        state = { unlocked: true, tier: v.tier || 'guest', label: v.label || '초대코드', hash: v.hash };
      }
    } catch (e) { /* 저장소를 못 쓰면 무료로 시작 */ }
  }

  function persist(result) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ hash: result.hash, tier: result.tier, label: result.label }));
    } catch (e) { /* 무시 */ }
  }

  // 코드를 검증하고, 성공하면 이 브라우저에 잠금 해제 상태를 남긴다.
  function unlock(code) {
    return verifyAccessCode(code).then(function (res) {
      if (res.ok) {
        state = { unlocked: true, tier: res.tier, label: res.label, hash: res.hash || '' };
        persist(res);
        notify();
      }
      return res;
    });
  }

  function lock() {
    state = { unlocked: false, tier: 'free', label: '', hash: '' };
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* 무시 */ }
    notify();
  }

  function isUnlocked() { return state.unlocked; }

  function isSectionFree(id) { return FREE_SECTIONS.indexOf(id) >= 0; }

  function canReadSection(id) { return isUnlocked() || isSectionFree(id); }

  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
    return function () {
      var i = listeners.indexOf(fn);
      if (i >= 0) listeners.splice(i, 1);
    };
  }

  // ?invite=CODE 로 들어오면 자동 해제 (주소창에서는 코드를 지운다)
  function consumeUrlInvite() {
    if (typeof window === 'undefined' || !window.location || !window.URLSearchParams) return Promise.resolve(null);
    var params = new URLSearchParams(window.location.search);
    var code = params.get('invite');
    if (!code) return Promise.resolve(null);

    params.delete('invite');
    var qs = params.toString();
    try {
      window.history.replaceState({}, '', window.location.pathname + (qs ? '?' + qs : '') + window.location.hash);
    } catch (e) { /* 무시 */ }

    return unlock(code).then(function (res) {
      res.fromUrl = true;
      return res;
    });
  }

  read();

  return {
    verifyAccessCode: verifyAccessCode,
    unlock: unlock,
    lock: lock,
    isUnlocked: isUnlocked,
    isSectionFree: isSectionFree,
    canReadSection: canReadSection,
    onChange: onChange,
    consumeUrlInvite: consumeUrlInvite,
    normalize: normalize,
    sha256Hex: sha256Hex,
    FREE_SECTIONS: FREE_SECTIONS,
    state: snapshot
  };
})();

if (typeof module !== 'undefined' && module.exports) { module.exports = AccessGate; }
