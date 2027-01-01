/**
 * 《超酷黑金杯》V4.1 拳馆主场景（5 Tab 清晰分流，弹窗激活时自动锁死底层热区杜绝点穿透）
 */
(function (global) {
  'use strict';

  var Cfg = global.BGConfig;
  var Bal = global.BGBalance;
  var UI = global.BGUI;

  function renderGym(ctx, state, viewW, viewH, hitZones, pressedId, actions) {
    var PAL = Cfg.PAL;
    var lay = UI.getLayout(viewW, viewH);
    var uiX = lay.uiX, uiW = lay.uiW, safeTop = lay.safeTop;
    var build = Bal.computePlayerBuild(state);
    var activeZones = state.modal ? null : hitZones;

    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, viewW, viewH);

    /* 顶部三货币 + 拳手与 P4P 状态栏 */
    var hdrH = 66;
    UI.fillRoundRect(ctx, uiX, safeTop, uiW, hdrH, 14, PAL.panel, PAL.goldDeep, 1.5);
    UI.drawText(ctx, state.fighter.name + ' · ' + state.fighter.age + '岁 · ' + Bal.getP4PRankText(state), uiX + 10, safeTop + 16, uiW - 144, 11.5, PAL.cream, 'left', '900');
    UI.drawButton(ctx, { x: uiX + uiW - 130, y: safeTop + 6, w: 58, h: 24 }, '成就' + state.achievements.length + '/8', { id: 'open_ach', style: 'sage', fontSize: 10, radius: 7 }, activeZones, pressedId, actions.openAch);
    UI.drawButton(ctx, { x: uiX + uiW - 68, y: safeTop + 6, w: 60, h: 24 }, '测试捷径', { id: 'open_test', style: 'cyan', fontSize: 10, radius: 7 }, activeZones, pressedId, actions.openTest);

    var fatWarn = build.fatigue >= 40 ? (' · 疲劳' + build.fatigue + '!') : (' · 疲劳' + build.fatigue);
    UI.drawText(ctx, '金 ' + state.gold + ' · 魂 ' + state.soul + ' · 影响 ' + state.influence + fatWarn, uiX + 10, safeTop + 44, uiW - 122, 11.5, build.fatigue >= 40 ? '#FF8B80' : PAL.goldBright, 'left', '800');
    var stBadge = build.style.name + (build.styleTier > 0 ? (' L' + build.styleTier) : '');
    UI.fillRoundRect(ctx, uiX + uiW - 110, safeTop + 36, 102, 22, 8, '#171310', build.style.color, 1);
    UI.drawText(ctx, stBadge, uiX + uiW - 59, safeTop + 47, 96, 10, build.style.color, 'center', '900');

    var navH = 54;
    var contentTop = safeTop + hdrH + 8;
    var contentBot = viewH - navH - lay.safeBot - 8;
    var contentH = Math.max(260, contentBot - contentTop);

    if (state.tab === 'arena') renderArenaTab(ctx, state, build, uiX, contentTop, uiW, contentH, activeZones, pressedId, actions);
    else if (state.tab === 'gym') renderGymTab(ctx, state, build, uiX, contentTop, uiW, contentH, activeZones, pressedId, actions);
    else if (state.tab === 'gear') renderGearTab(ctx, state, build, uiX, contentTop, uiW, contentH, activeZones, pressedId, actions);
    else if (state.tab === 'conquer') renderConquerTab(ctx, state, build, uiX, contentTop, uiW, contentH, activeZones, pressedId, actions);
    else renderHallTab(ctx, state, build, uiX, contentTop, uiW, contentH, activeZones, pressedId, actions);

    if (state.toastT > 0 && state.toastText) {
      var tw = Math.min(uiW - 16, 370);
      var ty = contentTop + 6;
      UI.fillRoundRect(ctx, viewW * 0.5 - tw * 0.5, ty, tw, 30, 12, '#100D0B', state.toastColor, 1.6);
      UI.drawText(ctx, state.toastText, viewW * 0.5, ty + 15, tw - 16, 11.5, state.toastColor, 'center', '900');
    }

    var navY = viewH - navH - lay.safeBot;
    var tabs = [
      { id: 'arena',   label: '擂台' },
      { id: 'gym',     label: '特训' },
      { id: 'gear',    label: '秘籍' },
      { id: 'conquer', label: '争霸' },
      { id: 'hall',    label: '传承' }
    ];
    var tabGap = 5;
    var tabW = Math.floor((uiW - tabGap * 4) / 5);
    for (var ti = 0; ti < tabs.length; ti++) {
      var tb = tabs[ti];
      UI.drawButton(ctx, { x: uiX + ti * (tabW + tabGap), y: navY, w: tabW, h: navH - 4 }, tb.label, {
        id: 'tab_' + tb.id, style: state.tab === tb.id ? 'gold' : 'dark', fontSize: 12.5, radius: 11
      }, activeZones, pressedId, (function (tid) { return function () { actions.setTab(tid); }; })(tb.id));
    }
  }

  function renderArenaTab(ctx, state, build, x, y, w, h, hitZones, pressedId, actions) {
    var PAL = Cfg.PAL;
    var card1H = 118;
    UI.fillRoundRect(ctx, x, y, w, card1H, 14, PAL.panel, PAL.border, 1.3);
    UI.drawText(ctx, '5维战力（传承 +' + Math.round(build.aura * 100) + '% · 金腰带 ' + state.belts.length + '/4 · 商圈 ' + state.conqueredDistricts.length + '/6）', x + 12, y + 17, w - 24, 11.5, PAL.gold, 'left', '900');
    UI.drawText(ctx, '力' + build.stats.str + ' · 耐' + build.stats.sta + ' · 速' + build.stats.spd + ' · 技' + build.stats.tec + ' · 商' + build.stats.iq + '   |   血' + build.maxHp + ' 刺' + build.jabDmg + ' 重' + build.heavyDmg, x + 12, y + 40, w - 24, 11.5, PAL.cream, 'left', '800');
    var sDesc = build.styleTier >= 2 ? build.style.desc2 : (build.styleTier === 1 ? build.style.desc1 : '去【秘籍】装满 2/4 本同流派秘籍触发共鸣');
    UI.fillRoundRect(ctx, x + 10, y + 60, w - 20, 48, 10, '#16120F', build.style.color, 1);
    UI.drawWrappedText(ctx, '【' + build.style.name + '】' + sDesc, x + 18, y + 84, w - 36, 15, 2, 11, build.style.color, 'left', '800');

    var statY = y + card1H + 7;
    UI.fillRoundRect(ctx, x, statY, w, 30, 9, PAL.panelDeep, PAL.border, 1);
    UI.drawText(ctx, '战绩 ' + state.wins + '胜' + state.losses + '负 · KO ' + state.koCount + ' · 主线 ' + Math.min(18, state.mainlineIdx) + '/18 · 无尽 #' + state.bestEndless, x + w * 0.5, statY + 15, w - 16, 11, PAL.gold, 'center', '800');

    var btnTop = statY + 38;
    var availH = Math.max(180, h - (btnTop - y));
    var bH = Math.min(60, Math.floor((availH - 27) / 4));

    if (!state.hallUnlocked) {
      var nextOp = Cfg.OPPONENTS_18[Math.min(17, state.mainlineIdx)];
      UI.drawButton(ctx, { x: x, y: btnTop, w: w, h: bH }, '主线第 ' + nextOp.id + '/18 战 · ' + nextOp.name, {
        id: 'fight_main', style: 'gold', sub: nextOp.title + ' · 奖 ' + nextOp.gold + '金 + ' + nextOp.soul + '魂', fontSize: 14, radius: 13
      }, hitZones, pressedId, function () { actions.openMatch('mainline'); });
    } else {
      UI.drawButton(ctx, { x: x, y: btnTop, w: w, h: bH }, '★ 出战无尽职业联赛 · 第 #' + state.endlessRank + ' 阶', {
        id: 'fight_endless', style: 'gold', sub: '16词条动态强敌 · 高额金币与拳魂', fontSize: 14, radius: 13
      }, hitZones, pressedId, function () { actions.openMatch('endless'); });
    }

    var r2Y = btnTop + bH + 8;
    var cup = Cfg.getCurrentWeeklyCup();
    UI.drawButton(ctx, { x: x, y: r2Y, w: w, h: bH }, '⚡ 本周主题杯：' + cup.name + '（已夺 ' + state.weeklyCupWins + ' 冠）', {
      id: 'fight_cup', style: 'cyan', sub: cup.rule, fontSize: 13, radius: 13
    }, hitZones, pressedId, function () { actions.openMatch('weekly_cup'); });

    var r3Y = r2Y + bH + 8;
    UI.drawButton(ctx, { x: x, y: r3Y, w: w, h: bH }, state.rivalReady ? '⚠ 宿敌复仇战（携带针对反制词条登门！）' : '宿敌复仇战（打正赛后触发）', {
      id: 'fight_rival', style: state.rivalReady ? 'crimson' : 'muted', sub: state.rivalReady ? '针对你上局流派进化回归，高额悬赏' : '连胜或惜败后将激发宿敌', fontSize: 13, radius: 13
    }, hitZones, pressedId, state.rivalReady ? function () { actions.openMatch('rival'); } : null);

    var r4Y = r3Y + bH + 8;
    var halfW = Math.floor((w - 8) * 0.5);
    UI.drawButton(ctx, { x: x, y: r4Y, w: halfW, h: bH }, '踢馆保卫战', { id: 'fight_invader', style: 'dark', sub: '速刷影响力与拳魂', fontSize: 13, radius: 12 }, hitZones, pressedId, function () { actions.openMatch('invader'); });
    UI.drawButton(ctx, { x: x + halfW + 8, y: r4Y, w: halfW, h: bH }, '离线暗号约战', { id: 'open_cipher', style: 'sage', sub: '输入朋友暗号码互踢', fontSize: 13, radius: 12 }, hitZones, pressedId, actions.openCipher);
  }

  function renderGymTab(ctx, state, build, x, y, w, h, hitZones, pressedId, actions) {
    var PAL = Cfg.PAL;
    var inc = Bal.computeCourseIncome(state);
    var halfW = Math.floor((w - 8) * 0.5);

    UI.drawButton(ctx, { x: x, y: y, w: w - 102, h: 48 }, '商业团课（+' + inc.gold + '金 · +' + inc.inf + '影响）', {
      id: 'gym_course', style: 'gold', sub: '商圈加成 +' + Math.round(inc.distBonus * 100) + '% · 降疲劳', fontSize: 12.5, radius: 12
    }, hitZones, pressedId, actions.runCourse);

    UI.drawButton(ctx, { x: x + w - 94, y: y, w: 94, h: 48 }, '理疗降疲', {
      id: 'gym_rehab', style: build.fatigue >= 30 ? 'sage' : 'dark', sub: '疲劳 ' + build.fatigue + '/100', fontSize: 12, radius: 12
    }, hitZones, pressedId, actions.restRehab);

    var trY = y + 56;
    UI.fillRoundRect(ctx, x, trY, w, 122, 14, PAL.panel, PAL.border, 1.2);
    UI.drawText(ctx, '5 维魔鬼特训（特训区 Lv.' + state.facilities.camp + ' · 疲劳>=40降耐速）', x + 12, trY + 17, w - 24, 11.5, PAL.gold, 'left', '900');

    var statsMeta = [{ k: 'str', n: '力' }, { k: 'sta', n: '耐' }, { k: 'spd', n: '速' }, { k: 'tec', n: '技' }, { k: 'iq', n: '商' }];
    var bw5 = Math.floor((w - 24 - 24) / 5);
    for (var i = 0; i < 5; i++) {
      var sm = statsMeta[i];
      var curV = state.fighter[sm.k] || 14;
      var cost = Math.round(90 + curV * 9);
      UI.drawButton(ctx, { x: x + 12 + i * (bw5 + 6), y: trY + 32, w: bw5, h: 78 }, sm.n + ' ' + curV, {
        id: 'train_' + sm.k, style: state.gold >= cost ? 'cyan' : 'muted', sub: cost + '金', fontSize: 12, subSize: 9.5, radius: 10
      }, hitZones, pressedId, (function (sk) { return function () { actions.trainStat(sk); }; })(sm.k));
    }

    var facTop = trY + 130;
    var facAvailH = Math.max(120, h - (facTop - y));
    var rowH = Math.min(54, Math.floor((facAvailH - 18) / 4));
    for (var fi = 0; fi < Cfg.FACILITIES.length; fi++) {
      var fd = Cfg.FACILITIES[fi];
      var flv = state.facilities[fd.id] || 1;
      var fCost = Bal.getFacilityCost(fd, flv);
      var fy = facTop + fi * (rowH + 6);
      UI.fillRoundRect(ctx, x, fy, w, rowH, 11, PAL.panelDeep, PAL.border, 1);
      UI.drawText(ctx, fd.name + '  Lv.' + flv + '/' + fd.maxLv, x + 12, fy + rowH * 0.34, w - 108, 12.5, PAL.cream, 'left', '900');
      UI.drawText(ctx, fd.desc, x + 12, fy + rowH * 0.72, w - 108, 10.5, PAL.muted, 'left', '600');
      UI.drawButton(ctx, { x: x + w - 90, y: fy + 7, w: 80, h: rowH - 14 }, flv >= fd.maxLv ? '已满' : (fCost + '金'), {
        id: 'fac_' + fd.id, style: flv >= fd.maxLv ? 'muted' : (state.gold >= fCost ? 'sage' : 'muted'), fontSize: 11, radius: 9
      }, hitZones, pressedId, (function (fid) { return function () { actions.upgradeFacility(fid); }; })(fd.id));
    }
  }

  function renderGearTab(ctx, state, build, x, y, w, h, hitZones, pressedId, actions) {
    var PAL = Cfg.PAL;
    var gearH = 120;
    UI.fillRoundRect(ctx, x, y, w, gearH, 14, PAL.panel, PAL.goldDeep, 1.3);
    UI.drawText(ctx, '黑金装备与重铸（350金 + 18魂洗流派词条）', x + 12, y + 16, w - 24, 11.5, PAL.gold, 'left', '900');

    var rfGName = '无词条', rfAName = '无词条';
    for (var ri = 0; ri < Cfg.REFORGE_AFFIXES.length; ri++) {
      if (Cfg.REFORGE_AFFIXES[ri].id === state.gloveReforge) rfGName = Cfg.REFORGE_AFFIXES[ri].name;
      if (Cfg.REFORGE_AFFIXES[ri].id === state.guardReforge) rfAName = Cfg.REFORGE_AFFIXES[ri].name;
    }

    var gw = Math.floor((w - 104) / 4);
    for (var gi = 0; gi < Cfg.GLOVES.length; gi++) {
      var gl = Cfg.GLOVES[gi];
      var gOwn = state.ownedGloves.indexOf(gl.id) >= 0;
      var gEq = state.equippedGlove === gl.id;
      UI.drawButton(ctx, { x: x + 8 + gi * (gw + 4), y: y + 29, w: gw, h: 38 }, gl.name.slice(0, 4), {
        id: 'gl_' + gl.id, style: gEq ? 'gold' : (gOwn ? 'dark' : 'muted'), sub: gEq ? '已装' : (gOwn ? '穿戴' : (gl.cost + '金')), fontSize: 10.5, subSize: 9, radius: 8
      }, hitZones, pressedId, (function (id) { return function () { actions.buyGear('glove', id); }; })(gl.id));
    }
    UI.drawButton(ctx, { x: x + w - 82, y: y + 29, w: 74, h: 38 }, '重铸拳套', { id: 'rf_glove', style: 'crimson', sub: rfGName, fontSize: 10, subSize: 8.5, radius: 8 }, hitZones, pressedId, function () { actions.reforgeGear('glove'); });

    for (var ai = 0; ai < Cfg.GUARDS.length; ai++) {
      var gd = Cfg.GUARDS[ai];
      var aOwn = state.ownedGuards.indexOf(gd.id) >= 0;
      var aEq = state.equippedGuard === gd.id;
      UI.drawButton(ctx, { x: x + 8 + ai * (gw + 4), y: y + 73, w: gw, h: 38 }, gd.name.slice(0, 4), {
        id: 'gd_' + gd.id, style: aEq ? 'gold' : (aOwn ? 'dark' : 'muted'), sub: aEq ? '已装' : (aOwn ? '穿戴' : (gd.cost + '金')), fontSize: 10.5, subSize: 9, radius: 8
      }, hitZones, pressedId, (function (id) { return function () { actions.buyGear('guard', id); }; })(gd.id));
    }
    UI.drawButton(ctx, { x: x + w - 82, y: y + 73, w: 74, h: 38 }, '重铸护具', { id: 'rf_guard', style: 'cyan', sub: rfAName, fontSize: 10, subSize: 8.5, radius: 8 }, hitZones, pressedId, function () { actions.reforgeGear('guard'); });

    var mTop = y + gearH + 8;
    var mH = Math.max(180, h - gearH - 8);
    UI.fillRoundRect(ctx, x, mTop, w, mH, 14, PAL.panel, PAL.border, 1.2);
    UI.drawText(ctx, '拳魂秘籍（已装 ' + state.equippedManuals.length + '/4' + (state.inheritedManual ? ' + 绝学1' : '') + ' · 同系2/4本触发流派）', x + 12, mTop + 16, w - 24, 11, PAL.gold, 'left', '900');

    var cols = 2, rows = 6;
    var cellW = Math.floor((w - 28) / cols);
    var cellH = Math.max(30, Math.floor((mH - 36) / rows) - 4);
    var tagNames = { heavy: '重炮', agile: '点刺', counter: '反击', tough: '铁下巴' };

    for (var mi = 0; mi < Cfg.MANUALS.length; mi++) {
      var md = Cfg.MANUALS[mi];
      var mx = x + 10 + (mi % cols) * (cellW + 8);
      var my = mTop + 29 + Math.floor(mi / cols) * (cellH + 4);
      var lv = state.manualLevels[md.id] || 0;
      var isEq = state.equippedManuals.indexOf(md.id) >= 0 || state.inheritedManual === md.id;
      var upCost = Math.round(md.cost * (1 + lv * 0.75));
      var mainW = cellW - 44;

      UI.drawButton(ctx, { x: mx, y: my, w: mainW, h: cellH }, '[' + tagNames[md.tag] + ']' + md.name + (lv > 0 ? (' L' + lv) : ''), {
        id: 'man_tg_' + md.id, style: isEq ? 'gold' : (lv > 0 ? 'dark' : 'muted'), fontSize: 10, radius: 8
      }, hitZones, pressedId, (function (id) { return function () { actions.manualToggle(id); }; })(md.id));

      UI.drawButton(ctx, { x: mx + mainW + 4, y: my, w: 40, h: cellH }, lv >= md.maxLv ? '满' : (upCost + '魂'), {
        id: 'man_up_' + md.id, style: lv >= md.maxLv ? 'muted' : (state.soul >= upCost ? 'sage' : 'muted'), fontSize: 9.5, radius: 8
      }, hitZones, pressedId, (function (id) { return function () { actions.manualUpgrade(id); }; })(md.id));
    }
  }

  /* Tab 4: Phase 3 跨量级大满贯 + 6 大商圈踢馆争霸 */
  function renderConquerTab(ctx, state, build, x, y, w, h, hitZones, pressedId, actions) {
    var PAL = Cfg.PAL;

    /* 4 大量级金腰带升重区 */
    var wcH = 114;
    UI.fillRoundRect(ctx, x, y, w, wcH, 14, PAL.panel, PAL.gold, 1.5);
    UI.drawText(ctx, '★ 跨量级升重金腰带（' + state.belts.length + '/4 · 每条全伤+4% 血+2%）', x + 12, y + 17, w - 24, 11.5, PAL.goldBright, 'left', '900');
    UI.drawText(ctx, state.hallUnlocked ? '越重对手拳越沉、前摇略长，考验摇闪迎击与破架！' : '通关 18 人进入名人堂后解锁升重冠军战（可用测试捷径体验）', x + 12, y + 37, w - 24, 10.5, PAL.muted, 'left', '700');

    var bw4 = Math.floor((w - 24 - 18) / 4);
    for (var wi = 0; wi < Cfg.WEIGHT_CLASSES.length; wi++) {
      var wc = Cfg.WEIGHT_CLASSES[wi];
      var won = state.belts.indexOf(wc.id) >= 0;
      var unlocked = state.hallUnlocked && (wi === 0 || state.belts.indexOf(Cfg.WEIGHT_CLASSES[wi - 1].id) >= 0);
      UI.drawButton(ctx, { x: x + 12 + wi * (bw4 + 6), y: y + 52, w: bw4, h: 52 }, wc.name.slice(0, 3), {
        id: 'wc_' + wc.id,
        style: won ? 'sage' : (unlocked ? 'gold' : 'muted'),
        sub: won ? '已夺冠' : (unlocked ? '挑战' : '待解锁'),
        fontSize: 11.5, subSize: 9.5, radius: 9
      }, hitZones, pressedId, unlocked ? (function (wcObj) { return function () { actions.openMatchExtra('weight', wcObj); }; })(wc) : null);
    }

    /* 6 大主题商圈踢馆争霸 */
    var dTop = y + wcH + 8;
    var dH = Math.max(200, h - wcH - 8);
    UI.fillRoundRect(ctx, x, dTop, w, dH, 14, PAL.panel, PAL.border, 1.2);
    UI.drawText(ctx, '全城 6 大商圈踢馆争霸（已制霸 ' + state.conqueredDistricts.length + '/6 · 永久增商业创收）', x + 12, dTop + 17, w - 24, 11.5, PAL.cyan, 'left', '900');

    var rowH = Math.max(36, Math.floor((dH - 36) / 6) - 4);
    for (var di = 0; di < Cfg.DISTRICTS.length; di++) {
      var dist = Cfg.DISTRICTS[di];
      var isConq = state.conqueredDistricts.indexOf(dist.id) >= 0;
      var dy = dTop + 31 + di * (rowH + 4);
      UI.fillRoundRect(ctx, x + 10, dy, w - 20, rowH, 9, PAL.panelDeep, isConq ? PAL.sage : PAL.border, 1);
      UI.drawText(ctx, dist.name + ' · ' + dist.boss, x + 18, dy + rowH * 0.36, w - 110, 11.5, isConq ? PAL.sage : PAL.cream, 'left', '900');
      UI.drawText(ctx, dist.desc + ' · 战力 ' + dist.power.toFixed(1), x + 18, dy + rowH * 0.72, w - 110, 9.5, PAL.muted, 'left', '600');
      UI.drawButton(ctx, { x: x + w - 82, y: dy + 4, w: 66, h: rowH - 8 }, isConq ? '已制霸' : '踢馆', {
        id: 'dist_' + dist.id, style: isConq ? 'sage' : 'crimson', fontSize: 11, radius: 8
      }, hitZones, pressedId, (function (dObj) { return function () { actions.openMatchExtra('district', dObj); }; })(dist));
    }
  }

  function renderHallTab(ctx, state, build, x, y, w, h, hitZones, pressedId, actions) {
    var PAL = Cfg.PAL;
    var monH = 102;
    UI.fillRoundRect(ctx, x, y, w, monH, 14, PAL.panel, PAL.gold, 1.6);
    UI.drawText(ctx, '★ 名人堂传承碑（立碑 ' + state.monuments.length + '/6 · 总光环 +' + Math.round(build.aura * 100) + '%/上限25%）', x + 12, y + 17, w - 24, 11, PAL.goldBright, 'left', '900');
    var monDesc = state.monuments.length
      ? ('最新传奇：' + state.monuments[state.monuments.length - 1].name + '（' + state.monuments[state.monuments.length - 1].styleName + '）')
      : '通关 18 人或满 30 岁可退役立碑，永久传承 1 本绝学 + 属性光环';
    UI.drawText(ctx, monDesc, x + 12, y + 38, w - 24, 10.5, PAL.cream, 'left', '700');

    var canRetire = (state.hallUnlocked || state.fighter.age >= 30) && state.disciples.length > 0;
    UI.drawButton(ctx, { x: x + 12, y: y + 54, w: w - 24, h: 38 }, canRetire ? '★ 光荣退役立碑并提拔接班弟子（第 ' + (state.generation + 1) + ' 代）' : '退役立碑（需入名人堂 + 签约1名弟子）', {
      id: 'open_retire', style: canRetire ? 'gold' : 'muted', fontSize: 12, radius: 10
    }, hitZones, pressedId, canRetire ? actions.openRetire : null);

    var dTop = y + monH + 8, dH = 112;
    UI.fillRoundRect(ctx, x, dTop, w, dH, 14, PAL.panel, PAL.border, 1.2);
    UI.drawText(ctx, '黑金梯队弟子（' + state.disciples.length + '/3 · 自动打垫场创收）', x + 12, dTop + 17, w - 118, 11.5, PAL.cyan, 'left', '900');
    UI.drawButton(ctx, { x: x + w - 110, y: dTop + 6, w: 100, h: 24 }, '派梯队打垫场', { id: 'dispatch_disc', style: state.disciples.length ? 'sage' : 'muted', fontSize: 10.5, radius: 8 }, hitZones, pressedId, actions.dispatchDisciples);

    for (var di = 0; di < 3; di++) {
      var d = state.disciples[di];
      var dy = dTop + 36 + di * 23;
      if (d) UI.drawText(ctx, '• [' + d.grade + '] ' + d.name + '  力' + d.str + '/耐' + d.sta + '/速' + d.spd + '/技' + d.tec + '/商' + d.iq, x + 12, dy + 8, w - 24, 10.5, PAL.cream, 'left', '700');
      else UI.drawText(ctx, '• （空梯队席位，下方试训招募）', x + 12, dy + 8, w - 24, 10.5, '#665C50', 'left', '600');
    }

    var rTop = dTop + dH + 8, rH = Math.max(120, h - (rTop - y));
    UI.fillRoundRect(ctx, x, rTop, w, rH, 14, PAL.panel, PAL.border, 1.2);
    UI.drawText(ctx, '拳手试训招募（影响力越高越易出 S 级）', x + 12, rTop + 17, w - 110, 11.5, PAL.gold, 'left', '900');
    UI.drawButton(ctx, { x: x + w - 102, y: rTop + 6, w: 92, h: 24 }, '刷新 260金', { id: 'refresh_rec', style: 'cyan', fontSize: 10.5, radius: 8 }, hitZones, pressedId, actions.refreshRecruit);

    var itemH = Math.min(44, Math.floor((rH - 40) / 3));
    for (var ri = 0; ri < state.recruitPool.length && ri < 3; ri++) {
      var c = state.recruitPool[ri];
      var ry = rTop + 35 + ri * (itemH + 5);
      UI.fillRoundRect(ctx, x + 10, ry, w - 20, itemH, 9, PAL.panelDeep, c.grade === 'S' ? PAL.gold : PAL.border, 1.1);
      UI.drawText(ctx, '[' + c.grade + '] ' + c.name + ' · 力' + c.str + '速' + c.spd + '技' + c.tec, x + 18, ry + itemH * 0.5, w - 112, 10.5, c.grade === 'S' ? PAL.goldBright : PAL.cream, 'left', '800');
      UI.drawButton(ctx, { x: x + w - 84, y: ry + 5, w: 66, h: itemH - 10 }, c.cost + '金签', {
        id: 'sign_' + ri, style: state.gold >= c.cost && state.disciples.length < 3 ? 'gold' : 'muted', fontSize: 10.5, radius: 8
      }, hitZones, pressedId, (function (idx) { return function () { actions.signDisciple(idx); }; })(ri));
    }
  }

  global.BGGymScene = { renderGym: renderGym };
})(typeof window !== 'undefined' ? window : globalThis);
