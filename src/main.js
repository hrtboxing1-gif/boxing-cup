/**
 * 《超酷黑金杯》V4.1 全功能测试版主入口
 */
(function (global) {
  'use strict';

  var Plat = global.BGPlatform;
  var Engine = global.BGEngine;
  var GymScene = global.BGGymScene;
  var ArenaScene = global.BGArenaScene;
  var Panels = global.BGPanels;

  var canvas = typeof document !== 'undefined' ? document.getElementById('gameCanvas') : null;
  var ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;

  var viewW = 390, viewH = 844, dpr = 2, lastCW = 0, lastCH = 0;
  var timeNow = 0, lastTs = Date.now();
  var state = Engine.createDefaultState();
  var hitZones = [], pressedId = null, heldZone = null;

  function syncCanvasSize(force) {
    if (!canvas || !ctx) return;
    var realDpr = Math.min(3, Math.max(1, Number(global.devicePixelRatio) || 1));
    var vv = global.visualViewport;
    var rawW = Number(global.innerWidth) || 390;
    var rawH = Number(global.innerHeight) || 844;
    if (vv && vv.width > 0 && vv.height > 0) {
      if (Math.abs(vv.width - rawW) > 1) rawW = Math.max(rawW, vv.width);
      if (Math.abs(vv.height - rawH) > 1) rawH = Math.max(rawH, vv.height);
    }
    var nextW = Math.max(320, Math.round(rawW));
    var nextH = Math.max(480, Math.round(rawH));
    var targetCW = Math.round(nextW * realDpr);
    var targetCH = Math.round(nextH * realDpr);
    if (!force && Math.abs(nextW - viewW) < 2 && Math.abs(nextH - viewH) < 2 && targetCW === lastCW && targetCH === lastCH) return;
    viewW = nextW; viewH = nextH; dpr = realDpr;
    canvas.width = targetCW; canvas.height = targetCH;
    lastCW = canvas.width || targetCW; lastCH = canvas.height || targetCH;
    ctx.setTransform(lastCW / viewW, 0, 0, lastCH / viewH, 0, 0);
  }

  var actions = {
    setTab: function (tid) { state.tab = tid; },
    openMatch: function (mode) { Engine.openMatchPreview(state, mode, null); },
    openMatchExtra: function (mode, extra) { Engine.openMatchPreview(state, mode, extra); },
    startFight: function (opp) { Engine.startFight(state, opp); },
    fightAct: function (act) { Engine.playerAction(state, act); },
    pickTactic: function (tid) { Engine.pickRoundTactic(state, tid); },
    retreatFight: function () { state.fight = null; state.modal = null; Engine.showToast(state, '已主动撤出擂台', '#A89B89'); },
    exitFight: function () { state.fight = null; state.modal = null; },
    runCourse: function () { Engine.runCommercialCourse(state); },
    restRehab: function () { Engine.restRehab(state); },
    trainStat: function (sk) { Engine.trainStat(state, sk); },
    upgradeFacility: function (fid) { Engine.upgradeFacility(state, fid); },
    buyGear: function (kind, id) { Engine.buyOrEquipGear(state, kind, id); },
    reforgeGear: function (kind) { Engine.reforgeGear(state, kind); },
    manualToggle: function (id) { Engine.upgradeOrToggleManual(state, id, false); },
    manualUpgrade: function (id) { Engine.upgradeOrToggleManual(state, id, true); },
    resolveEvent: function (idx) { Engine.resolveWeeklyEvent(state, idx); },
    refreshRecruit: function () { Engine.refreshRecruitPool(state, false); },
    signDisciple: function (idx) { Engine.signDisciple(state, idx); },
    dispatchDisciples: function () { Engine.dispatchDisciples(state); },
    openRetire: function () { state.modal = { type: 'retire' }; },
    confirmRetire: function (idx, inhId) { Engine.retireAndPromote(state, idx, inhId); },
    openCipher: function () { Engine.syncCipherInputToOwn(state); state.modal = { type: 'cipher' }; },
    stepCipher: function (slotIdx, delta) { Engine.stepCipherChar(state, slotIdx, delta); },
    resetCipher: function () { Engine.syncCipherInputToOwn(state); },
    fightCipher: function () { Engine.fightByCipherInput(state); },
    openAch: function () { state.modal = { type: 'ach' }; },
    openTest: function () { state.modal = { type: 'test' }; },
    testShortcut: function (act) { Engine.runTestShortcut(state, act); },
    closeModal: function () { state.modal = null; }
  };

  function findHit(x, y) {
    for (var i = hitZones.length - 1; i >= 0; i--) {
      var r = hitZones[i].rect;
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return hitZones[i];
    }
    return null;
  }

  function handleDown(x, y) {
    var hz = findHit(x, y);
    if (!hz) return;
    pressedId = hz.id;
    heldZone = hz;
    if (hz.onHoldStart) hz.onHoldStart();
  }

  function handleUp(x, y) {
    if (heldZone) {
      if (heldZone.onHoldEnd) heldZone.onHoldEnd();
      var target = findHit(x, y);
      if (target && target.id === heldZone.id && !heldZone.onHoldStart && heldZone.onTap) heldZone.onTap();
    }
    pressedId = null;
    heldZone = null;
  }

  function bindInput() {
    if (!canvas) return;
    canvas.addEventListener('touchstart', function (ev) {
      if (ev.preventDefault) ev.preventDefault();
      var t = ev.changedTouches && ev.changedTouches[0];
      if (t) handleDown(t.clientX, t.clientY);
    }, { passive: false });
    canvas.addEventListener('touchend', function (ev) {
      if (ev.preventDefault) ev.preventDefault();
      var t = ev.changedTouches && ev.changedTouches[0];
      if (t) handleUp(t.clientX, t.clientY);
    }, { passive: false });
    canvas.addEventListener('touchcancel', function () {
      if (heldZone && heldZone.onHoldEnd) heldZone.onHoldEnd();
      pressedId = null; heldZone = null;
    }, { passive: false });

    canvas.addEventListener('mousedown', function (ev) { handleDown(ev.clientX, ev.clientY); });
    global.addEventListener('mouseup', function (ev) { handleUp(ev.clientX, ev.clientY); });

    var isTouch = (typeof global.ontouchstart !== 'undefined') || ((global.navigator && global.navigator.maxTouchPoints) > 0);
    if (!isTouch) {
      global.addEventListener('keydown', function (ev) {
        var c = ev.code || ev.key;
        if (c === 'KeyJ' || c === 'j') actions.fightAct('jab');
        else if (c === 'KeyK' || c === 'k') actions.fightAct('heavy');
        else if (c === 'KeyL' || c === 'l') actions.fightAct('guard_start');
        else if (c === 'Space' || c === ' ') actions.fightAct('slip');
      });
      global.addEventListener('keyup', function (ev) {
        var c = ev.code || ev.key;
        if (c === 'KeyL' || c === 'l') actions.fightAct('guard_end');
      });
    }
  }

  function frame() {
    var now = Date.now();
    var dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    timeNow += dt;

    syncCanvasSize(false);
    Engine.stepIdle(state, dt);

    if (ctx) {
      hitZones.length = 0;
      if (state.fight) ArenaScene.renderArena(ctx, state, viewW, viewH, hitZones, pressedId, actions, timeNow);
      else GymScene.renderGym(ctx, state, viewW, viewH, hitZones, pressedId, actions);
      if (state.modal) Panels.renderModal(ctx, state, viewW, viewH, hitZones, pressedId, actions);
    }

    Plat.reportFirstSceneReady();
    if (typeof global.requestAnimationFrame === 'function') global.requestAnimationFrame(frame);
    else setTimeout(frame, 16);
  }

  syncCanvasSize(true);
  bindInput();
  global.addEventListener('resize', function () { syncCanvasSize(true); });

  Plat.loadSave(function (saved) {
    state = Engine.migrateSave(saved);
    frame();
  });
})(typeof window !== 'undefined' ? window : globalThis);
