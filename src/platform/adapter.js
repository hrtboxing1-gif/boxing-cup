/**
 * 《超酷黑金杯》V4.1.1 平台适配层（GitHub Pages 测试版专用）
 * - 网页存档：localStorage 新键 bg_cup_v4_save 持久化，刷新续档
 * - 老档迁移：首次读不到新键时，读取 V3.1.3 旧键 chaoku_heijinbei_save_v1
 *   （明文 JSON 或 CHB2 签名密文），无损映射导入；旧键只读，永不删除/覆盖，可回滚
 * - 抖音小站投稿包请用同目录纯净版 adapter.dy.js（零 localStorage）
 * - ENABLE_ADS = false；dy 宿主存在时仍走 dy 云存档
 */
(function (global) {
  'use strict';

  var ENABLE_ADS = false;
  var BOOT_TS = Date.now();
  var NEW_KEY = 'bg_cup_v4_save';
  var OLD_KEY = 'chaoku_heijinbei_save_v1';
  var deferredFeedReady = null;
  var firstSceneReported = false;
  var statusText = '网页存档';
  var memSnapshot = '';

  if (typeof dy !== 'undefined' && dy && typeof dy.deferFeedReady === 'function') {
    try { deferredFeedReady = dy.deferFeedReady(); } catch (e) { deferredFeedReady = null; }
  }

  function reportFirstSceneReady() {
    if (firstSceneReported) return;
    firstSceneReported = true;
    try {
      if (typeof deferredFeedReady === 'function') {
        deferredFeedReady();
        return;
      }
      if (typeof dy !== 'undefined' && dy && typeof dy.reportFirstSceneReady === 'function') {
        dy.reportFirstSceneReady(Math.max(1, Math.round(Date.now() - BOOT_TS)));
      }
    } catch (e) {
      /* ignore */
    } finally {
      deferredFeedReady = null;
    }
  }

  function unpackArchive(raw) {
    if (!raw) return null;
    if (typeof raw === 'string') {
      try {
        var p1 = JSON.parse(raw);
        if (typeof p1 === 'string') return JSON.parse(p1);
        return p1;
      } catch (e) { return null; }
    }
    if (typeof raw === 'object') {
      if (typeof raw.archive === 'string' && raw.archive) return unpackArchive(raw.archive);
      if (typeof raw.data === 'string' && raw.data) return unpackArchive(raw.data);
      if (raw.data && typeof raw.data === 'object') return raw.data;
      return raw;
    }
    return null;
  }

  function lsGet(key) {
    try {
      if (typeof localStorage === 'undefined') return null;
      return localStorage.getItem(key);
    } catch (e) { return null; }
  }
  function lsSet(key, val) {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(key, val);
      return true;
    } catch (e) { return false; }
  }

  /* ---- V3.1.3 老档解码（CHB2.签名.密文，FNV-1a 验签 + 异或混淆） ---- */
  function oldSalt() {
    var codes = [67, 72, 66, 35, 50, 48, 50, 54, 33, 71, 111, 108, 100, 36, 118, 50, 56];
    var s = '';
    for (var i = 0; i < codes.length; i++) s += String.fromCharCode(codes[i]);
    return s;
  }
  function signOld(jsonStr) {
    var str = oldSalt() + jsonStr;
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i) & 0xff;
      h = Math.imul(h, 0x01000193) >>> 0;
      h ^= (str.charCodeAt(i) >> 8) & 0xff;
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    var hex = h.toString(16);
    while (hex.length < 8) hex = '0' + hex;
    return hex;
  }
  function decodeOldSave(raw) {
    try {
      if (!raw) return null;
      if (raw.charAt(0) === '{') return JSON.parse(raw); /* V2.8 及更早明文档 */
      var parts = String(raw).split('.');
      if (parts.length !== 3 || parts[0] !== 'CHB2') return null;
      var salt = oldSalt();
      var bin = atob(parts[2]);
      var enc = '';
      for (var i = 0; i < bin.length; i++) {
        enc += String.fromCharCode(bin.charCodeAt(i) ^ salt.charCodeAt(i % salt.length));
      }
      var jsonStr = decodeURIComponent(enc);
      if (signOld(jsonStr) !== parts[1]) return null; /* 验签失败不迁移 */
      return JSON.parse(jsonStr);
    } catch (e) { return null; }
  }

  function num(v, dflt) {
    var n = Number(v);
    return isFinite(n) ? n : (dflt || 0);
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ---- V3.1.3 字段 -> V4.1 字段无损映射 ---- */
  var GLOVE_MAP = { wrap_1: 'g_basic', glove_2: 'g_pro', glove_3: 'g_gold', glove_4: 'g_king' };
  var GUARD_MAP = { guard_1: 'a_pro', guard_2: 'a_gold' };

  function mapOldToV4(old) {
    if (!old || typeof old !== 'object') return null;
    var team = Array.isArray(old.teamSlots) ? old.teamSlots : [];
    var hero = null;
    for (var i = 0; i < team.length; i++) {
      if (team[i] && team[i].isProtagonist && !team[i].retired) { hero = team[i]; break; }
    }
    if (!hero) hero = team[clamp(Math.floor(num(old.activeIdx, 0)), 0, Math.max(0, team.length - 1))] || {};
    var career = (hero && hero.career) || {};

    /* 主线进度：cleared 从第 1 场起连续通关数；无 cleared 时退回 unlockedMatch-1 */
    var cleared = (old.cleared && typeof old.cleared === 'object') ? old.cleared : {};
    var mainlineIdx = 0;
    while (mainlineIdx < 18 && cleared[mainlineIdx + 1]) mainlineIdx += 1;
    if (mainlineIdx === 0 && num(old.unlockedMatch, 1) > 1) {
      mainlineIdx = clamp(Math.floor(num(old.unlockedMatch, 1)) - 1, 0, 18);
    }

    /* 装备：ownedEquip/equipped 旧 id 按档位映射 V4 拳套/护具 */
    var ownedGloves = ['g_basic'];
    var ownedGuards = ['a_basic'];
    var owned = Array.isArray(old.ownedEquip) ? old.ownedEquip : [];
    for (var j = 0; j < owned.length; j++) {
      if (GLOVE_MAP[owned[j]] && ownedGloves.indexOf(GLOVE_MAP[owned[j]]) < 0) ownedGloves.push(GLOVE_MAP[owned[j]]);
      if (GUARD_MAP[owned[j]] && ownedGuards.indexOf(GUARD_MAP[owned[j]]) < 0) ownedGuards.push(GUARD_MAP[owned[j]]);
    }
    var eq = (old.equipped && typeof old.equipped === 'object') ? old.equipped : {};
    var equippedGlove = GLOVE_MAP[eq.glove] || ownedGloves[ownedGloves.length - 1];
    var equippedGuard = GUARD_MAP[eq.guard] || ownedGuards[ownedGuards.length - 1];

    /* 设施：旧 5 区 0-3 阶 -> V4 四设施 1-10 级（+1 起步） */
    var fac = (old.facilities && typeof old.facilities === 'object') ? old.facilities : {};
    var facilities = {
      ring: clamp(1 + Math.floor(num(fac.bag, 0)), 1, 10),
      rehab: clamp(1 + Math.floor(num(fac.recovery, 0)), 1, 10),
      camp: clamp(1 + Math.max(Math.floor(num(fac.cardio, 0)), Math.floor(num(fac.speed, 0)), Math.floor(num(fac.tactic, 0))), 1, 10),
      biz: clamp(Math.floor(num(old.gymLevel, 1)), 1, 10)
    };

    return {
      saveVersion: 5,
      migratedFrom: 'v313',
      generation: 1,
      week: Math.max(1, Math.floor(num(old.week, 1))),
      gold: Math.max(0, Math.floor(num(old.gold, 0))),
      soul: Math.max(0, Math.floor(num(old.soul, 0))),
      influence: Math.max(0, Math.floor(num(old.influence, 0))),
      wins: Math.max(0, Math.floor(num(old.wins, num(career.wins, num(hero.wins, 0))))),
      losses: Math.max(0, Math.floor(num(old.losses, num(career.losses, num(hero.losses, 0))))),
      koCount: Math.max(0, Math.floor(num(career.kos, num(hero.kos, 0)))),
      defenses: Math.max(0, Math.floor(num(old.defenseWins, 0))),
      mainlineIdx: mainlineIdx,
      hallUnlocked: mainlineIdx >= 18,
      endlessRank: 1,
      bestEndless: 0,
      belts: mainlineIdx >= 18 ? ['wc_light'] : [],
      conqueredDistricts: [],
      achievements: [],
      weeklyCupWins: 0,
      fighter: {
        name: String(hero.name || '初代黑金·阿天'),
        age: clamp(Math.floor(num(hero.age, 20)), 18, 38),
        fatigue: clamp(Math.floor(num(hero.fatigue, 0)), 0, 100),
        traitId: 'tr_clutch',
        str: Math.max(8, Math.floor(num(hero.str, 14))),
        sta: Math.max(8, Math.floor(num(hero.end, 14))),
        spd: Math.max(8, Math.floor(num(hero.spd, 14))),
        tec: Math.max(8, Math.floor(num(hero.tec, 14))),
        iq: Math.max(8, Math.floor(num(hero.iq, 14)))
      },
      equippedGlove: equippedGlove,
      equippedGuard: equippedGuard,
      ownedGloves: ownedGloves,
      ownedGuards: ownedGuards,
      gloveReforge: '',
      guardReforge: '',
      manualLevels: { m_hook: 1, m_jab: 1 },
      equippedManuals: ['m_hook', 'm_jab'],
      inheritedManual: '',
      facilities: facilities,
      monuments: []
      /* disciples 不写：保留 V4 默认青年梯队，避免空数组覆盖 */
    };
  }

  function loadSave(onDone) {
    var done = function (v) { if (typeof onDone === 'function') onDone(v); };
    if (typeof dy !== 'undefined' && dy && typeof dy.loadArchive === 'function') {
      try {
        Promise.resolve(dy.loadArchive()).then(function (res) {
          statusText = '云存档已同步';
          done(unpackArchive(res));
        }).catch(function () { done(null); });
      } catch (e) { done(null); }
      return;
    }
    /* 1) 新键优先 */
    var rawNew = lsGet(NEW_KEY) || memSnapshot;
    if (rawNew) {
      var parsed = unpackArchive(rawNew);
      if (parsed) { statusText = '网页存档已续档'; done(parsed); return; }
    }
    /* 2) 首次无新键：迁移 V3.1.3 老档（旧键只读保留） */
    var old = decodeOldSave(lsGet(OLD_KEY));
    if (old) {
      var mapped = mapOldToV4(old);
      if (mapped) {
        memSnapshot = JSON.stringify(mapped);
        lsSet(NEW_KEY, memSnapshot);
        statusText = '老档已迁移继承';
        done(mapped);
        return;
      }
    }
    statusText = '新档开始';
    done(null);
  }

  function writeSave(obj) {
    var text = '';
    try { text = JSON.stringify(obj); } catch (e) { return; }
    memSnapshot = text;
    if (lsSet(NEW_KEY, text)) statusText = '网页存档已保存';
    if (typeof dy !== 'undefined' && dy && typeof dy.saveArchive === 'function') {
      try {
        Promise.resolve(dy.saveArchive(text)).then(function () {
          statusText = '云存档已保存';
        }).catch(function () {});
      } catch (e) {}
    }
  }

  function showRewardedAd(sceneTag, onReward) {
    if (!ENABLE_ADS) {
      if (typeof onReward === 'function') onReward(false);
      return;
    }
    if (typeof onReward === 'function') onReward(false);
  }

  global.BGPlatform = {
    ENABLE_ADS: ENABLE_ADS,
    reportFirstSceneReady: reportFirstSceneReady,
    loadSave: loadSave,
    writeSave: writeSave,
    showRewardedAd: showRewardedAd,
    getStatus: function () { return statusText; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
