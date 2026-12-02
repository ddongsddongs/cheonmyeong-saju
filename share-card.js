/* ============================================================
   담묵사주(淡墨) — share-card.js  (2단계)
   1080×1350 모던 에디토리얼 카드 PNG 생성 · 저장 · 공유
   - Canvas API만 사용 (외부 라이브러리 없음)
   - 카드 하단에 담묵사주 워터마크 · 실제 접속 URL · 경량 QR 코드를 직접 그린다.
   - 카드에는 이름(넣은 경우)·일주·성향 한 줄·오늘의 키워드만 담는다.
     생년월일·시각·연락처 등 식별 정보는 그리지 않는다.
   ============================================================ */
var ShareCard = (function () {
  'use strict';

  var W = 1080, H = 1350;
  var FILE_NAME = 'dammuk-saju-card.png';
  var SITE_URL = 'https://ddongsddongs.github.io/cheonmyeong-saju/';
  var SITE_LABEL = 'ddongsddongs.github.io/cheonmyeong-saju';

  var SERIF = '"Hahmlet", "Nanum Myeongjo", "Apple SD Gothic Neo", serif';
  var SANS = '"Pretendard", -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

  var INK = '#141619', INK_SOFT = '#4E535A', INK_FAINT = '#8B9097';
  var PAPER = '#FAF9F6', LINE = 'rgba(20,22,25,0.10)';
  var EMERALD = '#0F7A5C', AMBER = '#B4832C';
  var ELEM_COLOR = { '목': '#0F7A5C', '화': '#E4634A', '토': '#B4832C', '금': '#6B7280', '수': '#3D4FD8' };

  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      try { img.crossOrigin = 'anonymous'; } catch (e) { /* 무시 */ }
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    var lines = [], line = '', i;
    var chars = String(text).split('');
    for (i = 0; i < chars.length; i++) {
      var test = line + chars[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = chars[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function fitFont(ctx, text, maxWidth, startSize, family, weight) {
    var size = startSize;
    do {
      ctx.font = (weight || 400) + ' ' + size + 'px ' + family;
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 2;
    } while (size > 18);
    return size;
  }

  /* ============================================================
     경량 QR 코드 (바이트 모드 · 버전 1–5 · ECC L · 마스크 0)
     ============================================================ */
  var QR = (function () {
    var EXP = [], LOG = [];
    (function () {
      var x = 1, i;
      for (i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
      for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    })();
    function mul(a, b) { if (a === 0 || b === 0) return 0; return EXP[LOG[a] + LOG[b]]; }

    // ECC L 기준: {size, data codewords, ecc codewords}
    var CAP = [null,
      { v: 1, size: 21, data: 19, ecc: 7 },
      { v: 2, size: 25, data: 34, ecc: 10 },
      { v: 3, size: 29, data: 55, ecc: 15 },
      { v: 4, size: 33, data: 80, ecc: 20 },
      { v: 5, size: 37, data: 108, ecc: 26 }
    ];
    var ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30] };

    function utf8(s) {
      var out = [];
      for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        if (c < 128) out.push(c);
        else if (c < 2048) { out.push(192 | (c >> 6), 128 | (c & 63)); }
        else if (c >= 0xD800 && c < 0xDC00) {
          var c2 = s.charCodeAt(++i);
          var cp = 0x10000 + ((c - 0xD800) << 10) + (c2 - 0xDC00);
          out.push(240 | (cp >> 18), 128 | ((cp >> 12) & 63), 128 | ((cp >> 6) & 63), 128 | (cp & 63));
        } else { out.push(224 | (c >> 12), 128 | ((c >> 6) & 63), 128 | (c & 63)); }
      }
      return out;
    }

    function rs(data, ecLen) {
      var g = [1], i, j;
      for (i = 0; i < ecLen; i++) {
        var ng = [];
        for (j = 0; j <= g.length; j++) ng.push(0);
        for (j = 0; j < g.length; j++) {
          ng[j] ^= g[j];
          ng[j + 1] ^= mul(g[j], EXP[i]);
        }
        g = ng;
      }
      var rem = data.slice();
      for (i = 0; i < ecLen; i++) rem.push(0);
      for (i = 0; i < data.length; i++) {
        var f = rem[i];
        if (f !== 0) {
          for (j = 0; j < g.length; j++) rem[i + j] ^= mul(g[j], f);
        }
      }
      return rem.slice(data.length);
    }

    function formatBits(mask) {
      var data = (1 << 3) | mask; // ECC L(01) + 3bit mask
      var rem = data, i;
      for (i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
      return ((data << 10) | rem) ^ 0x5412;
    }

    function encode(text) {
      var bytes = utf8(String(text));
      var cap = null, v;
      for (v = 1; v <= 5; v++) {
        if (bytes.length + 2 <= CAP[v].data) { cap = CAP[v]; break; }
      }
      if (!cap) return null;

      var bits = [], i, j;
      function push(val, len) { for (var k = len - 1; k >= 0; k--) bits.push((val >> k) & 1); }
      push(4, 4);
      push(bytes.length, 8);
      for (i = 0; i < bytes.length; i++) push(bytes[i], 8);
      var total = cap.data * 8;
      for (i = 0; i < 4 && bits.length < total; i++) bits.push(0);
      while (bits.length % 8) bits.push(0);
      var data = [];
      for (i = 0; i < bits.length; i += 8) {
        var b = 0;
        for (j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
        data.push(b);
      }
      var pad = [0xEC, 0x11], pi = 0;
      while (data.length < cap.data) data.push(pad[pi++ % 2]);
      var all = data.concat(rs(data, cap.ecc));

      var size = cap.size;
      var mod = [], fixed = [];
      for (i = 0; i < size; i++) {
        mod.push([]); fixed.push([]);
        for (j = 0; j < size; j++) { mod[i].push(null); fixed[i].push(false); }
      }
      function set(r, c, val) {
        if (r < 0 || c < 0 || r >= size || c >= size) return;
        mod[r][c] = val ? 1 : 0;
        fixed[r][c] = true;
      }

      // 파인더 패턴 + 분리자
      [[0, 0], [size - 7, 0], [0, size - 7]].forEach(function (pos) {
        var r0 = pos[0], c0 = pos[1];
        for (var r = -1; r <= 7; r++) {
          for (var c = -1; c <= 7; c++) {
            var on = (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
              (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
              (r >= 2 && r <= 4 && c >= 2 && c <= 4);
            set(r0 + r, c0 + c, on);
          }
        }
      });

      // 타이밍 패턴
      for (i = 8; i < size - 8; i++) {
        set(6, i, i % 2 === 0);
        set(i, 6, i % 2 === 0);
      }

      // 정렬 패턴
      var al = ALIGN[cap.v] || [];
      for (var a = 0; a < al.length; a++) {
        for (var b2 = 0; b2 < al.length; b2++) {
          var ar = al[a], ac = al[b2];
          if ((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) continue;
          for (var r2 = -2; r2 <= 2; r2++) {
            for (var c2 = -2; c2 <= 2; c2++) {
              set(ar + r2, ac + c2, Math.max(Math.abs(r2), Math.abs(c2)) !== 1);
            }
          }
        }
      }

      // 형식 정보 자리 예약
      for (i = 0; i < 9; i++) {
        if (i !== 6) { fixed[8][i] = true; fixed[i][8] = true; }
      }
      for (i = 0; i < 8; i++) { fixed[8][size - 1 - i] = true; fixed[size - 1 - i][8] = true; }
      fixed[size - 8][8] = true;

      // 데이터 배치 (지그재그)
      var di = 0, row = size - 1, inc = -1, col;
      for (col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        for (; ;) {
          for (var cc = 0; cc < 2; cc++) {
            var x = col - cc;
            if (!fixed[row][x]) {
              var bit = 0;
              if (di < all.length * 8) bit = (all[di >> 3] >> (7 - (di & 7))) & 1;
              di++;
              if (((row + x) % 2) === 0) bit ^= 1; // 마스크 0
              mod[row][x] = bit;
            }
          }
          row += inc;
          if (row < 0 || row >= size) { row -= inc; inc = -inc; break; }
        }
      }

      // 형식 정보 기록
      var fmt = formatBits(0);
      for (i = 0; i < 15; i++) {
        var bitf = (fmt >> i) & 1;
        if (i < 6) set(i, 8, bitf);
        else if (i < 8) set(i + 1, 8, bitf);
        else set(size - 15 + i, 8, bitf);

        if (i < 8) set(8, size - i - 1, bitf);
        else if (i < 9) set(8, 15 - i - 1 + 1, bitf);
        else set(8, 15 - i - 1, bitf);
      }
      set(size - 8, 8, 1);

      return { size: size, mod: mod };
    }

    return { encode: encode };
  })();

  function drawQR(ctx, text, x, y, size) {
    var qr;
    try { qr = QR.encode(text); } catch (e) { return false; }
    if (!qr) return false;
    var n = qr.size, quiet = 4;
    // 모듈을 정수 픽셀로 그려 흐림 없이 또렷하게 만든다 (스캔 인식률).
    var cell = Math.max(2, Math.floor(size / (n + quiet * 2)));
    var qs = cell * (n + quiet * 2);
    var ox = x + Math.floor((size - qs) / 2);
    var oy = y + Math.floor((size - qs) / 2);
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = INK;
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (qr.mod[r][c] === 1) {
          ctx.fillRect(ox + (c + quiet) * cell, oy + (r + quiet) * cell, cell, cell);
        }
      }
    }
    ctx.restore();
    return true;
  }

  /* ---------------- 배경 ---------------- */
  function drawBackground(ctx, accent) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);

    // 은은한 오행 컬러 글로우
    var rg = ctx.createRadialGradient(W * 0.92, H * 0.06, 0, W * 0.92, H * 0.06, W * 0.9);
    rg.addColorStop(0, hexA(accent, 0.10));
    rg.addColorStop(0.55, hexA(accent, 0.03));
    rg.addColorStop(1, 'rgba(250,249,246,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    var rg2 = ctx.createRadialGradient(W * 0.05, H * 0.95, 0, W * 0.05, H * 0.95, W * 0.7);
    rg2.addColorStop(0, 'rgba(180,131,44,0.07)');
    rg2.addColorStop(1, 'rgba(250,249,246,0)');
    ctx.fillStyle = rg2;
    ctx.fillRect(0, 0, W, H);

    // 얇은 테두리
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, W - 96, H - 96);
  }

  function hexA(hex, a) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function drawWatermark(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.035;
    ctx.fillStyle = INK;
    ctx.font = '600 560px ' + SERIF;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('淡', W * 0.5, H * 0.44);
    ctx.restore();
  }

  /* ---------------- 내용 ---------------- */
  function drawContent(ctx, data) {
    var accent = ELEM_COLOR[data.dayElem] || EMERALD;

    // 브랜드
    ctx.save();
    ctx.fillStyle = INK;
    roundRect(ctx, 96, 96, 52, 52, 14);
    ctx.fill();
    ctx.fillStyle = PAPER;
    ctx.font = '600 27px ' + SERIF;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('淡', 122, 124);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = INK;
    ctx.font = '600 34px ' + SERIF;
    ctx.fillText('담묵사주', 166, 126);
    ctx.fillStyle = INK_FAINT;
    ctx.font = '500 14px ' + SANS;
    ctx.fillText('D A M M U K   S A J U', 168, 148);

    // 날짜
    ctx.textAlign = 'right';
    ctx.fillStyle = INK_FAINT;
    ctx.font = '400 20px ' + SANS;
    ctx.fillText(data.dateLine || '', W - 96, 124);

    // 라벨
    ctx.textAlign = 'left';
    ctx.fillStyle = accent;
    ctx.font = '600 17px ' + SANS;
    ctx.fillText('일 주 · 나', 96, 286);
    ctx.fillStyle = LINE;
    ctx.fillRect(96, 304, 88, 2);

    // 일주 한자
    var dayHan = data.dayHan || '';
    var size = fitFont(ctx, dayHan, 760, 206, SERIF, 600);
    ctx.fillStyle = INK;
    ctx.font = '600 ' + size + 'px ' + SERIF;
    ctx.fillText(dayHan, 92, 512);

    // 이름
    if (data.name) {
      ctx.fillStyle = INK_SOFT;
      ctx.font = '400 26px ' + SANS;
      ctx.fillText(data.name + ' 님의 여덟 글자', 98, 566);
    }

    // 한 줄
    var brush = data.dayKoSentence || '';
    if (brush) {
      ctx.fillStyle = INK;
      var bs = fitFont(ctx, brush, 880, 42, SERIF, 500);
      var lines = wrapLines(ctx, brush, 880);
      if (lines.length > 2) {
        lines = lines.slice(0, 2);
        lines[1] = lines[1].slice(0, Math.max(0, lines[1].length - 1)) + '…';
      }
      ctx.font = '500 ' + bs + 'px ' + SERIF;
      var ty0 = 656;
      lines.forEach(function (ln) {
        ctx.fillText(ln, 96, ty0);
        ty0 += bs * 1.45;
      });
    }

    // 성향
    ctx.fillStyle = INK_SOFT;
    ctx.font = '400 25px ' + SANS;
    var trait = data.trait || '';
    var tLines = wrapLines(ctx, trait, 860);
    if (tLines.length > 2) {
      tLines = tLines.slice(0, 2);
      tLines[1] = tLines[1].slice(0, Math.max(0, tLines[1].length - 1)) + '…';
    }
    var ty = 794;
    tLines.forEach(function (ln) {
      ctx.fillText(ln, 96, ty);
      ty += 38;
    });

    // 키워드
    var kws = (data.keywords || []).slice(0, 3);
    if (kws.length) {
      ctx.fillStyle = INK_FAINT;
      ctx.font = '600 14px ' + SANS;
      ctx.fillText('오 늘 의  키 워 드', 96, 900);

      var chipH = 52, gap = 12, padX = 24;
      ctx.font = '600 23px ' + SANS;
      var widths = kws.map(function (k) { return ctx.measureText(k).width + padX * 2; });
      var x = 96;
      var y = 920;
      kws.forEach(function (k, i) {
        var w = widths[i];
        ctx.fillStyle = hexA(accent, 0.08);
        roundRect(ctx, x, y, w, chipH, chipH / 2);
        ctx.fill();
        ctx.strokeStyle = hexA(accent, 0.28);
        ctx.lineWidth = 1.4;
        roundRect(ctx, x, y, w, chipH, chipH / 2);
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.font = '600 23px ' + SANS;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(k, x + w / 2, y + chipH / 2 + 1);
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'left';
        x += w + gap;
      });
    }

    // 하단 패널: 워터마크 + URL + QR
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 72, 1046, W - 144, 228, 26);
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2;
    roundRect(ctx, 72, 1046, W - 144, 228, 26);
    ctx.stroke();
    ctx.restore();

    var qrSize = 200;
    drawQR(ctx, data.url || SITE_URL, 92, 1060, qrSize);

    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = '600 32px ' + SERIF;
    ctx.fillText('담묵사주', 316, 1124);
    ctx.fillStyle = INK_SOFT;
    ctx.font = '400 21px ' + SANS;
    ctx.fillText('내 여덟 글자, 오늘의 포춘', 316, 1158);
    ctx.fillStyle = accent;
    ctx.font = '600 20px ' + SANS;
    ctx.fillText(SITE_LABEL, 316, 1184);
    ctx.fillStyle = INK_FAINT;
    ctx.font = '400 17px ' + SANS;
    ctx.fillText('QR을 찍으면 바로 열립니다 · 무료', 316, 1216);

    // 모서리 워터마크
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = AMBER;
    ctx.font = '600 20px ' + SERIF;
    ctx.textAlign = 'right';
    ctx.fillText('淡墨', W - 100, H - 78);
    ctx.restore();
  }

  /* ---------------- 공개 API ---------------- */
  // data: { name, dayHan, dayKo, dayElem, dayKoSentence, trait, keywords[], dateLine, url }
  function render(data, opts) {
    opts = opts || {};
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    var imgReady = opts.heroSrc ? loadImage(opts.heroSrc) : Promise.resolve(null);

    return Promise.all([fontsReady.catch(function () { }), imgReady]).then(function () {
      drawBackground(ctx, ELEM_COLOR[data.dayElem] || EMERALD);
      drawContent(ctx, data);
      return canvas;
    });
  }

  function toBlob(canvas) {
    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) {
        canvas.toBlob(function (b) {
          if (b) resolve(b); else reject(new Error('이미지를 만들지 못했습니다.'));
        }, 'image/png');
      } else {
        try {
          var dataUrl = canvas.toDataURL('image/png');
          var bin = atob(dataUrl.split(',')[1]);
          var arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: 'image/png' }));
        } catch (e) { reject(e); }
      }
    });
  }

  function download(canvas, fileName) {
    return toBlob(canvas).then(function (blob) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = fileName || FILE_NAME;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      return true;
    });
  }

  function canShareFile() {
    try {
      if (!navigator.share || !navigator.canShare) return false;
      var probe = new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' });
      return navigator.canShare({ files: [probe] });
    } catch (e) { return false; }
  }

  function share(canvas, text) {
    if (!canShareFile()) return Promise.resolve(false);
    return toBlob(canvas).then(function (blob) {
      var file = new File([blob], FILE_NAME, { type: 'image/png' });
      return navigator.share({
        files: [file],
        title: '담묵사주',
        text: text || '내 사주 카드 — 담묵사주'
      }).then(function () { return true; }).catch(function () { return false; });
    });
  }

  return {
    render: render,
    toBlob: toBlob,
    download: download,
    share: share,
    canShareFile: canShareFile,
    drawQR: drawQR,
    _qr: QR,
    WIDTH: W,
    HEIGHT: H,
    SITE_URL: SITE_URL
  };
})();

if (typeof module !== 'undefined' && module.exports) { module.exports = ShareCard; }
