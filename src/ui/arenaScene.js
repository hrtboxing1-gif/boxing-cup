/**
 * 《超酷黑金杯》V4.1 纯 Canvas 1v1 实时擂台场景
 * - 修复回合战术浮层点穿透 Bug（弹浮层时清空底层按键热区）
 * - 支持每周主题杯无盾周禁用格挡提示、体能/架势双色细条与清晰出拳预警
 */
(function (global) {
  'use strict';

  var Cfg = global.BGConfig;
  var UI = global.BGUI;

  function drawBoxer(ctx, cx, cy, facing, skin, glove, band, fighter, isEnemy, timeNow) {
    var PAL = Cfg.PAL;
    var bob = Math.sin(timeNow * 5.2 + (isEnemy ? 2.1 : 0)) * 3.5;
    var ox = fighter.lunge * facing;
    if (fighter.state === 'slip') ox -= 24 * facing;
    if (fighter.state === 'stun') ox += Math.sin(timeNow * 32) * 5;

    ctx.save();
    ctx.translate(cx + ox, cy + bob);

    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#080605';
    ctx.beginPath();
    ctx.arc(0, 74, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (isEnemy && fighter.state === 'windup') {
      var isH = fighter.attackKind === 'heavy';
      var wf = 1 - Math.max(0, fighter.stateT / Math.max(0.05, fighter.stateDur));
      ctx.save();
      ctx.globalAlpha = 0.40 + wf * 0.45;
      ctx.strokeStyle = isH ? PAL.crimson : PAL.goldBright;
      ctx.lineWidth = isH ? 4.5 : 3.0;
      ctx.beginPath();
      ctx.arc(facing * 18, -14, 36 + (1 - wf) * 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      UI.drawText(ctx, isH ? '⚠ 重拳来袭!' : '刺拳!', 0, -96, 120, isH ? 15 : 13, isH ? '#FF8B80' : PAL.goldBright, 'center', '900', PAL.ink);
    }

    if (!isEnemy && fighter.counterWinT > 0) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.strokeStyle = PAL.goldBright;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 2, 54 + Math.sin(timeNow * 16) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      UI.drawText(ctx, '★ 迎击暴击窗!', 0, -98, 130, 14, PAL.goldBright, 'center', '900', PAL.ink);
    }

    var shortsCol = isEnemy ? '#282321' : '#1E1A14';
    var trimCol = isEnemy ? band : PAL.gold;
    UI.fillRoundRect(ctx, -20, 34, 16, 36, 6, skin, PAL.ink, 2);
    UI.fillRoundRect(ctx, 4, 34, 16, 36, 6, skin, PAL.ink, 2);
    UI.fillRoundRect(ctx, -25, 16, 50, 28, 8, shortsCol, trimCol, 2.2);

    var bodyFill = fighter.flashT > 0 ? '#FFF2E0' : skin;
    UI.fillRoundRect(ctx, -26, -34, 52, 54, 14, bodyFill, PAL.ink, 2.4);
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -12);
    ctx.lineTo(14, -12);
    ctx.stroke();

    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -54, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    UI.fillRoundRect(ctx, -21, -67, 42, 9, 4, band, PAL.ink, 1.6);
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.arc(facing * 7, -53, 3, 0, Math.PI * 2);
    ctx.arc(facing * 14, -53, 2.5, 0, Math.PI * 2);
    ctx.fill();

    var gx1 = facing * 24, gy1 = -22, gx2 = facing * 14, gy2 = -10;
    if (fighter.state === 'guard') { gx1 = facing * 18; gy1 = -44; gx2 = facing * 10; gy2 = -36; }
    else if (fighter.state === 'windup') { gx1 = -facing * 12; gy1 = fighter.attackKind === 'heavy' ? -6 : -20; gx2 = facing * 20; gy2 = -28; }
    else if (fighter.lunge > 8) { gx1 = facing * (46 + fighter.lunge * 0.45); gy1 = -28; gx2 = facing * 14; gy2 = -16; }

    ctx.fillStyle = glove;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(gx2, gy2, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(gx1, gy1, fighter.attackKind === 'heavy' && fighter.lunge > 10 ? 17 : 14.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (fighter.state === 'guard') {
      ctx.save();
      ctx.globalAlpha = 0.65;
      UI.fillRoundRect(ctx, facing * 26 - 4, -58, 8, 56, 4, PAL.goldBright, PAL.ink, 1.5);
      ctx.restore();
    }

    if (fighter.state === 'stun') {
      UI.drawText(ctx, '★ 破架眩晕 ★', 0, -90, 120, 13.5, PAL.goldBright, 'center', '900', PAL.ink);
    } else if (fighter.stamina < 20) {
      UI.drawText(ctx, '喘息!', 0, -86, 80, 12, PAL.cyan, 'center', '900', PAL.ink);
    }

    ctx.restore();
  }

  function renderArena(ctx, state, viewW, viewH, hitZones, pressedId, actions, timeNow) {
    var f = state.fight;
    if (!f) return;
    var PAL = Cfg.PAL;
    var lay = UI.getLayout(viewW, viewH);
    var uiX = lay.uiX, uiW = lay.uiW, safeTop = lay.safeTop;
    var bgZones = (f.phase === 'tactic' || state.modal) ? null : hitZones;

    ctx.save();
    if (f.shakeT > 0 && f.shakeAmp > 0) {
      ctx.translate((Math.random() - 0.5) * f.shakeAmp * 2, (Math.random() - 0.5) * f.shakeAmp * 2);
    }

    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.save();
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.moveTo(viewW * 0.25, 0);
    ctx.lineTo(viewW * 0.75, 0);
    ctx.lineTo(viewW * 0.92, viewH * 0.72);
    ctx.lineTo(viewW * 0.08, viewH * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    var barBoxW = Math.floor((uiW - 76) * 0.5);
    var leftX = uiX, rightX = uiX + uiW - barBoxW, topY = safeTop;
    var subW = Math.floor((barBoxW - 20) * 0.5);

    UI.fillRoundRect(ctx, leftX, topY, barBoxW, 64, 12, PAL.panel, f.pBuild.style.color, 1.5);
    UI.drawText(ctx, state.fighter.name, leftX + 8, topY + 13, barBoxW - 16, 11.5, PAL.cream, 'left', '900');
    UI.drawBar(ctx, leftX + 8, topY + 24, barBoxW - 16, 11, f.p.hp / Math.max(1, f.p.maxHp), PAL.sage, '#0D0B09');
    UI.drawText(ctx, Math.ceil(f.p.hp) + '/' + f.p.maxHp, leftX + barBoxW * 0.5, topY + 29.5, barBoxW - 20, 9.5, '#FFFFFF', 'center', '900', PAL.ink);
    UI.drawBar(ctx, leftX + 8, topY + 41, subW, 6, f.p.stamina / 100, f.p.stamina < 20 ? PAL.crimson : PAL.cyan, '#0D0B09');
    UI.drawBar(ctx, leftX + 12 + subW, topY + 41, subW, 6, f.p.posture / 100, PAL.gold, '#0D0B09');
    UI.drawText(ctx, '体' + Math.round(f.p.stamina) + ' · 架' + Math.round(f.p.posture), leftX + 8, topY + 55, barBoxW - 16, 9.5, PAL.muted, 'left', '700');

    var midX = leftX + barBoxW + 6, midW = uiW - barBoxW * 2 - 12;
    UI.fillRoundRect(ctx, midX, topY, midW, 64, 12, '#1A1511', PAL.goldDeep, 1.4);
    UI.drawText(ctx, 'R' + f.round + '/' + f.maxRounds, midX + midW * 0.5, topY + 18, midW - 6, 12, PAL.gold, 'center', '900');
    UI.drawText(ctx, Math.ceil(f.roundTime) + 's', midX + midW * 0.5, topY + 42, midW - 6, 18, f.roundTime < 10 ? PAL.crimson : PAL.cream, 'center', '900');

    UI.fillRoundRect(ctx, rightX, topY, barBoxW, 64, 12, PAL.panel, PAL.crimson, 1.5);
    UI.drawText(ctx, f.oppDef.name, rightX + barBoxW - 8, topY + 13, barBoxW - 16, 11.5, '#FFD3CD', 'right', '900');
    UI.drawBar(ctx, rightX + 8, topY + 24, barBoxW - 16, 11, f.e.hp / Math.max(1, f.e.maxHp), PAL.crimson, '#0D0B09');
    UI.drawText(ctx, Math.ceil(f.e.hp) + '/' + f.e.maxHp, rightX + barBoxW * 0.5, topY + 29.5, barBoxW - 20, 9.5, '#FFFFFF', 'center', '900', PAL.ink);
    UI.drawBar(ctx, rightX + 8, topY + 41, subW, 6, f.e.stamina / 100, PAL.cyan, '#0D0B09');
    UI.drawBar(ctx, rightX + 12 + subW, topY + 41, subW, 6, f.e.posture / 100, PAL.gold, '#0D0B09');
    UI.drawText(ctx, '体' + Math.round(f.e.stamina) + ' · 架' + Math.round(f.e.posture), rightX + barBoxW - 8, topY + 55, barBoxW - 16, 9.5, PAL.muted, 'right', '700');

    var tagY = topY + 72;
    var pStyleTxt = f.pBuild.style.name + (f.pBuild.styleTier > 0 ? (' Lv.' + f.pBuild.styleTier) : '');
    UI.fillRoundRect(ctx, leftX, tagY, Math.min(185, barBoxW + 18), 22, 8, '#1B1612', f.pBuild.style.color, 1);
    UI.drawText(ctx, pStyleTxt, leftX + 8, tagY + 11, barBoxW + 4, 10.5, f.pBuild.style.color, 'left', '800');

    var afLabels = [];
    for (var ai = 0; ai < f.oppDef.affixes.length; ai++) {
      var ad = Cfg.getAffixDef(f.oppDef.affixes[ai]);
      if (ad) afLabels.push(ad.name);
    }
    var afStr = f.cupRule ? ('主题：' + f.cupRule.name) : (afLabels.length ? ('词条：' + afLabels.join(' · ')) : f.oppDef.title);
    UI.fillRoundRect(ctx, rightX - 18, tagY, Math.min(200, barBoxW + 18), 22, 8, '#261413', '#8C3B34', 1);
    UI.drawText(ctx, afStr, rightX + barBoxW - 8, tagY + 11, barBoxW + 4, 10.5, '#F5B5AD', 'right', '800');

    var ctrlH = lay.isWide ? 112 : 124;
    var ringTop = tagY + 34;
    var ringBot = viewH - ctrlH - lay.safeBot - 10;
    var ringH = Math.max(210, ringBot - ringTop);
    var floorY = ringTop + ringH * 0.72;

    UI.fillRoundRect(ctx, uiX, ringTop, uiW, ringH, 16, '#171411', '#382E22', 1.4);
    for (var r = 0; r < 3; r++) {
      var ry = floorY - 76 + r * 26;
      ctx.strokeStyle = r === 1 ? PAL.goldDeep : '#5C2A26';
      ctx.lineWidth = r === 1 ? 3 : 2.2;
      ctx.beginPath();
      ctx.moveTo(uiX + 12, ry);
      ctx.lineTo(uiX + uiW - 12, ry);
      ctx.stroke();
    }
    UI.fillRoundRect(ctx, uiX + 8, floorY, uiW - 16, ringBot - floorY - 8, 10, '#221D17', PAL.goldDeep, 1.5);
    UI.drawText(ctx, 'BLACK GOLD CUP', viewW * 0.5, floorY + (ringBot - floorY - 8) * 0.52, uiW - 40, lay.isWide ? 22 : 16, '#2E271E', 'center', '900');

    var sep = Math.min(130, uiW * 0.25);
    var pX = viewW * 0.5 - sep, eX = viewW * 0.5 + sep, fighterY = floorY - 46;
    drawBoxer(ctx, pX, fighterY, 1, '#DBA87E', PAL.gold, PAL.crimson, f.p, false, timeNow);
    drawBoxer(ctx, eX, fighterY, -1, f.oppDef.skin, f.oppDef.glove, f.oppDef.band, f.e, true, timeNow);

    for (var si = 0; si < f.sparks.length; si++) {
      var sp = f.sparks[si];
      ctx.save();
      ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc((sp.side === 'p' ? pX : eX) + sp.ox, fighterY - 20 + sp.oy, sp.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (var fi = 0; fi < f.floats.length; fi++) {
      var fl = f.floats[fi];
      ctx.save();
      ctx.globalAlpha = Math.min(1, fl.life / Math.max(0.05, fl.maxLife * 0.6));
      UI.drawText(ctx, fl.text, (fl.side === 'p' ? pX : eX) + fl.ox, fighterY - 36 + fl.oy, 160, fl.size, fl.color, 'center', '900', PAL.ink);
      ctx.restore();
    }

    if (f.bannerT > 0 && f.bannerText) {
      var bw = Math.min(uiW - 24, 330);
      UI.fillRoundRect(ctx, viewW * 0.5 - bw * 0.5, ringTop + 12, bw, 32, 14, '#14100D', f.bannerColor, 1.8);
      UI.drawText(ctx, f.bannerText, viewW * 0.5, ringTop + 28, bw - 16, 13.5, f.bannerColor, 'center', '900');
    } else if (f.activeTactic) {
      var tName = '';
      for (var ti = 0; ti < Cfg.ROUND_TACTICS.length; ti++) if (Cfg.ROUND_TACTICS[ti].id === f.activeTactic) tName = Cfg.ROUND_TACTICS[ti].name;
      UI.drawText(ctx, '本回合战术：【' + tName + '】', viewW * 0.5, ringTop + 18, uiW - 24, 11.5, PAL.gold, 'center', '800');
    }

    UI.drawButton(ctx, { x: uiX + uiW - 56, y: ringTop + 8, w: 48, h: 26 }, '撤退', { id: 'arena_retreat', style: 'muted', fontSize: 11, radius: 8 }, bgZones, pressedId, actions.retreatFight);

    ctx.restore();

    var ctrlY = viewH - ctrlH - lay.safeBot, gap = 10;
    var isCounterHot = f.p.counterWinT > 0;
    var noGuard = !!(f.cupRule && f.cupRule.noGuard);
    if (lay.isWide) {
      var bw4 = Math.floor((uiW - gap * 3) / 4), bh4 = 66, by4 = ctrlY + 18;
      UI.drawButton(ctx, { x: uiX, y: by4, w: bw4, h: bh4 }, '刺拳 (J)', { id: 'act_jab', style: 'cyan', sub: '耗体' + Math.round(f.pBuild.jabCost) + ' · 快/打断', radius: 14 }, bgZones, pressedId, function () { actions.fightAct('jab'); });
      UI.drawButton(ctx, { x: uiX + bw4 + gap, y: by4, w: bw4, h: bh4 }, isCounterHot ? '★ 迎击重拳 (K)' : '重拳 (K)', { id: 'act_heavy', style: isCounterHot ? 'gold' : 'crimson', sub: '耗体18 · 破架重伤', radius: 14 }, bgZones, pressedId, function () { actions.fightAct('heavy'); });
      UI.drawButton(ctx, { x: uiX + (bw4 + gap) * 2, y: by4, w: bw4, h: bh4 }, noGuard ? '禁格挡(无盾周)' : '抱架格挡 (L)', { id: 'act_guard', style: noGuard ? 'muted' : 'dark', sub: noGuard ? '本周规则禁用' : '点按/按住 · 精准反震', radius: 14, onHoldStart: function () { actions.fightAct('guard_start'); }, onHoldEnd: function () { actions.fightAct('guard_end'); } }, bgZones, pressedId, function () { actions.fightAct('guard_start'); });
      UI.drawButton(ctx, { x: uiX + (bw4 + gap) * 3, y: by4, w: bw4, h: bh4 }, '毫秒摇闪 (Space)', { id: 'act_slip', style: 'sage', sub: '耗体' + f.pBuild.slipCost + ' · 躲拳开迎击', radius: 14 }, bgZones, pressedId, function () { actions.fightAct('slip'); });
    } else {
      var bw2 = Math.floor((uiW - gap) * 0.5), bh2 = 56;
      UI.drawButton(ctx, { x: uiX, y: ctrlY, w: bw2, h: bh2 }, '刺拳', { id: 'act_jab', style: 'cyan', sub: '耗体' + Math.round(f.pBuild.jabCost) + ' · 快/打断', radius: 13 }, bgZones, pressedId, function () { actions.fightAct('jab'); });
      UI.drawButton(ctx, { x: uiX + bw2 + gap, y: ctrlY, w: bw2, h: bh2 }, isCounterHot ? '★ 迎击重拳' : '重拳', { id: 'act_heavy', style: isCounterHot ? 'gold' : 'crimson', sub: '耗体18 · 破架重伤', radius: 13 }, bgZones, pressedId, function () { actions.fightAct('heavy'); });
      UI.drawButton(ctx, { x: uiX, y: ctrlY + bh2 + 8, w: bw2, h: bh2 }, noGuard ? '禁格挡(无盾周)' : '抱架格挡', { id: 'act_guard', style: noGuard ? 'muted' : 'dark', sub: noGuard ? '本周规则禁用' : '点按/按住 · 精准反震', radius: 13, onHoldStart: function () { actions.fightAct('guard_start'); }, onHoldEnd: function () { actions.fightAct('guard_end'); } }, bgZones, pressedId, function () { actions.fightAct('guard_start'); });
      UI.drawButton(ctx, { x: uiX + bw2 + gap, y: ctrlY + bh2 + 8, w: bw2, h: bh2 }, '毫秒摇闪', { id: 'act_slip', style: 'sage', sub: '耗体' + f.pBuild.slipCost + ' · 躲拳开迎击', radius: 13 }, bgZones, pressedId, function () { actions.fightAct('slip'); });
    }

    /* 回合间隙 3 选 1 战术卡浮层（bgZones 已置空，杜绝点穿透） */
    if (f.phase === 'tactic') {
      ctx.save();
      ctx.globalAlpha = 0.80;
      ctx.fillStyle = '#090706';
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();

      var pW = Math.min(uiW, 420), pH = 340;
      var pX = Math.round((viewW - pW) * 0.5);
      var pY = Math.max(safeTop + 10, Math.round((viewH - pH) * 0.5));
      UI.fillRoundRect(ctx, pX, pY, pW, pH, 18, PAL.panel, PAL.gold, 2);
      UI.drawText(ctx, '第 ' + f.round + ' 回合结束 · 选择下回合战术', viewW * 0.5, pY + 28, pW - 24, 16, PAL.goldBright, 'center', '900');
      UI.drawText(ctx, '选定即刻进入第 ' + (f.round + 1) + ' 回合', viewW * 0.5, pY + 52, pW - 24, 11.5, PAL.muted, 'center', '700');

      for (var tc = 0; tc < f.tacticChoices.length; tc++) {
        var card = f.tacticChoices[tc];
        var rect = { x: pX + 16, y: pY + 74 + tc * 84, w: pW - 32, h: 74 };
        UI.drawButton(ctx, rect, card.name, {
          id: 'tactic_' + tc, style: 'dark', sub: card.desc, fontSize: 15, subSize: 11.5, radius: 13
        }, hitZones, pressedId, (function (tid) { return function () { actions.pickTactic(tid); }; })(card.id));
      }
    }
  }

  global.BGArenaScene = { renderArena: renderArena };
})(typeof window !== 'undefined' ? window : globalThis);
