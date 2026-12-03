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
    rt.stop();
  }
});

test('TapTap and Web H5 release ZIP bundles exist and are non-empty', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  for (const z of [`taptap-h5-${pkg.version}.zip`, `liangshan-huahuapai-h5-${pkg.version}.zip`]) {
    const zp = path.join(ROOT, 'release', z);
    assert.ok(fs.existsSync(zp), `Missing release zip: ${zp}`);
    assert.ok(fs.statSync(zp).size > 1_000_000, `Release zip suspiciously small: ${zp}`);
  }
});
