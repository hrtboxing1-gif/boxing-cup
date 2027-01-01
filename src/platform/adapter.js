/**
 * 《超酷黑金杯》V4.1 平台适配层（严守抖音小站全部红线）
 * - 零 localStorage / 零外链 / ENABLE_ADS = false
 * - 原生兼容 dy.loadArchive / dy.saveArchive / dy.deferFeedReady，无宿主时自动走内存会话档
 */
(function (global) {
  'use strict';

  var ENABLE_ADS = false;
  var BOOT_TS = Date.now();
  var deferredFeedReady = null;
  var firstSceneReported = false;
  var statusText = '本地测试档';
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

  function loadSave(onDone) {
    if (typeof dy === 'undefined' || !dy || typeof dy.loadArchive !== 'function') {
      var parsed = memSnapshot ? unpackArchive(memSnapshot) : null;
      if (typeof onDone === 'function') onDone(parsed);
      return;
    }
    try {
      Promise.resolve(dy.loadArchive()).then(function (res) {
        statusText = '云存档已同步';
        if (typeof onDone === 'function') onDone(unpackArchive(res));
      }).catch(function () {
        if (typeof onDone === 'function') onDone(null);
      });
    } catch (e) {
      if (typeof onDone === 'function') onDone(null);
    }
  }

  function writeSave(obj) {
    var text = '';
    try { text = JSON.stringify(obj); } catch (e) { return; }
    memSnapshot = text;
    if (typeof dy === 'undefined' || !dy || typeof dy.saveArchive !== 'function') {
      statusText = '本地进度已记录';
      return;
    }
    try {
      Promise.resolve(dy.saveArchive(text)).then(function () {
        statusText = '云存档已保存';
      }).catch(function () {});
    } catch (e) {}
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
