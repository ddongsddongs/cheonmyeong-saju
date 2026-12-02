/* ============================================================
   천명(天命) · 수묵 사주 — share-card.js  (2단계)
   1080×1350 결과 카드 PNG 생성 · 저장 · 공유
   - Canvas API만 사용 (외부 라이브러리 없음)
   - 카드에는 이름(넣은 경우)·일주·성향 한 줄·오늘의 키워드만 담는다.
     생년월일·시각·연락처 등 식별 정보는 그리지 않는다.
   ============================================================ */
var ShareCard = (function () {
  'use strict';

  var W = 1080, H = 1350;
  var FILE_NAME = 'cheonmyeong-saju-card.png';

  var SERIF = '"Hahmlet", "Nanum Myeongjo", "Apple SD Gothic Neo", serif';
  var BRUSH = '"Nanum Brush Script", "Hahmlet", serif';
  var SANS = '"Pretendard", -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

  var INK = '#1C1F24', INK_SOFT = '#5A626A', INK_FAINT = '#8B9196';
  var CELADON = '#2D5E63', GOLD = '#B89352', PAPER = '#F5F1E8';

  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      // 다른 호스트(CDN·미러)에서 이미지를 받아도 캔버스가 오염되지 않도록 CORS로 요청한다.
      // 같은 출처에서는 그대로 동작하고, CORS가 막힌 호스트에서는 배경만 생략된다.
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

  /* ---------------- 배경 ---------------- */
  function drawBackground(ctx, heroImg) {
    var g = ctx.createLinearGradient(0, 0, W * 0.4, H);
    g.addColorStop(0, '#F8F4EB');
    g.addColorStop(0.55, PAPER);
    g.addColorStop(1, '#E9E1D1');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 한지 결 (미세 노이즈)
    var i;
    for (i = 0; i < 5200; i++) {
      var x = Math.random() * W, y = Math.random() * H;
      ctx.fillStyle = 'rgba(28,31,36,' + (Math.random() * 0.035).toFixed(3) + ')';
      ctx.fillRect(x, y, 1.4, 1.4);
    }

    // 수묵화 이미지 (먹 번짐)
    if (heroImg) {
      ctx.save();
      ctx.globalAlpha = 0.30;
      ctx.globalCompositeOperation = 'multiply';
      var scale = Math.max(W / heroImg.width, H / heroImg.height);
      var dw = heroImg.width * scale, dh = heroImg.height * scale;
      ctx.drawImage(heroImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.restore();
    }

    // 먹 번짐 두 방울
    var blots = [
      { x: W * 0.16, y: H * 0.15, r: 430, a: 0.10, c: '45,94,99' },
      { x: W * 0.88, y: H * 0.82, r: 520, a: 0.09, c: '28,31,36' },
      { x: W * 0.5, y: H * 1.04, r: 620, a: 0.07, c: '184,147,82' }
    ];
    blots.forEach(function (b) {
      var rg = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      rg.addColorStop(0, 'rgba(' + b.c + ',' + b.a + ')');
      rg.addColorStop(0.62, 'rgba(' + b.c + ',' + (b.a * 0.38).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(' + b.c + ',0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // 아래쪽 종이 여백
    var bg = ctx.createLinearGradient(0, H * 0.55, 0, H);
    bg.addColorStop(0, 'rgba(245,241,232,0)');
    bg.addColorStop(1, 'rgba(245,241,232,0.86)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, H * 0.55, W, H * 0.45);

    // 테두리
    ctx.strokeStyle = 'rgba(184,147,82,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, W - 84, H - 84);
    ctx.strokeStyle = 'rgba(28,31,36,0.10)';
    ctx.lineWidth = 1;
    ctx.strokeRect(54, 54, W - 108, H - 108);
  }

  function drawWatermark(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.055;
    ctx.fillStyle = CELADON;
    ctx.font = '600 420px ' + SERIF;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('命', W * 0.5, H * 0.46);
    ctx.restore();
  }

  /* ---------------- 내용 ---------------- */
  function drawContent(ctx, data) {
    var cx = W / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    // 브랜드
    ctx.fillStyle = INK;
    ctx.font = '600 46px ' + SERIF;
    ctx.fillText('天命', cx, 150);
    ctx.fillStyle = INK_FAINT;
    ctx.font = '400 20px ' + SANS;
    var sub = '수 묵 사 주 · C H E O N M Y E O N G';
    ctx.fillText(sub, cx, 188);

    // 이름
    if (data.name) {
      ctx.fillStyle = INK_SOFT;
      ctx.font = '400 26px ' + SANS;
      ctx.fillText(data.name + ' 님의 여덟 글자', cx, 268);
    }

    // 일주 한자 (크게)
    ctx.fillStyle = INK;
    var dayHan = data.dayHan || '';
    var size = fitFont(ctx, dayHan + '  ', 560, 208, SERIF, 600);
    ctx.font = '600 ' + size + 'px ' + SERIF;
    ctx.fillText(dayHan, cx, 490);

    // 붓글씨 한 줄
    var brush = data.dayKoSentence || '';
    if (brush) {
      var bs = fitFont(ctx, brush, 880, 46, BRUSH, 400);
      ctx.fillStyle = CELADON;
      ctx.font = '400 ' + bs + 'px ' + BRUSH;
      ctx.fillText(brush, cx, 556);
    }

    // 구분선
    ctx.strokeStyle = 'rgba(28,31,36,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 70, 596);
    ctx.lineTo(cx + 70, 596);
    ctx.stroke();

    // 핵심 성향 한 줄
    ctx.fillStyle = INK;
    var traitSize = 40;
    ctx.font = '500 ' + traitSize + 'px ' + SERIF;
    var lines = wrapLines(ctx, data.trait || '', 820);
    if (lines.length > 2) {
      lines = lines.slice(0, 2);
      lines[1] = lines[1].slice(0, Math.max(0, lines[1].length - 1)) + '…';
    }
    var ty = 672;
    lines.forEach(function (ln) {
      ctx.font = '500 ' + traitSize + 'px ' + SERIF;
      ctx.fillText(ln, cx, ty);
      ty += traitSize * 1.5;
    });

    // 오늘의 키워드
    var kws = (data.keywords || []).slice(0, 3);
    if (kws.length) {
      ctx.fillStyle = INK_FAINT;
      ctx.font = '400 22px ' + SANS;
      ctx.fillText('오 늘 의  키 워 드', cx, ty + 26);

      var chipH = 74, gap = 18, padX = 40;
      ctx.font = '500 34px ' + SANS;
      var widths = kws.map(function (k) { return ctx.measureText(k).width + padX * 2; });
      var total = widths.reduce(function (a, b) { return a + b; }, 0) + gap * (kws.length - 1);
      var x = cx - total / 2;
      var y = ty + 54;
      kws.forEach(function (k, i) {
        var w = widths[i];
        ctx.fillStyle = 'rgba(45,94,99,0.09)';
        roundRect(ctx, x, y, w, chipH, chipH / 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(45,94,99,0.28)';
        ctx.lineWidth = 1.2;
        roundRect(ctx, x, y, w, chipH, chipH / 2);
        ctx.stroke();
        ctx.fillStyle = CELADON;
        ctx.font = '500 34px ' + SANS;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(k, x + w / 2, y + chipH / 2 + 1);
        ctx.textBaseline = 'alphabetic';
        x += w + gap;
      });
    }

    // 오늘 날짜 · 총운
    ctx.fillStyle = INK_SOFT;
    ctx.font = '400 24px ' + SANS;
    ctx.fillText(data.dateLine || '', cx, H - 250);

    // 푸터
    ctx.fillStyle = CELADON;
    ctx.font = '500 25px ' + SANS;
    ctx.fillText('cheonmyeong-saju', cx, H - 172);
    ctx.fillStyle = INK_FAINT;
    ctx.font = '400 20px ' + SANS;
    ctx.fillText('생년월일은 기기 안에만 저장됩니다 · 무료 사주 풀이', cx, H - 134);

    // 모서리 워터마크 (天命)
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = GOLD;
    ctx.font = '500 24px ' + SERIF;
    ctx.textAlign = 'right';
    ctx.fillText('天命', W - 78, H - 78);
    ctx.restore();
  }

  /* ---------------- 공개 API ---------------- */
  // data: { name, dayHan, dayKoSentence, trait, keywords[], dateLine }
  function render(data, opts) {
    opts = opts || {};
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    var imgReady = loadImage(opts.heroSrc || 'images/hero.jpg');

    return Promise.all([fontsReady.catch(function () { }), imgReady]).then(function (r) {
      drawBackground(ctx, r[1]);
      drawWatermark(ctx);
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
        title: '천명(天命) · 수묵 사주',
        text: text || '내 사주 카드 — 천명(天命) 수묵 사주'
      }).then(function () { return true; }).catch(function () { return false; });
    });
  }

  return {
    render: render,
    toBlob: toBlob,
    download: download,
    share: share,
    canShareFile: canShareFile,
    WIDTH: W,
    HEIGHT: H
  };
})();

if (typeof module !== 'undefined' && module.exports) { module.exports = ShareCard; }
