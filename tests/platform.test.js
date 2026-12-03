'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { CORE_FILES } = require('../scripts/build-platform');
const { directoryBytes } = require('../scripts/package-budget');

const ROOT = path.resolve(__dirname, '..');

function createMockMiniGamePlatform(name) {
  const storage = Object.create(null);
  const events = [];
  const makeCtx = () => new Proxy({
    save() {}, restore() {}, scale() {}, translate() {}, rotate() {}, setTransform() {},
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, arcTo() {}, ellipse() {}, rect() {},
    fill() {}, stroke() {}, clip() {}, fillRect() {}, strokeRect() {}, fillText() {}, strokeText() {},
    drawImage() {}, setLineDash() {},
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createPattern: () => ({})
  }, {
    set(t, k, v) { t[k] = v; return true; }
  });
  return {
    name,
    events,
    getWindowInfo: () => ({ windowWidth: 390, windowHeight: 844, pixelRatio: 2 }),
    createCanvas: () => ({ width: 390, height: 844, getContext: () => makeCtx() }),
    createImage: () => {
      const img = { onload: null, onerror: null, width: 100, height: 100 };
      Object.defineProperty(img, 'src', {
        set(val) {
          this._src = val;
          setImmediate(() => { if (typeof this.onload === 'function') this.onload(); });
        },
        get() { return this._src; }
      });
      return img;
    },
    getStorageSync: (k) => (k in storage ? storage[k] : ''),
    setStorageSync: (k, v) => { storage[k] = v; },
    removeStorageSync: (k) => { delete storage[k]; },
    vibrateShort() {},
    showShareMenu() {},
    onShareAppMessage() {},
    onTouchStart() {},
    onTouchMove() {},
    onTouchEnd() {},
    onWindowResize() {},
    onHide() {},
    onShow() {},
    createInnerAudioContext: () => ({
      src: '',
      loop: false,
      volume: 1,
      paused: true,
      play() { this.paused = false; events.push({ e: 'audio_play', d: this.src }); },
      pause() { this.paused = true; },
      stop() { this.paused = true; },
      onError() {}
    }),
    reportEvent: (e, d) => events.push({ e, d }),
    reportAnalytics: (e, d) => events.push({ e, d })
  };
}

test('48-card deck invariant and core Shaanxi Huahuapai rules', () => {
  delete globalThis.LSHP;
  require(path.join(ROOT, 'src', 'env.js'));
  require(path.join(ROOT, 'src', 'cards.js'));
  require(path.join(ROOT, 'src', 'rules.js'));

  const { CARD_DEFS, TOTAL_DECK_COUNT, createShuffledDeck, evaluatePattern, canBeat } = globalThis.LSHP;
  assert.equal(TOTAL_DECK_COUNT, 48);
  assert.equal(CARD_DEFS.length, 14);
  assert.equal(createShuffledDeck().length, 48);

  const mk = (id) => ({ ...CARD_DEFS.find(c => c.id === id), uid: id + '_' + Math.random() });
  const maolv3 = evaluatePattern([mk('maolv'), mk('maolv'), mk('maolv')]);
  const baizhen = evaluatePattern([mk('meishi'), mk('changsan'), mk('bandeng')]);
  assert.equal(maolv3.type, 'SANFU');
  assert.equal(baizhen.type, 'BAIZHEN');
  const counter = canBeat(baizhen, maolv3);
  assert.equal(counter.beats, true);
  assert.equal(counter.specialCounter, '摆阵克毛驴');

  const xidui = evaluatePattern([mk('tian'), mk('hongba')]);
  const niuhu = evaluatePattern([mk('woniu'), mk('menghu')]);
  assert.equal(canBeat(xidui, niuhu).beats, true);
});

test('version parity between package.json and minigame/analytics.js', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const analytics = require(path.join(ROOT, 'minigame', 'analytics.js'));
  assert.equal(analytics.VERSION, pkg.version);
});

test('all built Mini-Game packages stay strictly under 4MB and sync core files byte-for-byte', () => {
  const targets = [
    { name: 'wechat', dir: path.join(ROOT, 'minigame') },
    { name: 'douyin', dir: path.join(ROOT, 'douyin-minigame') },
    { name: 'xiaohongshu', dir: path.join(ROOT, 'dist', 'xiaohongshu') }
  ];
  for (const t of targets) {
    assert.ok(fs.existsSync(t.dir), `Missing build output: ${t.dir}`);
    const bytes = directoryBytes(t.dir);
    assert.ok(bytes < 4 * 1024 * 1024, `${t.name} exceeds 4MB budget: ${bytes}`);
    for (const f of CORE_FILES) {
      const srcBuf = fs.readFileSync(path.join(ROOT, 'src', f));
      const dstBuf = fs.readFileSync(path.join(t.dir, 'core', f));
      assert.ok(srcBuf.equals(dstBuf), `${t.name}/core/${f} out of sync with src/${f}`);
    }
  }
});

test('WeChat / Douyin / Xiaohongshu Mini-Game runtimes boot cleanly under mock platform APIs', async () => {
  const targets = [
    { name: 'wechat', dir: path.join(ROOT, 'minigame') },
    { name: 'douyin', dir: path.join(ROOT, 'douyin-minigame') },
    { name: 'xiaohongshu', dir: path.join(ROOT, 'dist', 'xiaohongshu') }
  ];
  for (const t of targets) {
    delete globalThis.LSHP;
    const mock = createMockMiniGamePlatform(t.name);
    const runtimePath = path.join(t.dir, 'runtime.js');
    // Clear require cache for clean isolated boot
    Object.keys(require.cache).forEach(k => {
      if (k.startsWith(t.dir)) delete require.cache[k];
    });
    const { createRuntime } = require(runtimePath);
    let ticks = 0;
    const rt = createRuntime(mock, {
      request: (cb) => { if (ticks < 2) { ticks++; return setTimeout(() => cb(Date.now()), 5); } return null; },
      cancel: (id) => clearTimeout(id)
    });
    assert.equal(rt.target, t.name);
    await new Promise(r => setTimeout(r, 60));
    assert.equal(rt.LSHP.ASSETS.loaded, true, `${t.name} assets failed to load`);
    assert.equal(mock.events[0].e, 'launch');
    rt.LSHP.sfx.startBgm();
    rt.LSHP.sfx.playVoice('xianpai');
    assert.ok(mock.events.some(ev => ev.e === 'audio_play' && ev.d.includes('bgm_teahouse.mp3')), `${t.name} BGM did not start`);
    assert.ok(mock.events.some(ev => ev.e === 'audio_play' && ev.d.includes('vo_xianpai.mp3')), `${t.name} voiceover did not trigger`);
    rt.stop();
  }
});

test('studio audio assets (BGM + 6 hero voiceovers) and 9:16 promo trailer are bundled across targets', () => {
  const audioFiles = [
    'bgm_teahouse.mp3',
    'vo_jiaoxian.mp3',
    'vo_xianpai.mp3',
    'vo_baizhen.mp3',
    'vo_niuhu.mp3',
    'vo_koudi.mp3',
    'vo_shoudi.mp3'
  ];
  const dirs = [
    path.join(ROOT, 'assets', 'audio'),
    path.join(ROOT, 'minigame', 'assets', 'audio'),
    path.join(ROOT, 'douyin-minigame', 'assets', 'audio'),
    path.join(ROOT, 'dist', 'xiaohongshu', 'assets', 'audio'),
    path.join(ROOT, 'release', 'taptap-h5', 'assets', 'audio'),
    path.join(ROOT, 'release', 'web-h5', 'assets', 'audio')
  ];
  for (const d of dirs) {
    for (const f of audioFiles) {
      const fp = path.join(d, f);
      assert.ok(fs.existsSync(fp) && fs.statSync(fp).size > 5000, `Missing or empty studio audio: ${fp}`);
    }
  }
  const trailer = path.join(ROOT, 'release', 'promo', 'trailer.mp4');
  assert.ok(fs.existsSync(trailer) && fs.statSync(trailer).size > 500_000, `Missing or small trailer: ${trailer}`);
});

test('OhMyGame playtest bridge supports deterministic deck seeding and state snapshots', () => {
  delete globalThis.LSHP;
  delete globalThis.__OHMYGAME_PLAYTEST__;
  const srcDir = path.join(ROOT, 'src');
  Object.keys(require.cache).forEach(k => {
    if (k.startsWith(srcDir)) delete require.cache[k];
  });
  require(path.join(srcDir, 'env.js'));
  require(path.join(srcDir, 'cards.js'));
  require(path.join(srcDir, 'rules.js'));
  require(path.join(srcDir, 'audio.js'));
  require(path.join(srcDir, 'engine.js'));

  const bridge = globalThis.__OHMYGAME_PLAYTEST__;
  assert.ok(bridge && typeof bridge.setSeed === 'function' && typeof bridge.snapshot === 'function');
  bridge.setSeed(2026048);
  const d1 = globalThis.LSHP.createShuffledDeck().map(c => c.id);
  bridge.setSeed(2026048);
  const d2 = globalThis.LSHP.createShuffledDeck().map(c => c.id);
  assert.deepEqual(d1, d2);
  bridge.setSeed(null);

  const snap = bridge.snapshot();
  assert.equal(snap.deckTotal, 48);
  assert.equal(snap.seats.length, 3);
});

test('TapTap Mini-Game native game.js boots under tap global API and patches Canvas 2D globalAlpha restore bug', async () => {
  const vm = require('node:vm');
  const tapDir = path.join(ROOT, 'release', 'taptap-h5');
  const gameJsPath = path.join(tapDir, 'game.js');
  assert.ok(fs.existsSync(gameJsPath), 'Missing release/taptap-h5/game.js');
  assert.ok(fs.existsSync(path.join(tapDir, 'game.json')), 'Missing release/taptap-h5/game.json');
  assert.ok(fs.existsSync(path.join(tapDir, 'manifest.json')), 'Missing release/taptap-h5/manifest.json');
  assert.ok(directoryBytes(tapDir) < 4 * 1024 * 1024, 'TapTap package exceeds 4MB budget');

  let gameStarted = false;
  let capturedCtx = null;
  const mockTap = createMockMiniGamePlatform('taptap');
  mockTap.reportGameStart = () => { gameStarted = true; };
  // Intentionally simulate TapTap real-device Canvas 2D bug: native restore() does NOT restore globalAlpha or globalCompositeOperation
  mockTap.createCanvas = () => {
    const buggyCtx = new Proxy({
      globalAlpha: 1,
      globalCompositeOperation: 'source-over',
      save() {},
      restore() { /* buggy native runtime forgets to restore alpha/composite */ },
      scale() {}, translate() {}, rotate() {}, setTransform() {},
      beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, arcTo() {}, rect() {},
      fill() {}, stroke() {}, clip() {}, fillRect() {}, strokeRect() {}, fillText() {}, strokeText() {},
      drawImage() {},
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
      createPattern: () => ({})
    }, { set(t, k, v) { t[k] = v; return true; } });
    const cv = { width: 390, height: 844, getContext: () => buggyCtx };
    return cv;
  };

  let ticks = 0;
  const sandbox = {
    tap: mockTap,
    console,
    setTimeout,
    clearTimeout,
    setImmediate,
    Date,
    Math,
    Object,
    Array,
    Number,
    String,
    Boolean,
    Set,
    Map,
    Promise,
    JSON,
    RegExp,
    Error,
    requestAnimationFrame: (cb) => {
      if (ticks < 2) {
        ticks++;
        return setTimeout(() => cb(Date.now()), 5);
      }
      return 0;
    },
    cancelAnimationFrame: (id) => clearTimeout(id)
  };
  sandbox.globalThis = sandbox;
  const code = fs.readFileSync(gameJsPath, 'utf8');
  vm.runInNewContext(code, sandbox, { filename: 'taptap-game.js' });

  const rt = sandbox.__LSHP_TAPTAP_RUNTIME__;
  assert.ok(rt && rt.target === 'taptap', 'TapTap runtime did not mount TapTapAdapter');
  capturedCtx = rt.canvas.getContext('2d');
  // Verify patchCtx fixes TapTap real-device globalAlpha & globalCompositeOperation restore + ellipse polyfill
  capturedCtx.globalAlpha = 1;
  capturedCtx.globalCompositeOperation = 'source-over';
  capturedCtx.save();
  capturedCtx.globalAlpha = 0.25;
  capturedCtx.globalCompositeOperation = 'multiply';
  capturedCtx.restore();
  assert.equal(capturedCtx.globalAlpha, 1, 'patchCtx failed to restore globalAlpha');
  assert.equal(capturedCtx.globalCompositeOperation, 'source-over', 'patchCtx failed to restore globalCompositeOperation');
  assert.equal(typeof capturedCtx.ellipse, 'function', 'patchCtx failed to polyfill ctx.ellipse');

  await new Promise(r => setTimeout(r, 70));
  assert.equal(rt.LSHP.ASSETS.loaded, true, 'TapTap assets failed to load');
  assert.equal(gameStarted, true, 'TapTap runtime did not invoke reportGameStart()');
  assert.ok(mockTap.events.some(ev => ev.e === 'launch' && ev.d.platform === 'taptap'));
  rt.LSHP.sfx.startBgm();
  rt.LSHP.sfx.playVoice('niuhu');
  assert.ok(mockTap.events.some(ev => ev.e === 'audio_play' && ev.d.includes('bgm_teahouse.mp3')));
  assert.ok(mockTap.events.some(ev => ev.e === 'audio_play' && ev.d.includes('vo_niuhu.mp3')));
  rt.stop();
});

test('All 6 platform release ZIP bundles exist and are non-empty', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const zips = [
    `wechat-minigame-${pkg.version}.zip`,
    `douyin-minigame-${pkg.version}.zip`,
    `xiaohongshu-minigame-${pkg.version}.zip`,
    `taptap-h5-${pkg.version}.zip`,
    `liangshan-huahuapai-h5-${pkg.version}.zip`,
    `crazygames-h5-${pkg.version}.zip`
  ];
  for (const z of zips) {
    const zp = path.join(ROOT, 'release', z);
    assert.ok(fs.existsSync(zp), `Missing release zip: ${zp}`);
    assert.ok(fs.statSync(zp).size > 1_000_000, `Release zip suspiciously small: ${zp}`);
  }
});
