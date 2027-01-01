/**
 * 《超酷黑金杯》V4.1 全功能核心引擎
 * - 零循环内 splice/shift（统一 _dead + compactArray 回收）
 * - 完整实装：18主线 + 16词条无尽赛 + 宿敌反制 + 4量级升重金腰带 + 6商圈踢馆争霸 + 每周主题杯 + 疲劳与康复 + 8事件 + 8成就 + 退役立碑 + 离线暗号码双向约战
 */
(function (global) {
  'use strict';

  var Cfg = global.BGConfig;
  var Bal = global.BGBalance;
  var Plat = global.BGPlatform;

  var BASE36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  function compactArray(arr) {
    if (!arr || !arr.length) return;
    var w = 0;
    for (var i = 0; i < arr.length; i++) {
      var it = arr[i];
      if (it && !it._dead) arr[w++] = it;
    }
    arr.length = w;
  }

  function pushCapped(arr, item, maxLen) {
    if (arr.length < maxLen) { arr.push(item); return; }
    for (var i = 0; i < arr.length; i++) {
      if (!arr[i] || arr[i]._dead) { arr[i] = item; return; }
    }
  }

  function createDefaultState() {
    return {
      saveVersion: Cfg.SAVE_VERSION,
      generation: 1,
      week: 1,
      actionsToEvent: 2,
      gold: 520,
      soul: 40,
      influence: 22,
      wins: 0,
      losses: 0,
      koCount: 0,
      defenses: 0,
      mainlineIdx: 0,
      hallUnlocked: false,
      endlessRank: 1,
      bestEndless: 0,
      lastWinStyle: 'crusher',
      rivalReady: false,
      rivalModelIdx: 4,
      sponsorBetActive: false,

      /* Phase 3 & 4 新增持久化进度 */
      belts: [],
      conqueredDistricts: [],
      achievements: [],
      weeklyCupWins: 0,

      fighter: {
        name: '初代黑金·阿天',
        age: 20,
        fatigue: 0,
        traitId: 'tr_clutch',
        str: 14,
        sta: 14,
        spd: 14,
        tec: 14,
        iq: 14
      },

      equippedGlove: 'g_basic',
      equippedGuard: 'a_basic',
      ownedGloves: ['g_basic'],
      ownedGuards: ['a_basic'],
      gloveReforge: '',
      guardReforge: '',

      manualLevels: { m_hook: 1, m_jab: 1 },
      equippedManuals: ['m_hook', 'm_jab'],
      inheritedManual: '',

      facilities: { ring: 1, rehab: 1, camp: 1, biz: 1 },
      monuments: [],
      disciples: [
        { id: 'd_init1', name: '小虎·青年梯队', grade: 'B', traitId: 'tr_star', age: 18, str: 12, sta: 12, spd: 13, tec: 11, iq: 11 }
      ],
      recruitPool: [],

      /* 运行期 UI 状态 */
      tab: 'arena',         /* arena | gym | gear | conquer | hall */
      modal: null,
      cipherInput: ['0', '0', '0', '0', '0', '0'],
      toastText: '',
      toastColor: '#E8C166',
      toastT: 0,
      fight: null
    };
  }

  function migrateSave(raw) {
    var st = createDefaultState();
    if (!raw || typeof raw !== 'object') {
      refreshRecruitPool(st, true);
      syncCipherInputToOwn(st);
      return st;
    }
    st.generation = Math.max(1, Number(raw.generation) || 1);
    st.week = Math.max(1, Number(raw.week) || 1);
    st.gold = Math.max(0, Math.floor(Number(raw.gold) || 0));
    st.soul = Math.max(0, Math.floor(Number(raw.soul) || 0));
    st.influence = Math.max(0, Math.floor(Number(raw.influence) || 0));
    st.wins = Math.max(0, Math.floor(Number(raw.wins) || 0));
    st.losses = Math.max(0, Math.floor(Number(raw.losses) || 0));
    st.koCount = Math.max(0, Math.floor(Number(raw.koCount) || 0));
    st.defenses = Math.max(0, Math.floor(Number(raw.defenses) || 0));
    st.mainlineIdx = Bal.clamp(Math.floor(Number(raw.mainlineIdx) || 0), 0, Cfg.OPPONENTS_18.length);
    st.hallUnlocked = !!raw.hallUnlocked || st.mainlineIdx >= Cfg.OPPONENTS_18.length;
    st.endlessRank = Math.max(1, Math.floor(Number(raw.endlessRank) || 1));
    st.bestEndless = Math.max(0, Math.floor(Number(raw.bestEndless) || 0));
    if (typeof raw.lastWinStyle === 'string') st.lastWinStyle = raw.lastWinStyle;
    st.rivalReady = !!raw.rivalReady;
    if (Array.isArray(raw.belts)) st.belts = raw.belts.slice();
    if (st.hallUnlocked && st.belts.indexOf('wc_light') < 0) st.belts.push('wc_light');
    if (Array.isArray(raw.conqueredDistricts)) st.conqueredDistricts = raw.conqueredDistricts.slice();
    if (Array.isArray(raw.achievements)) st.achievements = raw.achievements.slice();
    st.weeklyCupWins = Math.max(0, Math.floor(Number(raw.weeklyCupWins) || 0));

    if (raw.fighter && typeof raw.fighter === 'object') {
      st.fighter.name = String(raw.fighter.name || st.fighter.name);
      st.fighter.age = Bal.clamp(Number(raw.fighter.age) || 20, 18, 38);
      st.fighter.fatigue = Bal.clamp(Number(raw.fighter.fatigue) || 0, 0, 100);
      st.fighter.traitId = raw.fighter.traitId || 'tr_clutch';
      st.fighter.str = Math.max(8, Number(raw.fighter.str) || 14);
      st.fighter.sta = Math.max(8, Number(raw.fighter.sta) || 14);
      st.fighter.spd = Math.max(8, Number(raw.fighter.spd) || 14);
      st.fighter.tec = Math.max(8, Number(raw.fighter.tec) || 14);
      st.fighter.iq = Math.max(8, Number(raw.fighter.iq) || 14);
    }
    if (typeof raw.equippedGlove === 'string') st.equippedGlove = raw.equippedGlove;
    if (typeof raw.equippedGuard === 'string') st.equippedGuard = raw.equippedGuard;
    if (Array.isArray(raw.ownedGloves) && raw.ownedGloves.length) st.ownedGloves = raw.ownedGloves.slice();
    if (Array.isArray(raw.ownedGuards) && raw.ownedGuards.length) st.ownedGuards = raw.ownedGuards.slice();
    if (typeof raw.gloveReforge === 'string') st.gloveReforge = raw.gloveReforge;
    if (typeof raw.guardReforge === 'string') st.guardReforge = raw.guardReforge;
    if (raw.manualLevels && typeof raw.manualLevels === 'object') st.manualLevels = raw.manualLevels;
    if (Array.isArray(raw.equippedManuals)) st.equippedManuals = raw.equippedManuals.slice(0, 4);
    if (typeof raw.inheritedManual === 'string') st.inheritedManual = raw.inheritedManual;
    if (raw.facilities && typeof raw.facilities === 'object') {
      st.facilities.ring = Bal.clamp(Number(raw.facilities.ring) || 1, 1, 10);
      st.facilities.rehab = Bal.clamp(Number(raw.facilities.rehab) || 1, 1, 10);
      st.facilities.camp = Bal.clamp(Number(raw.facilities.camp) || 1, 1, 10);
      st.facilities.biz = Bal.clamp(Number(raw.facilities.biz) || 1, 1, 10);
    }
    if (Array.isArray(raw.monuments)) st.monuments = raw.monuments.slice(0, 6);
    if (Array.isArray(raw.disciples)) st.disciples = raw.disciples.slice(0, 3);
    refreshRecruitPool(st, true);
    syncCipherInputToOwn(st);
    return st;
  }

  function syncCipherInputToOwn(state) {
    var code = Bal.encodeCipher(state).replace(/^BG4-/, '').replace(/-/g, '');
    state.cipherInput = code.slice(0, 6).split('');
  }

  function stepCipherChar(state, slotIdx, delta) {
    if (!state.cipherInput || state.cipherInput.length < 6) syncCipherInputToOwn(state);
    var cur = state.cipherInput[slotIdx] || '0';
    var pos = BASE36.indexOf(cur);
    if (pos < 0) pos = 0;
    var nxt = (pos + delta + 36) % 36;
    state.cipherInput[slotIdx] = BASE36[nxt];
  }

  function fightByCipherInput(state) {
    var raw = 'BG4-' + state.cipherInput.slice(0, 3).join('') + '-' + state.cipherInput.slice(3, 6).join('');
    var decoded = Bal.decodeCipher(raw);
    if (!decoded) {
      showToast(state, '暗号码校验未通过，请检查 6 位字符是否正确', Cfg.PAL.crimson);
      return;
    }
    openMatchPreview(state, 'cipher', decoded);
  }

  function persist(state) {
    var payload = {
      saveVersion: Cfg.SAVE_VERSION,
      generation: state.generation,
      week: state.week,
      gold: state.gold,
      soul: state.soul,
      influence: state.influence,
      wins: state.wins,
      losses: state.losses,
      koCount: state.koCount,
      defenses: state.defenses,
      mainlineIdx: state.mainlineIdx,
      hallUnlocked: state.hallUnlocked,
      endlessRank: state.endlessRank,
      bestEndless: state.bestEndless,
      lastWinStyle: state.lastWinStyle,
      rivalReady: state.rivalReady,
      belts: state.belts,
      conqueredDistricts: state.conqueredDistricts,
      achievements: state.achievements,
      weeklyCupWins: state.weeklyCupWins,
      fighter: state.fighter,
      equippedGlove: state.equippedGlove,
      equippedGuard: state.equippedGuard,
      ownedGloves: state.ownedGloves,
      ownedGuards: state.ownedGuards,
      gloveReforge: state.gloveReforge,
      guardReforge: state.guardReforge,
      manualLevels: state.manualLevels,
      equippedManuals: state.equippedManuals,
      inheritedManual: state.inheritedManual,
      facilities: state.facilities,
      monuments: state.monuments,
      disciples: state.disciples
    };
    Plat.writeSave(payload);
  }

  function showToast(state, txt, color) {
    state.toastText = txt;
    state.toastColor = color || Cfg.PAL.gold;
    state.toastT = 2.6;
  }

  function unlockAchievement(state, achId) {
    if (state.achievements.indexOf(achId) >= 0) return;
    var def = null;
    for (var i = 0; i < Cfg.ACHIEVEMENTS.length; i++) if (Cfg.ACHIEVEMENTS[i].id === achId) { def = Cfg.ACHIEVEMENTS[i]; break; }
    if (!def) return;
    state.achievements.push(achId);
    state.soul += def.soul;
    showToast(state, '🏆 成就解锁【' + def.name + '】+' + def.soul + ' 拳魂！', Cfg.PAL.goldBright);
  }

  function checkAchievements(state, ctxInfo) {
    if (ctxInfo && ctxInfo.isWin && ctxInfo.isKO && ctxInfo.round === 1) unlockAchievement(state, 'ach_r1ko');
    if (ctxInfo && ctxInfo.isWin && ctxInfo.hpRatio <= 0.20) unlockAchievement(state, 'ach_comeback');
    if (state.hallUnlocked) unlockAchievement(state, 'ach_hall');
    if ((state.bestEndless || 0) >= 5) unlockAchievement(state, 'ach_endless5');
    if ((state.belts || []).length >= 4) unlockAchievement(state, 'ach_grand');
    if ((state.conqueredDistricts || []).length >= 6) unlockAchievement(state, 'ach_city');
    if ((state.monuments || []).length >= 1) unlockAchievement(state, 'ach_gen2');
    if ((state.weeklyCupWins || 0) >= 1) unlockAchievement(state, 'ach_cup');
  }

  /* ---------- 经营动作 ---------- */

  function advanceWeek(state, allowEvent) {
    state.week += 1;
    var rehabLv = (state.facilities && state.facilities.rehab) || 1;
    if (state.fighter.fatigue > 0) {
      state.fighter.fatigue = Math.max(0, state.fighter.fatigue - (6 + rehabLv * 2));
    }
    if (state.week % 12 === 0 && state.fighter.age < 36) {
      state.fighter.age += 1;
      showToast(state, '拳手进入 ' + state.fighter.age + ' 岁（黄金生涯推进）', Cfg.PAL.cyan);
    }
    if (allowEvent) {
      state.actionsToEvent -= 1;
      if (state.actionsToEvent <= 0 && !state.modal) {
        state.actionsToEvent = 2;
        triggerWeeklyEvent(state);
      }
    }
    persist(state);
  }

  function trainStat(state, statKey) {
    var campLv = state.facilities.camp || 1;
    var rehabLv = state.facilities.rehab || 1;
    var cost = Math.round(90 + (state.fighter[statKey] || 14) * 9);
    if (state.gold < cost) {
      showToast(state, '金币不足（需要 ' + cost + ' 金币）', Cfg.PAL.crimson);
      return;
    }
    state.gold -= cost;
    var gain = Math.max(1, Math.round(2 + (campLv - 1) * 0.38));
    if (state.fighter.traitId === 'tr_power' && statKey === 'str') gain += 1;
    if (state.fighter.traitId === 'tr_flash' && statKey === 'spd') gain += 1;
    if (state.fighter.traitId === 'tr_brain' && (statKey === 'iq' || statKey === 'tec')) gain += 1;
    state.fighter[statKey] = Math.min(220, (state.fighter[statKey] || 14) + gain);
    var fatAdd = Math.max(3, 12 - rehabLv);
    state.fighter.fatigue = Math.min(100, (state.fighter.fatigue || 0) + fatAdd);
    var labels = { str: '力量', sta: '耐力', spd: '速度', tec: '技巧', iq: '拳商' };
    showToast(state, '特训：' + (labels[statKey] || statKey) + ' +' + gain + '（疲劳 ' + state.fighter.fatigue + '）', Cfg.PAL.sage);
    advanceWeek(state, true);
  }

  function restRehab(state) {
    var rehabLv = state.facilities.rehab || 1;
    var rec = 30 + rehabLv * 6;
    state.fighter.fatigue = Math.max(0, (state.fighter.fatigue || 0) - rec);
    showToast(state, '理疗康复完成：疲劳度降至 ' + state.fighter.fatigue, Cfg.PAL.sage);
    advanceWeek(state, false);
  }

  function runCommercialCourse(state) {
    var inc = Bal.computeCourseIncome(state);
    state.gold += inc.gold;
    state.influence += inc.inf;
    state.fighter.fatigue = Math.max(0, (state.fighter.fatigue || 0) - 10);
    showToast(state, '商业团课：+' + inc.gold + ' 金币 · 影响力 +' + inc.inf, Cfg.PAL.gold);
    advanceWeek(state, true);
  }

  function upgradeFacility(state, facId) {
    var def = Cfg.getFacilityDef(facId);
    if (!def) return;
    var cur = state.facilities[facId] || 1;
    if (cur >= def.maxLv) { showToast(state, def.name + ' 已满级', Cfg.PAL.gold); return; }
    var cost = Bal.getFacilityCost(def, cur);
    if (state.gold < cost) { showToast(state, '金币不足（需要 ' + cost + '）', Cfg.PAL.crimson); return; }
    state.gold -= cost;
    state.facilities[facId] = cur + 1;
    showToast(state, def.name + ' 升至 Lv.' + (cur + 1) + '！', Cfg.PAL.goldBright);
    persist(state);
  }

  function buyOrEquipGear(state, kind, itemId) {
    var list = kind === 'glove' ? Cfg.GLOVES : Cfg.GUARDS;
    var owned = kind === 'glove' ? state.ownedGloves : state.ownedGuards;
    var item = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === itemId) { item = list[i]; break; }
    if (!item) return;
    if (owned.indexOf(itemId) < 0) {
      if (state.gold < item.cost) { showToast(state, '金币不足（需要 ' + item.cost + '）', Cfg.PAL.crimson); return; }
      state.gold -= item.cost;
      owned.push(itemId);
      showToast(state, '购入并装备【' + item.name + '】！', Cfg.PAL.goldBright);
    } else {
      showToast(state, '已切换装备【' + item.name + '】', Cfg.PAL.cyan);
    }
    if (kind === 'glove') state.equippedGlove = itemId;
    else state.equippedGuard = itemId;
    persist(state);
  }

  function reforgeGear(state, kind) {
    if (state.gold < 350 || state.soul < 18) {
      showToast(state, '重铸需 350 金币 + 18 拳魂', Cfg.PAL.crimson);
      return;
    }
    state.gold -= 350;
    state.soul -= 18;
    var pool = Cfg.REFORGE_AFFIXES;
    var cur = kind === 'glove' ? state.gloveReforge : state.guardReforge;
    var pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick.id === cur) pick = pool[(pool.indexOf(pick) + 1) % pool.length];
    if (kind === 'glove') state.gloveReforge = pick.id;
    else state.guardReforge = pick.id;
    showToast(state, '重铸成功：洗出词条【' + pick.name + '】！', Cfg.PAL.goldBright);
    persist(state);
  }

  function upgradeOrToggleManual(state, manualId, isUpgrade) {
    var md = Cfg.getManualDef(manualId);
    if (!md) return;
    var lv = state.manualLevels[manualId] || 0;
    if (isUpgrade || lv === 0) {
      if (lv >= md.maxLv) { showToast(state, md.name + ' 已满级 Lv.5', Cfg.PAL.gold); return; }
      var cost = Math.round(md.cost * (1 + lv * 0.75));
      if (state.soul < cost) { showToast(state, '拳魂不足（需 ' + cost + '）', Cfg.PAL.crimson); return; }
      state.soul -= cost;
      state.manualLevels[manualId] = lv + 1;
      if (lv === 0 && state.equippedManuals.length < 4 && state.equippedManuals.indexOf(manualId) < 0) {
        state.equippedManuals.push(manualId);
      }
      showToast(state, md.name + ' 突破至 Lv.' + (lv + 1) + '！', Cfg.PAL.goldBright);
      persist(state);
      return;
    }
    var idx = state.equippedManuals.indexOf(manualId);
    if (idx >= 0) {
      var nextEq = [];
      for (var i = 0; i < state.equippedManuals.length; i++) if (i !== idx) nextEq.push(state.equippedManuals[i]);
      state.equippedManuals = nextEq;
      showToast(state, '已卸下【' + md.name + '】', Cfg.PAL.muted);
    } else {
      if (state.equippedManuals.length >= 4) { showToast(state, '最多装 4 本秘籍（点已装秘籍可卸下）', Cfg.PAL.crimson); return; }
      state.equippedManuals.push(manualId);
      showToast(state, '已装配【' + md.name + '】', Cfg.PAL.sage);
    }
    persist(state);
  }

  function triggerWeeklyEvent(state) {
    var ev = Cfg.WEEKLY_EVENTS[Math.floor(Math.random() * Cfg.WEEKLY_EVENTS.length)];
    state.modal = { type: 'event', ev: ev };
  }

  function resolveWeeklyEvent(state, choiceIdx) {
    if (!state.modal || state.modal.type !== 'event') return;
    var ch = state.modal.ev.choices[choiceIdx];
    state.modal = null;
    if (!ch) return;

    if (ch.kind === 'fight_invader') {
      openMatchPreview(state, 'invader', null);
      return;
    }
    if (ch.kind === 'host_gala') {
      if (state.gold < 500) {
        showToast(state, '资金不足 500，改为常规推广：影响力 +12', Cfg.PAL.muted);
        state.influence += 12;
      } else {
        state.gold -= 500;
        var ticketRev = Math.round(750 + (state.influence || 20) * 6.5);
        var infWin = 22 + Math.floor((state.influence || 20) * 0.08);
        state.gold += ticketRev;
        state.influence += infWin;
        showToast(state, '黑金商业赛圆满落幕！净赚 +' + (ticketRev - 500) + '金 · 影响力+' + infWin, Cfg.PAL.goldBright);
      }
    } else if (ch.kind === 'biz_deal') {
      state.gold += ch.gold || 0;
      state.influence += ch.inf || 0;
      showToast(state, '事件完成：+' + (ch.gold || 0) + '金 · 影响力+' + (ch.inf || 0), Cfg.PAL.gold);
    } else if (ch.kind === 'train_boost') {
      state.fighter[ch.stat] = Math.min(220, (state.fighter[ch.stat] || 14) + (ch.val || 2));
      showToast(state, '事件收获：属性 +' + (ch.val || 2), Cfg.PAL.sage);
    } else if (ch.kind === 'risk_train') {
      state.fighter[ch.stat] = Math.min(220, (state.fighter[ch.stat] || 14) + (ch.val || 4));
      state.fighter.fatigue = Math.min(100, (state.fighter.fatigue || 0) + (ch.fatigue || 20));
      showToast(state, '硬练收获 +' + (ch.val || 4) + '（疲劳升至 ' + state.fighter.fatigue + '）', Cfg.PAL.gold);
    } else if (ch.kind === 'heal_safe' || ch.kind === 'paid_train') {
      var needG = Math.abs(ch.gold || 0);
      if (state.gold < needG) {
        showToast(state, '金币不足，转为免费调整拳商 +1', Cfg.PAL.muted);
        state.fighter.iq += 1;
      } else {
        state.gold -= needG;
        if (ch.kind === 'heal_safe') state.fighter.fatigue = 0;
        if (ch.stat) state.fighter[ch.stat] += (ch.val || 2);
        showToast(state, '理疗/特训圆满完成！', Cfg.PAL.sage);
      }
    } else if (ch.kind === 'sponsor_bet') {
      state.gold += ch.gold || 0;
      state.soul += ch.soul || 0;
      state.sponsorBetActive = true;
      showToast(state, '签下对赌赞助！下场比赛务必拿下！', Cfg.PAL.goldBright);
    } else if (ch.kind === 'soul_gain') {
      state.soul += ch.soul || 0;
      showToast(state, '获得 +' + (ch.soul || 0) + ' 拳魂！', Cfg.PAL.cyan);
    } else if (ch.kind === 'disciple_xp') {
      state.gold += ch.gold || 0;
      state.soul += ch.soul || 0;
      for (var i = 0; i < state.disciples.length; i++) {
        var d = state.disciples[i];
        d.str += 2; d.sta += 2; d.spd += 2; d.tec += 2; d.iq += 2;
      }
      showToast(state, '梯队弟子实战成长！全属性 +2', Cfg.PAL.sage);
    }
    persist(state);
  }

  /* ---------- 传承碑 & 弟子招募 ---------- */

  function refreshRecruitPool(state, isFree) {
    if (!isFree) {
      if (state.gold < 260) { showToast(state, '刷新试训需 260 金币', Cfg.PAL.crimson); return; }
      state.gold -= 260;
    }
    var names = ['阿烈', '林风', '铁锤', '子墨', '阿凯', '黑鹰', '大壮', '小川', '雷鸣'];
    var inf = state.influence || 20;
    var sChance = Math.min(0.45, 0.08 + inf * 0.0012);
    var pool = [];
    for (var i = 0; i < 3; i++) {
      var r = Math.random();
      var grade = r < sChance ? 'S' : (r < sChance + 0.30 ? 'A' : (r < 0.80 ? 'B' : 'C'));
      var base = grade === 'S' ? 22 : (grade === 'A' ? 18 : (grade === 'B' ? 14 : 11));
      var trait = Cfg.DISCIPLE_TRAITS[Math.floor(Math.random() * Cfg.DISCIPLE_TRAITS.length)];
      pool.push({
        id: 'd_' + Date.now() + '_' + i,
        name: names[Math.floor(Math.random() * names.length)] + '·' + grade + '级新星',
        grade: grade,
        traitId: trait.id,
        age: 18 + Math.floor(Math.random() * 3),
        cost: grade === 'S' ? 1200 : (grade === 'A' ? 700 : (grade === 'B' ? 380 : 180)),
        str: base + Math.floor(Math.random() * 5),
        sta: base + Math.floor(Math.random() * 5),
        spd: base + Math.floor(Math.random() * 5),
        tec: base + Math.floor(Math.random() * 5),
        iq:  base + Math.floor(Math.random() * 5)
      });
    }
    state.recruitPool = pool;
    if (!isFree) { showToast(state, '已刷新试训学员名单', Cfg.PAL.cyan); persist(state); }
  }

  function signDisciple(state, idx) {
    var cand = state.recruitPool[idx];
    if (!cand) return;
    if (state.disciples.length >= 3) { showToast(state, '梯队已满（最多 3 名弟子）', Cfg.PAL.crimson); return; }
    if (state.gold < cand.cost) { showToast(state, '签约费不足（需 ' + cand.cost + ' 金币）', Cfg.PAL.crimson); return; }
    state.gold -= cand.cost;
    state.disciples.push(cand);
    var nextPool = [];
    for (var i = 0; i < state.recruitPool.length; i++) if (i !== idx) nextPool.push(state.recruitPool[i]);
    state.recruitPool = nextPool;
    showToast(state, '签约【' + cand.name + '】加入黑金梯队！', Cfg.PAL.goldBright);
    persist(state);
  }

  function dispatchDisciples(state) {
    if (!state.disciples.length) { showToast(state, '请先签约至少 1 名梯队弟子', Cfg.PAL.crimson); return; }
    var totG = 0, totS = 0, totI = 0;
    for (var i = 0; i < state.disciples.length; i++) {
      var d = state.disciples[i];
      var mult = d.grade === 'S' ? 1.8 : (d.grade === 'A' ? 1.4 : (d.grade === 'B' ? 1.1 : 0.85));
      var starM = d.traitId === 'tr_star' ? 1.35 : 1.0;
      totG += Math.round(180 * mult * starM);
      totS += Math.round(6 * mult);
      totI += Math.round(7 * mult * starM);
      d.str += 1; d.sta += 1; d.spd += 1; d.tec += 1; d.iq += 1;
    }
    state.gold += totG;
    state.soul += totS;
    state.influence += totI;
    showToast(state, '梯队打垫场：+' + totG + '金 · +' + totS + '魂 · 全弟子成长', Cfg.PAL.sage);
    advanceWeek(state, true);
  }

  function retireAndPromote(state, discipleIdx, inheritManualId) {
    if (!state.hallUnlocked && state.fighter.age < 30) {
      showToast(state, '需通关 18 人入名人堂（或满 30 岁）方可退役立碑', Cfg.PAL.crimson);
      return;
    }
    if (!state.disciples.length) { showToast(state, '请先签约 1 名接班弟子', Cfg.PAL.crimson); return; }
    var successor = state.disciples[discipleIdx] || state.disciples[0];
    var b = Bal.computePlayerBuild(state);
    state.monuments.push({
      gen: state.generation,
      name: state.fighter.name,
      styleName: b.style.name,
      wins: state.wins,
      bestEndless: state.bestEndless,
      aura: 0.05
    });
    if (state.monuments.length > 6) state.monuments = state.monuments.slice(state.monuments.length - 6);

    if (inheritManualId && Cfg.getManualDef(inheritManualId)) {
      state.inheritedManual = inheritManualId;
      if (!state.manualLevels[inheritManualId]) state.manualLevels[inheritManualId] = 1;
    }

    state.generation += 1;
    state.fighter = {
      name: '第' + state.generation + '代·' + successor.name.split('·')[0],
      age: successor.age || 18,
      fatigue: 0,
      traitId: successor.traitId || 'tr_clutch',
      str: Math.max(14, successor.str),
      sta: Math.max(14, successor.sta),
      spd: Math.max(14, successor.spd),
      tec: Math.max(14, successor.tec),
      iq:  Math.max(14, successor.iq)
    };
    var nextDisc = [];
    for (var i = 0; i < state.disciples.length; i++) if (state.disciples[i] !== successor) nextDisc.push(state.disciples[i]);
    state.disciples = nextDisc;
    state.gold = Math.max(600, Math.round(state.gold * 0.50));
    state.modal = null;
    refreshRecruitPool(state, true);
    checkAchievements(state, null);
    showToast(state, '★ 光荣退役立碑！' + state.fighter.name + ' 接班出战 ★', Cfg.PAL.goldBright);
    persist(state);
  }

  function runTestShortcut(state, action) {
    if (action === 'unlock_endless') {
      state.mainlineIdx = Cfg.OPPONENTS_18.length;
      state.hallUnlocked = true;
      if (state.belts.indexOf('wc_light') < 0) state.belts.push('wc_light');
      state.wins = Math.max(state.wins, 18);
      state.fighter.str = Math.max(state.fighter.str, 54);
      state.fighter.sta = Math.max(state.fighter.sta, 52);
      state.fighter.spd = Math.max(state.fighter.spd, 50);
      state.fighter.tec = Math.max(state.fighter.tec, 52);
      state.fighter.iq = Math.max(state.fighter.iq, 50);
      state.fighter.fatigue = 0;
      state.gold = Math.max(state.gold, 5500);
      state.soul = Math.max(state.soul, 300);
      state.influence = Math.max(state.influence, 260);
      state.rivalReady = true;
      state.modal = null;
      checkAchievements(state, null);
      syncCipherInputToOwn(state);
      showToast(state, '测试捷径：已直通名人堂、解锁无尽赛 / 升重战 / 商圈争霸！', Cfg.PAL.goldBright);
      persist(state);
    } else if (action === 'add_funds') {
      state.gold += 3500;
      state.soul += 180;
      state.influence += 80;
      showToast(state, '测试补给：+3500 金 · +180 魂 · +80 影响力', Cfg.PAL.sage);
      persist(state);
    } else if (action === 'force_event') {
      state.modal = null;
      triggerWeeklyEvent(state);
    }
  }

  /* ---------- 1v1 实时擂台战斗 ---------- */

  function openMatchPreview(state, mode, extra) {
    var opp = Bal.generateOpponent(state, mode, extra);
    state.modal = { type: 'preview', opp: opp };
  }

  function startFight(state, opp) {
    var pb = Bal.computePlayerBuild(state);
    var aff = opp.affixes || [];
    var hasAf = function (id) { return aff.indexOf(id) >= 0; };
    var cup = opp.cupRule || null;
    var rSec = (cup && cup.roundSec) ? cup.roundSec : 45.0;

    state.modal = null;
    state.fight = {
      phase: 'fighting',
      round: 1,
      maxRounds: 3,
      roundSec: rSec,
      roundTime: rSec,
      roundElapsed: 0,
      bannerT: 1.6,
      bannerText: cup ? ('主题杯：' + cup.name + ' · 开战！') : '第 1 回合 · 开战！',
      bannerColor: cup ? Cfg.PAL.cyan : Cfg.PAL.gold,
      shakeT: 0,
      shakeAmp: 0,
      slowMoT: 0,
      activeTactic: null,
      tacticChoices: [],

      oppDef: opp,
      cupRule: cup,
      pBuild: pb,
      hasAf: hasAf,

      p: {
        hp: pb.maxHp, maxHp: pb.maxHp, stamina: 100, posture: 100,
        state: 'idle', stateT: 0, stateDur: 0.1, attackKind: '', hitApplied: false,
        guardHold: false, guardStartT: 0, counterWinT: 0,
        rhythmStacks: 0, rhythmT: 0, combo: 0, outOfCombatT: 0, flashT: 0, lunge: 0
      },
      e: {
        hp: opp.maxHp, maxHp: opp.maxHp, stamina: 100, posture: 100,
        state: 'idle', stateT: 0, stateDur: 0.1, attackKind: '', hitApplied: false,
        aiCd: hasAf('af_blitz') ? 0.55 : 1.05, combo: 0, outOfCombatT: 0, flashT: 0, lunge: 0
      },

      sparks: [],
      floats: [],
      stats: { dealt: 0, dodged: 0, parried: 0, breaks: 0, crits: 0 }
    };
  }

  function addFightFloat(f, side, text, color, size) {
    pushCapped(f.floats, {
      side: side, ox: (Math.random() - 0.5) * 44, oy: -30 - Math.random() * 18,
      vy: -46, text: text, color: color || Cfg.PAL.cream, size: size || 16, life: 0.85, maxLife: 0.85
    }, 18);
  }

  function addFightSparks(f, side, color, count) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 60 + Math.random() * 160;
      pushCapped(f.sparks, {
        side: side, ox: (Math.random() - 0.5) * 20, oy: (Math.random() - 0.5) * 24,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 2.5 + Math.random() * 3.5,
        color: color, life: 0.34, maxLife: 0.34
      }, 28);
    }
  }

  function triggerFightShake(f, amp, dur) {
    if (amp >= f.shakeAmp) { f.shakeAmp = amp; f.shakeT = Math.max(f.shakeT, dur); }
  }

  function playerAction(state, act) {
    var f = state.fight;
    if (!f || f.phase !== 'fighting') return;
    var p = f.p;
    var pb = f.pBuild;
    if (p.state === 'stun') return;

    if (act === 'guard_start') {
      if (f.cupRule && f.cupRule.noGuard) {
        addFightFloat(f, 'p', '无盾周禁格挡!', Cfg.PAL.crimson, 13);
        return;
      }
      p.guardHold = true;
      if (p.state === 'idle' || p.state === 'recover') {
        p.state = 'guard';
        p.stateT = 0.60;
        p.stateDur = 0.60;
        p.guardStartT = f.roundElapsed;
      }
      return;
    }
    if (act === 'guard_end') {
      p.guardHold = false;
      if (p.state === 'guard') {
        var heldDur = f.roundElapsed - p.guardStartT;
        if (heldDur >= 0.32) { p.state = 'idle'; p.stateT = 0; }
        else { p.stateT = Math.min(p.stateT, Math.max(0.05, 0.36 - heldDur)); }
      }
      return;
    }

    if (p.state !== 'idle' && p.state !== 'guard') return;
    var tired = p.stamina < 20;
    var tac = f.activeTactic;
    var rushStam = (tac === 't_rush' && f.roundElapsed < 12) ? 1.15 : 1.0;

    if (act === 'jab') {
      var jCost = pb.jabCost * rushStam;
      if (p.stamina < jCost && jCost > 0) { addFightFloat(f, 'p', '体能不足!', Cfg.PAL.cyan, 13); return; }
      p.stamina = Math.max(0, p.stamina - jCost);
      p.state = 'windup'; p.attackKind = 'jab';
      var spdM = pb.atkSpeed * (tac === 't_press' ? 1.18 : 1.0) * (pb.style.id === 'outboxer' && pb.styleTier >= 2 && p.rhythmStacks > 0 ? 1.12 : 1.0);
      p.stateDur = (tired ? 0.24 : 0.16) / spdM;
      p.stateT = p.stateDur; p.hitApplied = false; p.outOfCombatT = 0;
    } else if (act === 'heavy') {
      var hCost = pb.heavyCost * rushStam;
      if (p.stamina < hCost) { addFightFloat(f, 'p', '体能不足!', Cfg.PAL.cyan, 13); return; }
      p.stamina = Math.max(0, p.stamina - hCost);
      p.state = 'windup'; p.attackKind = 'heavy';
      var hSpd = pb.atkSpeed * (tac === 't_press' ? 1.15 : 1.0);
      p.stateDur = (tired ? 0.44 : 0.30) / hSpd;
      p.stateT = p.stateDur; p.hitApplied = false; p.outOfCombatT = 0;
    } else if (act === 'slip') {
      var sCost = pb.slipCost;
      if (p.stamina < sCost) { addFightFloat(f, 'p', '体能不足!', Cfg.PAL.cyan, 13); return; }
      p.stamina = Math.max(0, p.stamina - sCost);
      p.state = 'slip';
      p.stateDur = pb.slipWindow * (tac === 't_guard' ? 1.25 : 1.0);
      p.stateT = p.stateDur; p.outOfCombatT = 0;
    }
  }

  function resolvePlayerHit(state, f) {
    var p = f.p, e = f.e, pb = f.pBuild, opp = f.oppDef, tac = f.activeTactic, cup = f.cupRule;
    var isHeavy = p.attackKind === 'heavy';

    if (isHeavy && e.state !== 'stun' && f.hasAf('af_slip') && Math.random() < 0.18) {
      e.state = 'slip'; e.stateT = 0.28; e.stateDur = 0.28;
      addFightFloat(f, 'e', '滑步闪避!', Cfg.PAL.cyan, 15);
      return;
    }

    var dmg = isHeavy ? pb.heavyDmg : pb.jabDmg;
    var posDmg = (isHeavy ? pb.postureDmgBase * 1.45 : pb.postureDmgBase * 0.42) * pb.postureDmgMult * (cup ? cup.breakMult : 1.0);
    if (tac === 't_rush' && f.roundElapsed < 12) dmg *= 1.25;
    if (tac === 't_press') dmg *= 1.12;
    if (pb.flurryBonus > 0 && p.combo > 0) dmg *= (1 + Math.min(5, p.combo) * pb.flurryBonus);
    if (pb.style.id === 'ironchin' && pb.styleTier >= 2 && f.round >= 3) dmg *= 1.22;
    if (pb.deepBonus > 0 && f.round >= 2) dmg *= (1 + pb.deepBonus * (f.round - 1));

    var isCounter = p.counterWinT > 0;
    var isCrit = isCounter || (Math.random() < pb.critChance);
    var effDr = opp.dr;
    if (f.hasAf('af_scale') && f.round > 1) effDr = Math.min(0.55, effDr + (f.round - 1) * 0.06);

    if (isCounter) {
      p.counterWinT = 0;
      effDr *= 0.60;
      dmg *= (1.15 + pb.cntDmgBonus + (tac === 't_guard' ? 0.20 : 0));
      if (pb.style.id === 'counter' && pb.styleTier >= 2) {
        dmg *= 1.35;
        p.stamina = Math.min(100, p.stamina + 14);
      }
    }
    if (isCrit) {
      var cm = pb.critMult * (f.hasAf('af_chin') ? 0.72 : 1.0) * (cup ? cup.critMult : 1.0);
      dmg *= cm;
      f.stats.crits += 1;
    }
    if (e.state === 'stun') dmg *= (1.45 + pb.upperBonus);

    if (e.state === 'guard') {
      var guardMit = f.hasAf('af_wall') ? 0.20 : 0.35;
      var blockPos = posDmg * (tac === 't_break' ? 1.45 : 1.0);
      e.posture = Math.max(0, e.posture - blockPos);
      var chip = Math.max(1, Math.round(dmg * guardMit * (1 - effDr)));
      e.hp = Math.max(0, e.hp - chip);
      e.flashT = 0.08;
      f.stats.dealt += chip;
      addFightFloat(f, 'e', '格挡 -' + chip, Cfg.PAL.muted, 14);
      addFightSparks(f, 'e', Cfg.PAL.gold, 5);
      if (e.posture <= 0) triggerPostureBreak(f, 'e', pb);
      else if (isHeavy && f.hasAf('af_counter')) {
        e.state = 'windup'; e.attackKind = 'jab'; e.stateDur = 0.28; e.stateT = 0.28; e.hitApplied = false;
        addFightFloat(f, 'e', '反击反打!', Cfg.PAL.crimson, 14);
      }
      if (e.hp <= 0) finishFight(state, true, true);
      return;
    }

    var finalDmg = Math.max(2, Math.round(dmg * (1 - effDr)));
    e.hp = Math.max(0, e.hp - finalDmg);
    e.posture = Math.max(0, e.posture - posDmg * 0.55);
    e.flashT = 0.10; e.outOfCombatT = 0; p.combo += 1; f.stats.dealt += finalDmg;

    if (!isHeavy && e.state === 'windup' && e.attackKind === 'jab' && e.stateT > 0.10) {
      e.state = 'recover'; e.stateT = 0.26; e.stateDur = 0.26;
      addFightFloat(f, 'e', '打断!', Cfg.PAL.cyan, 14);
    }
    if (!isHeavy && pb.style.id === 'outboxer' && pb.styleTier >= 1) {
      p.rhythmStacks = Math.min(3, p.rhythmStacks + 1); p.rhythmT = 3.5;
      if (p.rhythmStacks >= 3) e.stamina = Math.max(0, e.stamina - (pb.styleTier >= 2 ? 7 : 4));
    }
    if (tac === 't_body') e.stamina = Math.max(0, e.stamina - 6);
    if (isHeavy && pb.pressLv > 0) e.stamina = Math.max(0, e.stamina - (3 + pb.pressLv * 2));

    var label = isCounter ? ('迎击暴击 -' + finalDmg + '!') : (isCrit ? ('暴击 -' + finalDmg + '!') : ('-' + finalDmg));
    addFightFloat(f, 'e', label, isCounter ? Cfg.PAL.goldBright : (isCrit ? Cfg.PAL.gold : Cfg.PAL.cream), isCounter ? 19 : (isCrit ? 17 : 15));
    addFightSparks(f, 'e', isCounter ? Cfg.PAL.goldBright : (isHeavy ? Cfg.PAL.crimson : Cfg.PAL.cream), isHeavy ? 12 : 6);
    triggerFightShake(f, isCounter ? 7 : (isHeavy ? 5 : 2.5), isHeavy ? 0.16 : 0.08);

    if (e.hp > 0 && e.posture <= 0 && e.state !== 'stun') triggerPostureBreak(f, 'e', pb);
    if (e.hp <= 0) finishFight(state, true, true);
  }

  function triggerPostureBreak(f, side, pb) {
    if (side === 'e') {
      f.e.state = 'stun'; f.e.stateT = 1.80; f.e.stateDur = 1.80; f.e.posture = 100; f.stats.breaks += 1;
      if (pb.style.id === 'crusher' && pb.styleTier >= 2) {
        var extra = Math.max(8, Math.round(f.e.maxHp * 0.08));
        f.e.hp = Math.max(1, f.e.hp - extra);
        addFightFloat(f, 'e', '破架重创 -' + extra + '!', Cfg.PAL.crimson, 18);
      } else {
        addFightFloat(f, 'e', '★ 破架眩晕 1.8s!', Cfg.PAL.goldBright, 18);
      }
      addFightSparks(f, 'e', Cfg.PAL.goldBright, 16);
      triggerFightShake(f, 8, 0.22);
    } else {
      f.p.state = 'stun'; f.p.stateT = 1.50; f.p.stateDur = 1.50; f.p.posture = 100;
      addFightFloat(f, 'p', '架势崩坏! 眩晕!', Cfg.PAL.crimson, 18);
      triggerFightShake(f, 7, 0.20);
    }
  }

  function resolveEnemyHit(state, f) {
    var p = f.p, e = f.e, pb = f.pBuild, opp = f.oppDef, tac = f.activeTactic, cup = f.cupRule;
    var isHeavy = e.attackKind === 'heavy';

    if (p.state === 'slip') {
      f.stats.dodged += 1;
      p.counterWinT = (pb.style.id === 'counter' && pb.styleTier >= 2) ? 1.5 : 1.2;
      f.slowMoT = 0.20;
      addFightFloat(f, 'p', '★ 完美摇闪! 迎击!', Cfg.PAL.goldBright, 18);
      addFightSparks(f, 'p', Cfg.PAL.cyan, 10);
      return;
    }

    var effDodge = pb.dodgeBase + (p.rhythmStacks >= 3 ? 0.12 : 0);
    if (p.state !== 'stun' && Math.random() < effDodge) {
      f.stats.dodged += 1;
      addFightFloat(f, 'p', '灵巧闪避', Cfg.PAL.cyan, 14);
      return;
    }

    var dmg = isHeavy ? opp.heavyDmg : opp.jabDmg;
    if (f.hasAf('af_rage') && e.hp / Math.max(1, e.maxHp) < 0.35) dmg *= 1.30;
    if (f.hasAf('af_scale') && f.round > 1) dmg *= (1 + (f.round - 1) * 0.12);
    if (Math.random() < opp.critChance) dmg *= ((pb.chinLv > 0 ? 1.25 : 1.45) * (cup ? cup.critMult : 1.0));
    if (p.state === 'stun') dmg *= 1.40;

    var pDr = pb.dr;
    if (pb.style.id === 'ironchin' && pb.styleTier >= 1 && f.round >= 2) pDr = Math.min(0.60, pDr + Math.min(0.24, (f.round - 1) * 0.08));
    if (pb.deepBonus > 0 && f.round >= 2) pDr = Math.min(0.62, pDr + pb.deepBonus * 0.5);
    if (tac === 't_press') pDr = Math.max(0, pDr - 0.10);

    var posDmg = (isHeavy ? 34 : 13) * (f.hasAf('af_crush') ? 1.40 : 1.0) * (p.stamina < 20 ? 1.40 : 1.0) * (cup ? cup.breakMult : 1.0);

    if (p.state === 'guard') {
      var parryWin = pb.parryWindow * (tac === 't_guard' ? 1.25 : 1.0);
      var isParry = (f.roundElapsed - p.guardStartT) <= parryWin;
      if (isParry) {
        f.stats.parried += 1;
        p.counterWinT = (pb.style.id === 'counter' && pb.styleTier >= 2) ? 1.5 : 1.2;
        e.posture = Math.max(0, e.posture - posDmg * pb.parryReflect * 2.2);
        var pChip = Math.max(1, Math.round(dmg * 0.12 * (1 - pDr)));
        p.hp = Math.max(0, p.hp - pChip);
        addFightFloat(f, 'p', '★ 精准格挡! 迎击!', Cfg.PAL.goldBright, 17);
        addFightSparks(f, 'p', Cfg.PAL.gold, 10);
        if (e.posture <= 0 && e.state !== 'stun') triggerPostureBreak(f, 'e', pb);
      } else {
        p.posture = Math.max(0, p.posture - posDmg);
        var gDmg = Math.max(1, Math.round(dmg * 0.35 * (1 - pDr)));
        p.hp = Math.max(0, p.hp - gDmg);
        addFightFloat(f, 'p', '抱架 -' + gDmg, Cfg.PAL.muted, 14);
        addFightSparks(f, 'p', Cfg.PAL.cream, 5);
        if (p.posture <= 0) triggerPostureBreak(f, 'p', pb);
      }
      if (p.hp <= 0) finishFight(state, false, true);
      return;
    }

    var finalDmg = Math.max(2, Math.round(dmg * (1 - pDr)));
    p.hp = Math.max(0, p.hp - finalDmg);
    p.posture = Math.max(0, p.posture - posDmg * 0.50);
    if (pb.style.id === 'ironchin' && pb.styleTier >= 2 && f.round >= 3) p.posture = Math.min(100, p.posture + 10);
    p.flashT = 0.12; p.combo = 0; p.outOfCombatT = 0;
    if (!isHeavy && f.hasAf('af_drain')) p.stamina = Math.max(0, p.stamina - 6);

    addFightFloat(f, 'p', '-' + finalDmg, Cfg.PAL.crimson, isHeavy ? 18 : 15);
    addFightSparks(f, 'p', Cfg.PAL.crimson, isHeavy ? 10 : 5);
    triggerFightShake(f, isHeavy ? 6 : 3, 0.14);

    if (p.hp > 0 && p.posture <= 0 && p.state !== 'stun') triggerPostureBreak(f, 'p', pb);
    if (p.hp <= 0) finishFight(state, false, true);
  }

  function pickRoundTactic(state, tacticId) {
    var f = state.fight;
    if (!f || f.phase !== 'tactic') return;
    f.activeTactic = tacticId;
    if (tacticId === 't_breath') {
      f.p.stamina = Math.min(100, f.p.stamina + 38);
      f.p.posture = Math.min(100, f.p.posture + 30);
      f.p.hp = Math.min(f.p.maxHp, f.p.hp + Math.round(f.p.maxHp * 0.09));
    } else {
      f.p.stamina = Math.min(100, f.p.stamina + 26);
      f.p.posture = Math.min(100, f.p.posture + 25);
    }
    f.e.stamina = Math.min(100, f.e.stamina + 26);
    f.e.posture = Math.min(100, f.e.posture + 25);
    f.round += 1;
    f.roundTime = f.roundSec || 45.0;
    f.roundElapsed = 0;
    f.phase = 'fighting';
    f.bannerText = '第 ' + f.round + ' 回合 · 开战！';
    f.bannerColor = Cfg.PAL.gold;
    f.bannerT = 1.6;
  }

  function finishFight(state, isWin, isKO) {
    var f = state.fight;
    if (!f || f.phase === 'finished') return;
    f.phase = 'finished';

    var opp = f.oppDef;
    var ringLv = (state.facilities && state.facilities.ring) || 1;
    var rehabLv = (state.facilities && state.facilities.rehab) || 1;
    var bonusM = 1 + (ringLv - 1) * 0.12;
    var gGain = 0, sGain = 0, iGain = 0;
    var summary = '';
    var hpRatio = f.p.hp / Math.max(1, f.p.maxHp);

    state.fighter.fatigue = Math.min(100, (state.fighter.fatigue || 0) + Math.max(2, 10 - rehabLv));

    if (isWin) {
      state.wins += 1;
      if (isKO) state.koCount += 1;
      state.lastWinStyle = f.pBuild.style.id;
      gGain = Math.round(opp.rewards.gold * bonusM * (isKO ? 1.15 : 1.0));
      sGain = Math.round(opp.rewards.soul * (isKO ? 1.15 : 1.0));
      iGain = opp.rewards.inf;
      state.gold += gGain;
      state.soul += sGain;
      state.influence += iGain;

      if (opp.mode === 'mainline') {
        if (state.mainlineIdx < Cfg.OPPONENTS_18.length) {
          state.mainlineIdx += 1;
          if (state.mainlineIdx >= Cfg.OPPONENTS_18.length && !state.hallUnlocked) {
            state.hallUnlocked = true;
            if (state.belts.indexOf('wc_light') < 0) state.belts.push('wc_light');
            summary = '★ 通关 18 人入名人堂！获轻量级金腰带并解锁无尽赛与升重战！';
          }
        }
        if (state.mainlineIdx >= 4 && Math.random() < 0.35) {
          state.rivalReady = true;
          state.rivalModelIdx = Math.max(0, state.mainlineIdx - 2);
        }
      } else if (opp.mode === 'endless') {
        state.defenses += 1;
        state.bestEndless = Math.max(state.bestEndless, state.endlessRank);
        state.endlessRank += 1;
        if (state.endlessRank % 3 === 0) {
          state.rivalReady = true;
          state.rivalModelIdx = (opp.modelId || 1) - 1;
        }
      } else if (opp.mode === 'weight' && opp.metaId) {
        if (state.belts.indexOf(opp.metaId) < 0) state.belts.push(opp.metaId);
        summary = '★ 升重夺冠！斩获新量级金腰带（当前 ' + state.belts.length + '/4 条）！';
      } else if (opp.mode === 'district' && opp.metaId) {
        if (state.conqueredDistricts.indexOf(opp.metaId) < 0) state.conqueredDistricts.push(opp.metaId);
        summary = '★ 踢馆大捷！攻克商圈，商业团课创收永久提升（' + state.conqueredDistricts.length + '/6）！';
      } else if (opp.mode === 'weekly_cup') {
        state.weeklyCupWins += 1;
        summary = '★ 夺得本周限定主题杯冠军！已累计主题杯 ' + state.weeklyCupWins + ' 冠！';
      } else if (opp.mode === 'rival') {
        state.rivalReady = false;
        summary = '成功镇压针对性进化的宿敌！声望暴涨！';
      }
      state.sponsorBetActive = false;
    } else {
      state.losses += 1;
      gGain = Math.round(opp.rewards.gold * 0.25);
      sGain = Math.max(4, Math.round(opp.rewards.soul * 0.30));
      state.gold += gGain;
      state.soul += sGain;
      if (state.sponsorBetActive) {
        state.influence = Math.max(0, state.influence - 20);
        state.sponsorBetActive = false;
        summary = '对赌赞助失利（影响力 -20），但积累了实战拳魂。';
      } else {
        summary = '惜败积累经验：可调整秘籍流派、理疗消疲劳或重铸装备后再战！';
      }
      state.rivalReady = true;
      state.rivalModelIdx = (opp.modelId || 1) - 1;
    }

    checkAchievements(state, { isWin: isWin, isKO: isKO, round: f.round, hpRatio: hpRatio });

    state.modal = {
      type: 'result',
      isWin: isWin,
      isKO: isKO,
      oppName: opp.name,
      gold: gGain,
      soul: sGain,
      inf: iGain,
      stats: f.stats,
      summary: summary
    };
    persist(state);
  }

  function stepFight(state, dt) {
    var f = state.fight;
    if (!f) return;
    dt = (typeof dt === 'number' && isFinite(dt) && dt > 0) ? Math.min(0.05, dt) : 0.016;
    if (f.slowMoT > 0) { f.slowMoT = Math.max(0, f.slowMoT - dt); dt *= 0.35; }
    if (f.bannerT > 0) f.bannerT = Math.max(0, f.bannerT - dt);
    if (f.shakeT > 0) { f.shakeT = Math.max(0, f.shakeT - dt); if (f.shakeT === 0) f.shakeAmp = 0; }

    for (var si = 0; si < f.sparks.length; si++) {
      var sp = f.sparks[si];
      if (!sp || sp._dead) continue;
      sp.ox += sp.vx * dt; sp.oy += sp.vy * dt; sp.life -= dt;
      if (sp.life <= 0) sp._dead = true;
    }
    for (var fi = 0; fi < f.floats.length; fi++) {
      var fl = f.floats[fi];
      if (!fl || fl._dead) continue;
      fl.oy += fl.vy * dt; fl.vy *= 0.94; fl.life -= dt;
      if (fl.life <= 0) fl._dead = true;
    }
    compactArray(f.sparks);
    compactArray(f.floats);

    if (f.phase !== 'fighting') return;

    var p = f.p, e = f.e, pb = f.pBuild, cup = f.cupRule;
    f.roundElapsed += dt;
    f.roundTime = Math.max(0, f.roundTime - dt);

    if (p.flashT > 0) p.flashT = Math.max(0, p.flashT - dt);
    if (p.counterWinT > 0) p.counterWinT = Math.max(0, p.counterWinT - dt);
    if (p.rhythmT > 0) { p.rhythmT = Math.max(0, p.rhythmT - dt); if (p.rhythmT === 0) p.rhythmStacks = 0; }
    p.lunge *= Math.exp(-14 * dt);
    e.lunge *= Math.exp(-14 * dt);
    if (e.flashT > 0) e.flashT = Math.max(0, e.flashT - dt);

    if (pb.hpRegenSec > 0 && p.hp > 0 && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + pb.hpRegenSec * dt);
    p.outOfCombatT += dt;
    e.outOfCombatT += dt;

    var cupStam = cup ? cup.stamMult : 1.0;
    var pStamReg = pb.staminaRegen * (f.hasAf('af_mind') ? 0.80 : 1.0) * cupStam;
    if (pb.style.id === 'ironchin' && pb.styleTier >= 1 && f.round >= 2) pStamReg *= 1.20;
    if (p.state === 'idle' || p.state === 'guard') p.stamina = Math.min(100, p.stamina + pStamReg * dt);
    if (p.outOfCombatT >= 1.5 && p.state !== 'stun') p.posture = Math.min(100, p.posture + 15 * dt);

    var eStamReg = 16 * (f.hasAf('af_stamina') ? 1.45 : 1.0) * cupStam;
    if (e.state === 'idle' || e.state === 'guard') e.stamina = Math.min(100, e.stamina + eStamReg * dt);
    if (e.outOfCombatT >= 1.5 && e.state !== 'stun') e.posture = Math.min(100, e.posture + 14 * dt);

    if (p.state !== 'idle') {
      p.stateT -= dt;
      if (p.state === 'windup' && p.stateT <= 0) {
        p.lunge = p.attackKind === 'heavy' ? 38 : 24;
        if (!p.hitApplied) {
          p.hitApplied = true;
          resolvePlayerHit(state, f);
          if (f.phase !== 'fighting') return;
        }
        p.state = 'recover'; p.stateDur = p.attackKind === 'heavy' ? 0.24 : 0.12; p.stateT = p.stateDur;
      } else if (p.state === 'guard') {
        if (!p.guardHold && p.stateT <= 0) { p.state = 'idle'; p.stateT = 0; }
      } else if (p.stateT <= 0) {
        p.state = p.guardHold ? 'guard' : 'idle';
        if (p.state === 'guard') { p.stateT = 0.60; p.guardStartT = f.roundElapsed; }
      }
    }

    if (e.state !== 'idle') {
      e.stateT -= dt;
      if (e.state === 'windup' && e.stateT <= 0) {
        e.lunge = e.attackKind === 'heavy' ? 36 : 22;
        if (!e.hitApplied) {
          e.hitApplied = true;
          resolveEnemyHit(state, f);
          if (f.phase !== 'fighting') return;
        }
        e.state = 'recover'; e.stateDur = e.attackKind === 'heavy' ? 0.34 : 0.18; e.stateT = e.stateDur;
      } else if (e.stateT <= 0) {
        e.state = 'idle';
      }
    } else {
      e.aiCd -= dt;
      if (e.aiCd <= 0) {
        var oppSt = f.oppDef.styleId;
        var fastM = (f.hasAf('af_press') ? 0.80 : 1.0) * (f.hasAf('af_blitz') && f.roundElapsed < 10 ? 0.72 : 1.0);
        e.aiCd = (0.72 + Math.random() * 0.45) * fastM;
        var guardProb = (cup && cup.noGuard) ? 0 : (f.hasAf('af_wall') ? 0.34 : (oppSt === 'ironchin' ? 0.26 : 0.16));
        var heavyProb = oppSt === 'crusher' ? 0.52 : (f.hasAf('af_hook') ? 0.48 : (oppSt === 'outboxer' ? 0.22 : 0.36));
        var rAI = Math.random();
        var wm = f.oppDef.windupMult || 1.0;
        if (guardProb > 0 && (e.stamina < 16 || rAI < guardProb)) {
          e.state = 'guard'; e.stateDur = 0.75 + Math.random() * 0.45; e.stateT = e.stateDur;
        } else if (rAI < guardProb + heavyProb && e.stamina >= 16) {
          e.stamina -= 16; e.state = 'windup'; e.attackKind = 'heavy';
          e.stateDur = (f.hasAf('af_hook') ? 0.52 : 0.62) * wm;
          e.stateT = e.stateDur; e.hitApplied = false; e.outOfCombatT = 0;
        } else {
          e.stamina = Math.max(0, e.stamina - 6); e.state = 'windup'; e.attackKind = 'jab';
          e.stateDur = (f.hasAf('af_combo') ? 0.34 : 0.42) * wm;
          e.stateT = e.stateDur; e.hitApplied = false; e.outOfCombatT = 0;
        }
      }
    }

    if (f.roundTime <= 0) {
      if (f.round < f.maxRounds) {
        f.phase = 'tactic';
        var pool = Cfg.ROUND_TACTICS.slice();
        var picks = [];
        while (picks.length < 3 && pool.length > 0) {
          var k = Math.floor(Math.random() * pool.length);
          picks.push(pool[k]);
          var nextP = [];
          for (var u = 0; u < pool.length; u++) if (u !== k) nextP.push(pool[u]);
          pool = nextP;
        }
        f.tacticChoices = picks;
        f.p.state = 'idle'; f.e.state = 'idle';
      } else {
        finishFight(state, (p.hp / Math.max(1, p.maxHp)) >= (e.hp / Math.max(1, e.maxHp)), false);
      }
    }
  }

  function stepIdle(state, dt) {
    if (state.toastT > 0) state.toastT = Math.max(0, state.toastT - dt);
    if (state.fight) stepFight(state, dt);
  }

  global.BGEngine = {
    createDefaultState: createDefaultState,
    migrateSave: migrateSave,
    persist: persist,
    showToast: showToast,
    syncCipherInputToOwn: syncCipherInputToOwn,
    stepCipherChar: stepCipherChar,
    fightByCipherInput: fightByCipherInput,
    trainStat: trainStat,
    restRehab: restRehab,
    runCommercialCourse: runCommercialCourse,
    upgradeFacility: upgradeFacility,
    buyOrEquipGear: buyOrEquipGear,
    reforgeGear: reforgeGear,
    upgradeOrToggleManual: upgradeOrToggleManual,
    triggerWeeklyEvent: triggerWeeklyEvent,
    resolveWeeklyEvent: resolveWeeklyEvent,
    refreshRecruitPool: refreshRecruitPool,
    signDisciple: signDisciple,
    dispatchDisciples: dispatchDisciples,
    retireAndPromote: retireAndPromote,
    runTestShortcut: runTestShortcut,
    openMatchPreview: openMatchPreview,
    startFight: startFight,
    playerAction: playerAction,
    pickRoundTactic: pickRoundTactic,
    stepIdle: stepIdle
  };
})(typeof window !== 'undefined' ? window : globalThis);
