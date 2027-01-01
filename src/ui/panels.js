/**
 * 《超酷黑金杯》V4.1 纯 Canvas 弹窗层（零 DOM，支持双向离线暗号码拨盘输入 + 8项成就墙）
 */
(function (global) {
  'use strict';

  var Cfg = global.BGConfig;
  var Bal = global.BGBalance;
  var UI = global.BGUI;

  function renderModal(ctx, state, viewW, viewH, hitZones, pressedId, actions) {
    var m = state.modal;
    if (!m) return;
    var PAL = Cfg.PAL;
    var lay = UI.getLayout(viewW, viewH);
    var pW = Math.min(lay.uiW, 430);
    var pX = Math.round((viewW - pW) * 0.5);
    var safeTop = lay.safeTop;

    ctx.save();
    ctx.globalAlpha = 0.82;
    ctx.fillStyle = '#090706';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();

    if (m.type === 'preview') {
      var opp = m.opp;
      var pH = 356;
      var pY = Math.max(safeTop + 8, Math.round((viewH - pH) * 0.5));
      UI.fillRoundRect(ctx, pX, pY, pW, pH, 18, PAL.panel, PAL.gold, 2);
      UI.drawText(ctx, opp.title, viewW * 0.5, pY + 26, pW - 24, 13, PAL.gold, 'center', '900');
      UI.drawText(ctx, opp.name, viewW * 0.5, pY + 54, pW - 24, 18.5, PAL.cream, 'center', '900');
      var stDef = Cfg.getStyleDef(opp.styleId);
      UI.drawText(ctx, '流派：' + stDef.name + '  ·  血量 ' + opp.maxHp + '  ·  重拳 ' + opp.heavyDmg, viewW * 0.5, pY + 84, pW - 24, 12.5, PAL.cyan, 'center', '800');

      UI.fillRoundRect(ctx, pX + 16, pY + 104, pW - 32, 122, 12, PAL.panelDeep, '#5C2C26', 1.3);
      UI.drawText(ctx, opp.cupRule ? '本周限定规则 & 词条' : '对手携带词条（针对调整秘籍！）', pX + 28, pY + 122, pW - 56, 12, '#F5B5AD', 'left', '900');
      var lineY = pY + 148;
      if (opp.cupRule) {
        UI.drawText(ctx, '★ ' + opp.cupRule.rule, pX + 28, lineY, pW - 56, 11.5, PAL.goldBright, 'left', '800');
        lineY += 24;
      }
      if (opp.affixes && opp.affixes.length) {
        for (var ai = 0; ai < opp.affixes.length; ai++) {
          var ad = Cfg.getAffixDef(opp.affixes[ai]);
          if (ad) {
            UI.drawText(ctx, '• 【' + ad.name + '】' + ad.desc, pX + 28, lineY + ai * 24, pW - 56, 11.5, PAL.cream, 'left', '700');
          }
        }
      } else if (!opp.cupRule) {
        UI.drawText(ctx, '• 常规主线新秀（无词条，适合练手感与摇闪迎击）', pX + 28, lineY + 8, pW - 56, 11.5, PAL.muted, 'left', '700');
      }

      UI.drawText(ctx, '胜场奖励：+' + opp.rewards.gold + ' 金币 · +' + opp.rewards.soul + ' 拳魂 · 影响力 +' + opp.rewards.inf, viewW * 0.5, pY + 248, pW - 28, 12, PAL.goldBright, 'center', '800');

      var half = Math.floor((pW - 44) * 0.5);
      UI.drawButton(ctx, { x: pX + 16, y: pY + pH - 64, w: half, h: 46 }, '回去调秘籍', { id: 'prev_cancel', style: 'dark', radius: 12 }, hitZones, pressedId, actions.closeModal);
      UI.drawButton(ctx, { x: pX + 28 + half, y: pY + pH - 64, w: half, h: 46 }, '登台开战！', { id: 'prev_go', style: 'gold', radius: 12, fontSize: 15 }, hitZones, pressedId, function () { actions.startFight(opp); });
      return;
    }

    if (m.type === 'event') {
      var ev = m.ev, eH = 384;
      var eY = Math.max(safeTop + 8, Math.round((viewH - eH) * 0.5));
      UI.fillRoundRect(ctx, pX, eY, pW, eH, 18, PAL.panel, PAL.cyan, 2);
      UI.drawText(ctx, '⚡ 拳馆随机事件', viewW * 0.5, eY + 24, pW - 24, 12.5, PAL.cyan, 'center', '900');
      UI.drawText(ctx, ev.title, viewW * 0.5, eY + 50, pW - 24, 17, PAL.goldBright, 'center', '900');
      UI.drawWrappedText(ctx, ev.body, viewW * 0.5, eY + 86, pW - 36, 17, 3, 12.5, PAL.cream, 'center', '600');

      for (var ci = 0; ci < ev.choices.length; ci++) {
        var ch = ev.choices[ci];
        UI.drawButton(ctx, { x: pX + 16, y: eY + 126 + ci * 78, w: pW - 32, h: 68 }, ch.label, {
          id: 'ev_ch_' + ci, style: ci === 0 ? 'gold' : 'dark', sub: ch.hint, fontSize: 13.5, subSize: 11, radius: 12
        }, hitZones, pressedId, (function (idx) { return function () { actions.resolveEvent(idx); }; })(ci));
      }
      return;
    }

    if (m.type === 'result') {
      var rH = 342;
      var rY = Math.max(safeTop + 8, Math.round((viewH - rH) * 0.5));
      UI.fillRoundRect(ctx, pX, rY, pW, rH, 18, PAL.panel, m.isWin ? PAL.gold : PAL.crimson, 2.2);
      UI.drawText(ctx, m.isWin ? (m.isKO ? '★ KO 完胜！ ★' : '★ 判定获胜！ ★') : '惜败落幕', viewW * 0.5, rY + 34, pW - 24, 21, m.isWin ? PAL.goldBright : PAL.crimson, 'center', '900');
      UI.drawText(ctx, '对手：' + m.oppName, viewW * 0.5, rY + 64, pW - 24, 13, PAL.cream, 'center', '800');

      UI.fillRoundRect(ctx, pX + 18, rY + 84, pW - 36, 118, 12, PAL.panelDeep, PAL.border, 1);
      UI.drawText(ctx, '总输出 ' + m.stats.dealt + ' · 破架 ' + m.stats.breaks + ' 次 · 暴击 ' + m.stats.crits + ' 次', viewW * 0.5, rY + 108, pW - 48, 12, PAL.cream, 'center', '800');
      UI.drawText(ctx, '完美摇闪 ' + m.stats.dodged + ' 次 · 精准格挡 ' + m.stats.parried + ' 次', viewW * 0.5, rY + 134, pW - 48, 12, PAL.cyan, 'center', '800');
      UI.drawText(ctx, '战利品：+' + m.gold + ' 金币 · +' + m.soul + ' 拳魂' + (m.inf ? (' · 影响力 +' + m.inf) : ''), viewW * 0.5, rY + 164, pW - 48, 12.5, PAL.goldBright, 'center', '900');
      if (m.summary) UI.drawWrappedText(ctx, m.summary, viewW * 0.5, rY + 232, pW - 36, 16, 2, 11.5, PAL.sage, 'center', '800');

      UI.drawButton(ctx, { x: pX + 32, y: rY + rH - 64, w: pW - 64, h: 46 }, '返回黑金拳馆', { id: 'res_ok', style: 'gold', fontSize: 15, radius: 13 }, hitZones, pressedId, actions.exitFight);
      return;
    }

    if (m.type === 'retire') {
      var rtH = 360;
      var rtY = Math.max(safeTop + 8, Math.round((viewH - rtH) * 0.5));
      UI.fillRoundRect(ctx, pX, rtY, pW, rtH, 18, PAL.panel, PAL.gold, 2);
      UI.drawText(ctx, '★ 名人堂立碑与传功仪式 ★', viewW * 0.5, rtY + 28, pW - 24, 16.5, PAL.goldBright, 'center', '900');
      UI.drawText(ctx, '选择接班的梯队弟子（传承 +5% 光环 + 招牌秘籍1槽）', viewW * 0.5, rtY + 54, pW - 28, 11.5, PAL.muted, 'center', '700');

      var inhId = state.equippedManuals[0] || 'm_hook';
      var inhDef = Cfg.getManualDef(inhId);
      UI.drawText(ctx, '本次刻碑镇馆绝学：【' + (inhDef ? inhDef.name : '裂石重勾') + '】', viewW * 0.5, rtY + 80, pW - 28, 12.5, PAL.cyan, 'center', '800');

      for (var di = 0; di < state.disciples.length && di < 3; di++) {
        var d = state.disciples[di];
        UI.drawButton(ctx, { x: pX + 18, y: rtY + 104 + di * 60, w: pW - 36, h: 52 }, '提拔 [' + d.grade + '级] ' + d.name, {
          id: 'ret_pick_' + di, style: 'gold', sub: '力' + d.str + ' 耐' + d.sta + ' 速' + d.spd + ' 技' + d.tec + ' 商' + d.iq, fontSize: 13, subSize: 10.5, radius: 11
        }, hitZones, pressedId, (function (idx) { return function () { actions.confirmRetire(idx, inhId); }; })(di));
      }
      UI.drawButton(ctx, { x: pX + 56, y: rtY + rtH - 52, w: pW - 112, h: 38 }, '先不退役', { id: 'ret_cancel', style: 'dark', radius: 10 }, hitZones, pressedId, actions.closeModal);
      return;
    }

    /* 离线暗号码双向互踢（纯 Canvas 6 位字符拨盘，零 DOM 输入框） */
    if (m.type === 'cipher') {
      var cH = 410;
      var cY = Math.max(safeTop + 8, Math.round((viewH - cH) * 0.5));
      var myCode = Bal.encodeCipher(state);
      UI.fillRoundRect(ctx, pX, cY, pW, cH, 18, PAL.panel, PAL.sage, 2);
      UI.drawText(ctx, '离线拳手暗号码 · 朋友互踢（零外链）', viewW * 0.5, cY + 26, pW - 24, 14.5, PAL.sage, 'center', '900');
      UI.drawText(ctx, '我的暗号码（发给朋友）：' + myCode, viewW * 0.5, cY + 54, pW - 24, 14, PAL.goldBright, 'center', '900');
      UI.drawText(ctx, '拨动下方 6 位字符输入朋友暗号码（BG4-XXX-XXX）：', viewW * 0.5, cY + 84, pW - 28, 11.5, PAL.muted, 'center', '700');

      var slotW = Math.floor((pW - 44 - 30) / 6);
      var startX = Math.round(viewW * 0.5 - (slotW * 6 + 30) * 0.5);
      for (var si = 0; si < 6; si++) {
        var sx = startX + si * (slotW + 6);
        var chVal = (state.cipherInput && state.cipherInput[si]) || '0';
        UI.drawButton(ctx, { x: sx, y: cY + 104, w: slotW, h: 34 }, '▲', { id: 'cp_up_' + si, style: 'dark', fontSize: 12, radius: 8 }, hitZones, pressedId, (function (k) { return function () { actions.stepCipher(k, 1); }; })(si));
        UI.fillRoundRect(ctx, sx, cY + 144, slotW, 44, 9, PAL.panelDeep, PAL.gold, 1.4);
        UI.drawText(ctx, chVal, sx + slotW * 0.5, cY + 166, slotW - 4, 20, PAL.goldBright, 'center', '900');
        UI.drawButton(ctx, { x: sx, y: cY + 194, w: slotW, h: 34 }, '▼', { id: 'cp_dn_' + si, style: 'dark', fontSize: 12, radius: 8 }, hitZones, pressedId, (function (k) { return function () { actions.stepCipher(k, -1); }; })(si));
      }

      var curCode = 'BG4-' + state.cipherInput.slice(0, 3).join('') + '-' + state.cipherInput.slice(3, 6).join('');
      var valid = !!Bal.decodeCipher(curCode);
      UI.drawText(ctx, '当前拨盘：' + curCode + (valid ? '（校验通过 ✓）' : '（校验未过，请核对）'), viewW * 0.5, cY + 248, pW - 24, 11.5, valid ? PAL.sage : PAL.crimson, 'center', '800');

      var bwC = Math.floor((pW - 44) * 0.5);
      UI.drawButton(ctx, { x: pX + 16, y: cY + 272, w: bwC, h: 42 }, '重置为我的暗号', { id: 'cp_reset', style: 'cyan', fontSize: 12, radius: 10 }, hitZones, pressedId, actions.resetCipher);
      UI.drawButton(ctx, { x: pX + 28 + bwC, y: cY + 272, w: bwC, h: 42 }, '向此暗号码开战！', { id: 'cp_go', style: valid ? 'gold' : 'muted', fontSize: 12.5, radius: 10 }, hitZones, pressedId, actions.fightCipher);

      UI.drawButton(ctx, { x: pX + 64, y: cY + cH - 54, w: pW - 128, h: 38 }, '关闭', { id: 'ciph_close', style: 'dark', radius: 10 }, hitZones, pressedId, actions.closeModal);
      return;
    }

    /* 8 项成就里程碑墙 */
    if (m.type === 'ach') {
      var aH = Math.min(viewH - safeTop - 28, 470);
      var aY = Math.max(safeTop + 8, Math.round((viewH - aH) * 0.5));
      UI.fillRoundRect(ctx, pX, aY, pW, aH, 18, PAL.panel, PAL.gold, 2);
      UI.drawText(ctx, '🏆 黑金成就墙（' + state.achievements.length + '/8 · 解锁自动发拳魂）', viewW * 0.5, aY + 26, pW - 24, 14, PAL.goldBright, 'center', '900');

      var rowA = Math.floor((aH - 102) / 8);
      for (var ai2 = 0; ai2 < Cfg.ACHIEVEMENTS.length; ai2++) {
        var ac = Cfg.ACHIEVEMENTS[ai2];
        var done = state.achievements.indexOf(ac.id) >= 0;
        var ry = aY + 46 + ai2 * rowA;
        UI.fillRoundRect(ctx, pX + 14, ry, pW - 28, rowA - 5, 8, PAL.panelDeep, done ? PAL.gold : PAL.border, 1);
        UI.drawText(ctx, (done ? '★ ' : '○ ') + ac.name + '（+' + ac.soul + '魂）', pX + 22, ry + (rowA - 5) * 0.36, pW - 50, 11.5, done ? PAL.goldBright : PAL.cream, 'left', '900');
        UI.drawText(ctx, ac.desc, pX + 22, ry + (rowA - 5) * 0.74, pW - 50, 9.5, PAL.muted, 'left', '600');
      }
      UI.drawButton(ctx, { x: pX + 64, y: aY + aH - 48, w: pW - 128, h: 36 }, '关闭', { id: 'ach_close', style: 'dark', radius: 10 }, hitZones, pressedId, actions.closeModal);
      return;
    }

    if (m.type === 'test') {
      var tH = 340;
      var tY = Math.max(safeTop + 8, Math.round((viewH - tH) * 0.5));
      UI.fillRoundRect(ctx, pX, tY, pW, tH, 18, PAL.panel, PAL.cyan, 2);
      UI.drawText(ctx, 'V4.1 测试版快捷面板（30秒验全量内容）', viewW * 0.5, tY + 28, pW - 24, 14.5, PAL.cyan, 'center', '900');
      UI.drawButton(ctx, { x: pX + 20, y: tY + 56, w: pW - 40, h: 48 }, '一键直通名人堂 & 解锁无尽赛/升重战/商圈', { id: 'tst_endless', style: 'gold', sub: '同时补齐中后期 5 维属性、宿敌与轻量级金腰带', radius: 11 }, hitZones, pressedId, function () { actions.testShortcut('unlock_endless'); });
      UI.drawButton(ctx, { x: pX + 20, y: tY + 114, w: pW - 40, h: 48 }, '发放测试资源（+3500金 / +180拳魂 / +80影响）', { id: 'tst_funds', style: 'sage', sub: '快速验装备重铸、设施扩建与 4 件套流派共鸣', radius: 11 }, hitZones, pressedId, function () { actions.testShortcut('add_funds'); });
      UI.drawButton(ctx, { x: pX + 20, y: tY + 172, w: pW - 40, h: 48 }, '立刻触发 1 次经营随机周事件（8事件池）', { id: 'tst_event', style: 'cyan', sub: '含自办商业主赛、脱水降重、网红踢馆等', radius: 11 }, hitZones, pressedId, function () { actions.testShortcut('force_event'); });
      UI.drawButton(ctx, { x: pX + 64, y: tY + tH - 54, w: pW - 128, h: 38 }, '关闭', { id: 'tst_close', style: 'dark', radius: 10 }, hitZones, pressedId, actions.closeModal);
    }
  }

  global.BGPanels = { renderModal: renderModal };
})(typeof window !== 'undefined' ? window : globalThis);
