/**
 * 《超酷黑金杯》V4.1 纯 Canvas 渲染工具集
 * 合规铁律：零 ctx.clip / 零 ctx.ellipse / 零 gradient / 零 rgba()，顶部严格预留抖音宿主安全区
 */
(function (global) {
  'use strict';

  var Cfg = global.BGConfig;
  var FONT = '"PingFang SC","Microsoft YaHei","Helvetica Neue",sans-serif';

  function getLayout(viewW, viewH) {
    var isWide = viewW >= 620;
    var isLand = viewW > viewH * 1.05;
    var safeTop = isWide && isLand
      ? Math.max(88, Math.min(112, Math.round(viewH * 0.11)))
      : (isWide ? Math.max(96, Math.min(120, Math.round(viewH * 0.095))) : Math.max(96, Math.min(126, Math.round(viewH * 0.125))));
    var padX = isWide ? 24 : 10;
    var uiW = Math.min(viewW - padX * 2, isWide ? 720 : 420);
    var uiX = Math.round((viewW - uiW) * 0.5);
    var safeBot = 14;
    return { viewW: viewW, viewH: viewH, isWide: isWide, isLand: isLand, safeTop: safeTop, safeBot: safeBot, padX: padX, uiX: uiX, uiW: uiW };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.max(0, Math.min(r || 0, Math.min(w, h) * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function fillRoundRect(ctx, x, y, w, h, r, fill, stroke, lw) {
    roundRectPath(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.4; ctx.stroke(); }
  }

  function drawText(ctx, txt, x, y, maxW, size, color, align, weight, strokeColor) {
    ctx.save();
    ctx.font = (weight || '700') + ' ' + (size || 14) + 'px ' + FONT;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    if (strokeColor) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = Math.max(2, (size || 14) * 0.16);
      ctx.lineJoin = 'round';
      ctx.strokeText(String(txt), x, y, maxW || 1000);
    }
    ctx.fillStyle = color || Cfg.PAL.cream;
    ctx.fillText(String(txt), x, y, maxW || 1000);
    ctx.restore();
  }

  function drawWrappedText(ctx, text, x, y, maxW, lineH, maxLines, size, color, align, weight) {
    var s = String(text || '');
    ctx.save();
    ctx.font = (weight || '600') + ' ' + (size || 12) + 'px ' + FONT;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color || Cfg.PAL.cream;
    var lines = [];
    var cur = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (ch === '\n') { lines.push(cur); cur = ''; continue; }
      var next = cur + ch;
      if (ctx.measureText(next).width > maxW && cur.length > 0) {
        lines.push(cur);
        cur = ch;
        if (lines.length >= maxLines) break;
      } else {
        cur = next;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    var totalH = (lines.length - 1) * lineH;
    var startY = y - totalH * 0.5;
    for (var k = 0; k < lines.length; k++) {
      ctx.fillText(lines[k], x, startY + k * lineH, maxW + 4);
    }
    ctx.restore();
  }

  function drawButton(ctx, rect, label, opts, hitZones, pressedId, onTap) {
    opts = opts || {};
    var PAL = Cfg.PAL;
    var id = opts.id || ('btn_' + hitZones.length);
    var pr = pressedId === id;
    var oy = pr ? 2 : 0;
    var style = opts.style || 'dark';
    var bg = PAL.panelHi, bd = PAL.border, fg = PAL.cream;

    if (style === 'gold') { bg = pr ? '#D1A94E' : PAL.gold; bd = '#FFF0B8'; fg = '#1A1308'; }
    else if (style === 'crimson') { bg = pr ? '#B23830' : PAL.crimson; bd = '#F7A9A2'; fg = '#FFF7F0'; }
    else if (style === 'cyan') { bg = pr ? '#162D38' : PAL.cyanDeep; bd = PAL.cyan; fg = '#E6F8FF'; }
    else if (style === 'sage') { bg = pr ? '#162E1F' : PAL.sageDeep; bd = PAL.sage; fg = '#E6F9EC'; }
    else if (style === 'muted') { bg = '#1A1613'; bd = '#383028'; fg = '#7D7265'; }
    else if (pr) { bg = '#362D24'; }

    fillRoundRect(ctx, rect.x, rect.y + oy, rect.w, rect.h, opts.radius || 11, bg, bd, opts.lw || 1.4);
    if (opts.sub) {
      drawText(ctx, label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.36 + oy, rect.w - 10, opts.fontSize || 13, fg, 'center', '900');
      drawText(ctx, opts.sub, rect.x + rect.w * 0.5, rect.y + rect.h * 0.72 + oy, rect.w - 10, opts.subSize || 10, style === 'gold' ? '#3B2B0D' : PAL.muted, 'center', '700');
    } else {
      drawText(ctx, label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5 + oy, rect.w - 10, opts.fontSize || 13, fg, 'center', '900');
    }

    if (onTap && hitZones) {
      hitZones.push({
        id: id, rect: rect, onTap: onTap,
        onHoldStart: opts.onHoldStart || null,
        onHoldEnd: opts.onHoldEnd || null
      });
    }
  }

  function drawBar(ctx, x, y, w, h, pct, fill, bg, border) {
    var p = Math.max(0, Math.min(1, pct || 0));
    fillRoundRect(ctx, x, y, w, h, Math.min(h * 0.5, 6), bg || '#0F0C0A', border || null, 1);
    if (p > 0.01) fillRoundRect(ctx, x, y, Math.max(h * 0.6, w * p), h, Math.min(h * 0.5, 6), fill, null);
  }

  global.BGUI = {
    getLayout: getLayout,
    fillRoundRect: fillRoundRect,
    drawText: drawText,
    drawWrappedText: drawWrappedText,
    drawButton: drawButton,
    drawBar: drawBar
  };
})(typeof window !== 'undefined' ? window : globalThis);
