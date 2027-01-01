/**
 * 《超酷黑金杯》V4.1 数值与博弈公式引擎
 * 涵盖：4流派共鸣、疲劳联动、18主线/无尽16词条/宿敌反制/4量级金腰带/6商圈霸主/每周主题杯/离线暗号码
 */
(function (global) {
  'use strict';

  var Cfg = global.BGConfig;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function computeLegacyAura(state) {
    var mon = state.monuments || [];
    var raw = 0;
    for (var i = 0; i < mon.length; i++) raw += mon[i].aura || 0.05;
    return Math.min(0.25, Math.round(raw * 1000) / 1000);
  }

  function getActiveManualIds(state) {
    var out = (state.equippedManuals || []).slice();
    if (state.inheritedManual && out.indexOf(state.inheritedManual) < 0) out.push(state.inheritedManual);
    return out;
  }

  function detectStyleResonance(state, stats) {
    var eq = getActiveManualIds(state);
    var tagCounts = { heavy: 0, agile: 0, counter: 0, tough: 0 };
    for (var i = 0; i < eq.length; i++) {
      var md = Cfg.getManualDef(eq[i]);
      if (md && tagCounts[md.tag] != null) tagCounts[md.tag] += 1;
    }

    var bestStyle = Cfg.STYLES[0];
    var bestScore = -1;
    var bestTier = 0;
    for (var s = 0; s < Cfg.STYLES.length; s++) {
      var st = Cfg.STYLES[s];
      var cnt = tagCounts[st.tag] || 0;
      var tier = cnt >= 4 ? 2 : (cnt >= 2 ? 1 : 0);
      var statScore = (stats[st.stats[0]] || 0) + (stats[st.stats[1]] || 0);
      var score = tier * 1000 + cnt * 120 + statScore;
      if (score > bestScore) {
        bestScore = score;
        bestStyle = st;
        bestTier = tier;
      }
    }
    return { style: bestStyle, tier: bestTier, tagCount: tagCounts[bestStyle.tag] || 0 };
  }

  function getEquipById(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }

  function computePlayerBuild(state) {
    var f = state.fighter;
    var aura = computeLegacyAura(state);
    var fatigue = clamp(Number(f.fatigue) || 0, 0, 100);
    var fatPen = fatigue >= 40 ? Math.min(0.18, (fatigue - 35) * 0.0028) : 0;
    var ageMult = f.age >= 30 ? Math.max(0.88, 1 - (f.age - 29) * 0.03) : 1.0;
    var iqAgeBonus = f.age >= 29 ? (f.age - 28) * 3 : 0;

    var stats = {
      str: Math.round(f.str * (1 + aura)),
      sta: Math.round(f.sta * (1 + aura) * ageMult * (1 - fatPen)),
      spd: Math.round(f.spd * (1 + aura) * ageMult * (1 - fatPen * 0.6)),
      tec: Math.round(f.tec * (1 + aura)),
      iq:  Math.round((f.iq + iqAgeBonus) * (1 + aura))
    };

    var glove = getEquipById(Cfg.GLOVES, state.equippedGlove);
    var guard = getEquipById(Cfg.GUARDS, state.equippedGuard);
    var res = detectStyleResonance(state, stats);

    var rf = { breakPct: 0, critAdd: 0, stamReg: 0, drAdd: 0, cntDmg: 0, jabDmg: 0 };
    for (var ri = 0; ri < Cfg.REFORGE_AFFIXES.length; ri++) {
      var aDef = Cfg.REFORGE_AFFIXES[ri];
      if (state.gloveReforge === aDef.id) rf[aDef.key] += aDef.val;
      if (state.guardReforge === aDef.id) rf[aDef.key] += aDef.val;
    }

    var mLv = state.manualLevels || {};
    var eqM = getActiveManualIds(state);
    var hasM = function (id) { return eqM.indexOf(id) >= 0 ? (mLv[id] || 1) : 0; };

    var chinLv = hasM('m_chin');
    var breathLv = hasM('m_breath');
    var readLv = hasM('m_read');
    var hookLv = hasM('m_hook');
    var jabLv = hasM('m_jab');
    var footLv = hasM('m_foot');
    var slipLv = hasM('m_slip');
    var parryLv = hasM('m_parry');
    var upperLv = hasM('m_upper');
    var flurryLv = hasM('m_flurry');
    var deepLv = hasM('m_deep');
    var pressLv = hasM('m_press');

    var belts = (state.belts || []).length;
    var beltBonus = Math.min(0.16, belts * 0.04);
    var traitDmg = (f.traitId === 'tr_clutch') ? 0.12 : 0;

    var maxHp = Math.round((155 + stats.sta * 5.2 + guard.hp) * (1 + chinLv * 0.08 + beltBonus * 0.5));
    var baseAtk = (12 + stats.str * 0.92 + stats.tec * 0.32 + glove.atk) * (1 + traitDmg + beltBonus);
    var jabDmg = Math.round(baseAtk * (0.62 + jabLv * 0.06 + rf.jabDmg));
    var heavyDmg = Math.round(baseAtk * (1.42 + hookLv * 0.15));
    var postureDmgBase = 16 + stats.str * 0.35 + glove.postureDmg;
    var postureDmgMult = 1 + hookLv * 0.10 + rf.breakPct;
    if (res.style.id === 'crusher') {
      if (res.tier >= 2) postureDmgMult += 0.65;
      else if (res.tier === 1) postureDmgMult += 0.35;
    }

    var dr = clamp(guard.dr + stats.sta * 0.0022 + rf.drAdd, 0.03, 0.44);
    var critChance = clamp(0.08 + stats.iq * 0.0045 + stats.tec * 0.0025 + glove.crit + readLv * 0.04 + rf.critAdd, 0.08, 0.65);
    var critMult = 1.55 + stats.iq * 0.006;
    var dodgeBase = clamp(0.04 + stats.spd * 0.0028 + footLv * 0.03, 0.04, 0.34);
    var staminaRegen = 18 * (1 + breathLv * 0.10 + rf.stamReg) * (1 - fatPen * 0.5);
    var jabCost = 6;
    if (res.style.id === 'outboxer') {
      if (res.tier >= 2) jabCost = 0;
      else if (res.tier === 1) jabCost = 2.4;
    }
    var slipCost = Math.max(4, Math.round(10 * (1 - footLv * 0.12)));
    var slipWindow = 0.36 * (1 + slipLv * 0.12);
    var parryWindow = 0.22 + stats.iq * 0.002;
    var atkSpeed = clamp(1 + stats.spd * 0.0065 + jabLv * 0.03, 1.0, 1.65);

    return {
      stats: stats,
      aura: aura,
      fatigue: fatigue,
      style: res.style,
      styleTier: res.tier,
      styleTagCount: res.tagCount,
      maxHp: maxHp,
      jabDmg: jabDmg,
      heavyDmg: heavyDmg,
      postureDmgBase: postureDmgBase,
      postureDmgMult: postureDmgMult,
      dr: dr,
      critChance: critChance,
      critMult: critMult,
      dodgeBase: dodgeBase,
      staminaRegen: staminaRegen,
      jabCost: jabCost,
      heavyCost: 18,
      slipCost: slipCost,
      slipWindow: slipWindow,
      parryWindow: parryWindow,
      atkSpeed: atkSpeed,
      cntDmgBonus: rf.cntDmg,
      parryReflect: 0.18 + parryLv * 0.06,
      upperBonus: upperLv * 0.16,
      flurryBonus: flurryLv * 0.05,
      deepBonus: deepLv * 0.06,
      pressLv: pressLv,
      chinLv: chinLv,
      hpRegenSec: guard.reg || 0
    };
  }

  function pickCounterAffix(playerStyleId) {
    if (playerStyleId === 'crusher') return 'af_slip';
    if (playerStyleId === 'outboxer') return 'af_wall';
    if (playerStyleId === 'counter') return 'af_blitz';
    return 'af_crush';
  }

  function generateOpponent(state, mode, extra) {
    var baseIdx = 0;
    var power = 1.0;
    var affixes = [];
    var name = '';
    var title = '';
    var styleId = 'outboxer';
    var goldReward = 220;
    var soulReward = 14;
    var infReward = 12;
    var windupMult = 1.0;
    var heavyMult = 1.0;
    var metaId = '';
    var cupRule = null;

    if (mode === 'cipher' && extra) {
      var ref = Cfg.OPPONENTS_18[(extra.modelIdx || 0) % Cfg.OPPONENTS_18.length];
      name = '暗号强敌·' + (extra.code || '黑金幽灵');
      title = '离线暗号码约战';
      styleId = extra.styleId || ref.style;
      power = clamp(extra.power || 3.5, 1.0, 22.0);
      affixes = extra.affixes || ['af_counter', 'af_press'];
      goldReward = Math.round(520 + power * 180);
      soulReward = Math.round(28 + power * 12);
      infReward = Math.round(24 + power * 8);
      return buildOpponentStruct(ref, name, title, styleId, power, affixes, goldReward, soulReward, infReward, mode, 1.0, 1.0, '', null);
    }

    if (mode === 'weight' && extra) {
      var wc = extra;
      var wRef = Cfg.OPPONENTS_18[Math.min(17, 13 + (wc.idx || 0))];
      metaId = wc.id;
      return buildOpponentStruct(wRef, wc.bossName, '★ 升重冠军战 · ' + wc.name, wc.idx >= 2 ? 'crusher' : 'counter', wc.power, wc.affixes, wc.gold, wc.soul, wc.inf, 'weight', wc.windupMult, wc.heavyMult, metaId, null);
    }

    if (mode === 'district' && extra) {
      var dist = extra;
      var dIdx = Cfg.DISTRICTS.indexOf(dist);
      var dRef = Cfg.OPPONENTS_18[(Math.max(0, dIdx) * 3 + 2) % 18];
      metaId = dist.id;
      return buildOpponentStruct(dRef, dist.boss, '商圈踢馆 · ' + dist.name, dist.style, dist.power, dist.affixes, dist.gold, dist.soul, dist.inf, 'district', 1.0, 1.0, metaId, null);
    }

    if (mode === 'weekly_cup') {
      var cup = Cfg.getCurrentWeeklyCup();
      cupRule = cup;
      var pBuild = computePlayerBuild(state);
      var pwrEst = clamp((pBuild.maxHp / 150 + pBuild.heavyDmg / 28) * 0.92, 1.8, 18.0);
      var cRef = Cfg.OPPONENTS_18[(Math.floor(Date.now() / 86400000) + 5) % 18];
      return buildOpponentStruct(cRef, '主题杯擂主·' + cRef.name.split('·')[0], '每周主题杯 · ' + cup.name, cRef.style, pwrEst, ['af_press', 'af_bounty'], Math.round(900 + pwrEst * 260), Math.round(55 + pwrEst * 14), Math.round(45 + pwrEst * 8), 'weekly_cup', 1.0, 1.0, cup.id, cupRule);
    }

    if (mode === 'mainline') {
      baseIdx = clamp(state.mainlineIdx || 0, 0, Cfg.OPPONENTS_18.length - 1);
      var op = Cfg.OPPONENTS_18[baseIdx];
      power = op.power;
      name = op.name;
      title = '主线第 ' + op.id + '/18 战 · ' + op.title;
      styleId = op.style;
      if (op.id >= 6 && op.id <= 11) {
        affixes = [op.style === 'crusher' ? 'af_crush' : (op.style === 'counter' ? 'af_counter' : (op.style === 'ironchin' ? 'af_wall' : 'af_kite'))];
      } else if (op.id >= 12) {
        affixes = [
          op.style === 'crusher' ? 'af_crush' : (op.style === 'counter' ? 'af_counter' : (op.style === 'ironchin' ? 'af_chin' : 'af_combo')),
          op.id === 18 ? 'af_rage' : 'af_press'
        ];
      }
      return buildOpponentStruct(op, name, title, styleId, power, affixes, op.gold, op.soul, op.inf, mode, 1.0, 1.0, '', null);
    }

    if (mode === 'rival') {
      var rIdx = (state.rivalModelIdx != null ? state.rivalModelIdx : 8) % Cfg.OPPONENTS_18.length;
      var rop = Cfg.OPPONENTS_18[rIdx];
      var rankR = Math.max(1, (state.endlessRank || 1) + 1);
      power = Math.max(rop.power * 1.15, 2.2 + rankR * 0.65);
      var counterAf = pickCounterAffix(state.lastWinStyle || 'crusher');
      var secondAf = Cfg.AFFIXES[(rankR * 7 + rIdx) % Cfg.AFFIXES.length].id;
      if (secondAf === counterAf) secondAf = 'af_rage';
      affixes = [counterAf, secondAf];
      return buildOpponentStruct(rop, '【宿敌复仇】' + rop.name, '针对你上局流派进化回归', rop.style, power, affixes, Math.round(750 + rankR * 260), Math.round(45 + rankR * 16), Math.round(40 + rankR * 12), mode, 1.0, 1.0, '', null);
    }

    if (mode === 'invader') {
      var invIdx = Math.min(Cfg.OPPONENTS_18.length - 1, Math.max(1, (state.mainlineIdx || 1)));
      var iop = Cfg.OPPONENTS_18[invIdx];
      power = iop.power * (state.hallUnlocked ? (1 + (state.endlessRank || 1) * 0.12) : 0.96);
      return buildOpponentStruct(iop, '踢馆挑战者·' + iop.name.split('·')[0], '突发踢馆保卫战', iop.style, power, ['af_blitz', 'af_bounty'], Math.round(480 + power * 190), Math.round(35 + power * 10), 45, mode, 1.0, 1.0, '', null);
    }

    var er = Math.max(1, state.endlessRank || 1);
    var seed = er * 131 + (state.week || 1) * 17;
    baseIdx = seed % Cfg.OPPONENTS_18.length;
    var eop = Cfg.OPPONENTS_18[baseIdx];
    power = 6.85 * Math.pow(1.095, er - 1);
    var stylePick = Cfg.STYLES[(seed + 3) % Cfg.STYLES.length].id;
    var a1 = Cfg.AFFIXES[seed % Cfg.AFFIXES.length].id;
    var a2 = Cfg.AFFIXES[(seed * 3 + 5) % Cfg.AFFIXES.length].id;
    if (a2 === a1) a2 = Cfg.AFFIXES[(seed + 1) % Cfg.AFFIXES.length].id;
    var bountyMult = (a1 === 'af_bounty' || a2 === 'af_bounty') ? 2.0 : 1.0;
    return buildOpponentStruct(eop, '黑金职业 #' + er + ' · ' + eop.name.split('·')[0], '无尽职业联赛 · 第 ' + er + ' 阶', stylePick, power, [a1, a2], Math.round((2400 + er * 380) * bountyMult), Math.round((95 + er * 18) * bountyMult), Math.round((70 + er * 12) * bountyMult), 'endless', 1.0, 1.0, '', null);
  }

  function buildOpponentStruct(ref, name, title, styleId, power, affixes, gold, soul, inf, mode, windupMult, heavyMult, metaId, cupRule) {
    var hasAf = function (id) { return affixes.indexOf(id) >= 0; };
    var maxHp = Math.round(165 * Math.pow(power, 0.92));
    var jabDmg = Math.round((9 + power * 4.2) * (hasAf('af_kite') ? 1.15 : 1.0));
    var heavyDmg = Math.round((20 + power * 9.5) * (hasAf('af_crush') ? 1.12 : 1.0) * (heavyMult || 1.0));
    var dr = clamp(0.05 + Math.log(power + 1) * 0.11, 0.05, 0.38);
    var crit = clamp(0.06 + (hasAf('af_hook') ? 0.15 : 0) + power * 0.015, 0.06, 0.42);
    return {
      mode: mode,
      metaId: metaId || '',
      cupRule: cupRule || null,
      modelId: ref.id,
      name: name,
      title: title,
      styleId: styleId,
      skin: ref.skin,
      glove: (mode === 'endless' || mode === 'weight') ? '#E8C166' : ref.glove,
      band: mode === 'rival' ? '#D94F45' : ref.band,
      power: power,
      windupMult: windupMult || 1.0,
      affixes: affixes,
      maxHp: maxHp,
      jabDmg: jabDmg,
      heavyDmg: heavyDmg,
      dr: dr,
      critChance: crit,
      rewards: { gold: gold, soul: soul, inf: inf }
    };
  }

  function computeCourseIncome(state) {
    var bizLv = (state.facilities && state.facilities.biz) || 1;
    var inf = state.influence || 10;
    var discBonus = 0;
    var discs = state.disciples || [];
    for (var i = 0; i < discs.length; i++) discBonus += discs[i].traitId === 'tr_star' ? 0.35 : 0.15;
    var distBonus = 0;
    var conq = state.conqueredDistricts || [];
    for (var d = 0; d < Cfg.DISTRICTS.length; d++) {
      if (conq.indexOf(Cfg.DISTRICTS[d].id) >= 0) distBonus += Cfg.DISTRICTS[d].bonusPct;
    }
    var gold = Math.round((140 + inf * 3.2) * (1 + (bizLv - 1) * 0.16) * (1 + discBonus + distBonus));
    var infGain = Math.max(4, Math.round(5 + bizLv * 1.6 + conq.length * 1.5));
    return { gold: gold, inf: infGain, distBonus: distBonus };
  }

  function getFacilityCost(facDef, curLv) {
    return Math.round(facDef.baseCost * Math.pow(facDef.step, Math.max(0, curLv - 1)));
  }

  function getP4PRankText(state) {
    var belts = (state.belts || []).length;
    var conq = (state.conqueredDistricts || []).length;
    if (belts >= 4 && conq >= 6) return 'P4P #1 · 黑金历史第一人';
    if (belts >= 4) return 'P4P #2 · 四量级全满贯';
    if (belts >= 2) return 'P4P #' + Math.max(3, 10 - belts * 2 - Math.min(3, conq)) + ' · 多冠拳王';
    if (state.hallUnlocked) return 'P4P #' + Math.max(12, 35 - (state.bestEndless || 0) * 2) + ' · 名人堂拳王';
    return '新秀排名 #' + Math.max(36, 100 - (state.mainlineIdx || 0) * 3);
  }

  function encodeCipher(state) {
    var b = computePlayerBuild(state);
    var pwrInt = clamp(Math.round((b.maxHp / 150 + b.heavyDmg / 28) * 10), 10, 220);
    var stIdx = 0;
    for (var i = 0; i < Cfg.STYLES.length; i++) if (Cfg.STYLES[i].id === b.style.id) { stIdx = i; break; }
    var mIdx = ((state.generation || 1) * 3 + (state.mainlineIdx || 0)) % 18;
    var a1 = (b.stats.str + b.stats.tec) % 16;
    var a2 = (b.stats.spd + b.stats.iq + 3) % 8;
    var payload = (pwrInt << 14) | (stIdx << 12) | (mIdx << 7) | (a1 << 3) | a2;
    var chk = ((payload * 17 + 29) & 31);
    var full = (payload * 32) + chk;
    var s = full.toString(36).toUpperCase();
    while (s.length < 6) s = '0' + s;
    return 'BG4-' + s.slice(0, 3) + '-' + s.slice(3, 6);
  }

  function decodeCipher(code) {
    if (!code || typeof code !== 'string') return null;
    var clean = code.toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (clean.indexOf('BG4') === 0) clean = clean.slice(3);
    if (clean.length < 6) return null;
    var full = parseInt(clean.slice(0, 6), 36);
    if (!isFinite(full) || full <= 0) return null;
    var chk = full % 32;
    var payload = Math.floor(full / 32);
    if (((payload * 17 + 29) & 31) !== chk) return null;
    var a2 = payload & 7;
    var a1 = (payload >> 3) & 15;
    var mIdx = (payload >> 7) & 31;
    var stIdx = (payload >> 12) & 3;
    var pwrInt = (payload >> 14) & 255;
    return {
      code: 'BG4-' + clean.slice(0, 3) + '-' + clean.slice(3, 6),
      power: clamp(pwrInt / 10, 1.2, 22.0),
      styleId: Cfg.STYLES[stIdx % Cfg.STYLES.length].id,
      modelIdx: mIdx % 18,
      affixes: [Cfg.AFFIXES[a1 % 16].id, Cfg.AFFIXES[(a2 + 8) % 16].id]
    };
  }

  global.BGBalance = {
    clamp: clamp,
    computeLegacyAura: computeLegacyAura,
    computePlayerBuild: computePlayerBuild,
    generateOpponent: generateOpponent,
    computeCourseIncome: computeCourseIncome,
    getFacilityCost: getFacilityCost,
    getP4PRankText: getP4PRankText,
    encodeCipher: encodeCipher,
    decodeCipher: decodeCipher
  };
})(typeof window !== 'undefined' ? window : globalThis);
