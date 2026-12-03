'use strict';

/**
 * 全平台统一构建脚本（参照《喵塔叠叠乐》多平台构建体系）
 * 支持目标：
 *   - wechat       -> minigame/            (微信小游戏上传包，≤4MB主包校验)
 *   - douyin       -> douyin-minigame/     (抖音小游戏上传包，≤4MB主包校验)
 *   - xiaohongshu  -> dist/xiaohongshu/    (小红书小游戏上传包，≤4MB主包校验)
 *   - taptap       -> release/taptap-h5/ + release/taptap-h5-<ver>.zip
 *   - h5           -> release/web-h5/    + release/liangshan-huahuapai-h5-<ver>.zip (itch.io / Game Jolt / CrazyGames / Poki)
 *   - all          -> 一键构建全部五大目标！
 */

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { directoryBytes, checkBytes } = require('./package-budget');

const ROOT = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const VALID_TARGETS = ['wechat', 'douyin', 'xiaohongshu', 'taptap', 'h5', 'crazygames', 'all'];
const MINIGAME_BUDGET = 4 * 1024 * 1024; // 4 MB 微信/抖音/小红书主包上限

const CORE_FILES = ['env.js', 'cards.js', 'rules.js', 'audio.js', 'assets.js', 'engine.js', 'renderer.js'];
const ADAPTER_MAP = {
  wechat: 'WechatAdapter.js',
  douyin: 'DouyinAdapter.js',
  xiaohongshu: 'XiaohongshuAdapter.js',
  taptap: 'TapTapAdapter.js'
};

function copyDirSync(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const sp = path.join(src, entry.name);
    const dp = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDirSync(sp, dp);
    else fs.copyFileSync(sp, dp);
  }
}

function zipDir(srcDir, zipPath) {
  fs.mkdirSync(path.dirname(zipPath), { recursive: true });
  if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
  execFileSync('python', [
    '-c',
    [
      'import os, sys, zipfile',
      'src, dst = sys.argv[1], sys.argv[2]',
      'with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:',
      '    for dp, _, fns in sorted(os.walk(src)):',
      '        for fn in sorted(fns):',
      '            full = os.path.join(dp, fn)',
      '            arc = os.path.relpath(full, src).replace(os.sep, "/")',
      '            zf.write(full, arc)'
    ].join('\n'),
    srcDir,
    zipPath
  ], { stdio: 'inherit' });
  const kb = (fs.statSync(zipPath).size / 1024).toFixed(1);
  console.log(`[ZIP] ${path.relative(ROOT, zipPath)} (${kb} KB)`);
}

function writePlatformFlags(platformOut, target) {
  const flags = [
    "'use strict';",
    `const __PLATFORM__ = '${target}';`,
    `const __WECHAT__ = ${target === 'wechat'};`,
    `const __DOUYIN__ = ${target === 'douyin'};`,
    `const __XIAOHONGSHU__ = ${target === 'xiaohongshu'};`,
    `const __TAPTAP__ = ${target === 'taptap'};`,
    'module.exports = { __PLATFORM__, __WECHAT__, __DOUYIN__, __XIAOHONGSHU__, __TAPTAP__ };',
    ''
  ].join('\n');
  fs.writeFileSync(path.join(platformOut, 'platform-flags.js'), flags, 'utf8');
}

function buildMiniGameTarget(target, outDir, globalApiName) {
  const preserveOpenData = target === 'wechat';
  const preserveProjectConfig = fs.existsSync(path.join(outDir, 'project.config.json'))
    ? fs.readFileSync(path.join(outDir, 'project.config.json'), 'utf8')
    : null;

  // 清空派生子目录但保留手写的 runtime.js / analytics.js / openDataContext
  for (const sub of ['core', 'platform', 'assets']) {
    fs.rmSync(path.join(outDir, sub), { recursive: true, force: true });
  }
  fs.mkdirSync(path.join(outDir, 'core'), { recursive: true });
  fs.mkdirSync(path.join(outDir, 'platform'), { recursive: true });

  // 1. 同步共享核心引擎
  for (const file of CORE_FILES) {
    fs.copyFileSync(path.join(ROOT, 'src', file), path.join(outDir, 'core', file));
  }

  // 2. 拷贝统一平台抽象 + 仅目标平台适配器（Tree-Shake）
  fs.copyFileSync(path.join(ROOT, 'platform', 'PlatformManager.js'), path.join(outDir, 'platform', 'PlatformManager.js'));
  fs.copyFileSync(path.join(ROOT, 'platform', ADAPTER_MAP[target]), path.join(outDir, 'platform', ADAPTER_MAP[target]));
  writePlatformFlags(path.join(outDir, 'platform'), target);

  // 3. 拷贝精修运行时素材与音频（仅 assets/extracted + assets/audio，不含 raw 备份）
  copyDirSync(path.join(ROOT, 'assets', 'extracted'), path.join(outDir, 'assets', 'extracted'));
  copyDirSync(path.join(ROOT, 'assets', 'audio'), path.join(outDir, 'assets', 'audio'));

  // 4. 拷贝运行时与埋点（非 wechat 目录需从 minigame/ 复制）
  if (target !== 'wechat') {
    fs.copyFileSync(path.join(ROOT, 'minigame', 'runtime.js'), path.join(outDir, 'runtime.js'));
    fs.copyFileSync(path.join(ROOT, 'minigame', 'analytics.js'), path.join(outDir, 'analytics.js'));
  }

  // 5. 生成小游戏入口 game.js
  const entryCode = [
    "'use strict';",
    "const { createRuntime } = require('./runtime');",
    `const api = typeof ${globalApiName} !== 'undefined' ? ${globalApiName} : (typeof wx !== 'undefined' ? wx : {});`,
    'createRuntime(api, {',
    '  request: (cb) => requestAnimationFrame(cb),',
    '  cancel: (id) => cancelAnimationFrame(id)',
    '});',
    ''
  ].join('\n');
  fs.writeFileSync(path.join(outDir, 'game.js'), entryCode, 'utf8');

  // 6. 覆盖平台构建模板（若用户已在本地填写真实 AppID 则自动保留！）
  copyDirSync(path.join(ROOT, 'build-templates', target), outDir);
  if (preserveProjectConfig) {
    try {
      const oldCfg = JSON.parse(preserveProjectConfig);
      const newCfgPath = path.join(outDir, 'project.config.json');
      const newCfg = JSON.parse(fs.readFileSync(newCfgPath, 'utf8'));
      if (oldCfg.appid && oldCfg.appid !== 'touristappid' && oldCfg.appid !== '') {
        newCfg.appid = oldCfg.appid;
        fs.writeFileSync(newCfgPath, JSON.stringify(newCfg, null, 2) + '\n', 'utf8');
      }
    } catch (_) {}
  }

  if (preserveOpenData && !fs.existsSync(path.join(outDir, 'openDataContext', 'index.js'))) {
    fs.mkdirSync(path.join(outDir, 'openDataContext'), { recursive: true });
    fs.writeFileSync(path.join(outDir, 'openDataContext', 'index.js'), "'use strict';\n", 'utf8');
  }

  // 7. 主包体积预算校验（≤ 4 MB）并同步输出可归档/分发 ZIP
  const bytes = directoryBytes(outDir);
  checkBytes(`${target} (${path.relative(ROOT, outDir)})`, bytes, MINIGAME_BUDGET);
  const zipPath = path.join(ROOT, 'release', `${target}-minigame-${pkg.version}.zip`);
  zipDir(outDir, zipPath);
  return { target, outDir, bytes, zipPath };
}

function buildTapTapGameJs() {
  const polyfills = `
var __g = (function() {
  if (typeof globalThis !== 'undefined') return globalThis;
  if (typeof GameGlobal !== 'undefined') return GameGlobal;
  if (typeof window !== 'undefined') return window;
  if (typeof self !== 'undefined') return self;
  return Function('return this')();
})();
try { if (typeof __g.globalThis === 'undefined') __g.globalThis = __g; } catch (_) {}
try { if (typeof __g.nativeGameInfo === 'undefined') __g.nativeGameInfo = {}; } catch (_) {}
try { if (typeof __g.nativeAppInfo === 'undefined') __g.nativeAppInfo = {}; } catch (_) {}
if (!Array.prototype.at) {
  Object.defineProperty(Array.prototype, 'at', {
    value: function(n) {
      n = Math.trunc(n) || 0;
      if (n < 0) n += this.length;
      return (n < 0 || n >= this.length) ? undefined : this[n];
    },
    configurable: true,
    writable: true
  });
}
if (!Object.fromEntries) {
  Object.fromEntries = function(iter) {
    var obj = {};
    for (var i = 0; i < iter.length; i++) obj[iter[i][0]] = iter[i][1];
    return obj;
  };
}
if (!Object.values) {
  Object.values = function(obj) {
    var out = [], keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) out.push(obj[keys[i]]);
    return out;
  };
}
if (!Object.entries) {
  Object.entries = function(obj) {
    var out = [], keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) out.push([keys[i], obj[keys[i]]]);
    return out;
  };
}
if (!Math.trunc) {
  Math.trunc = function(x) { return x < 0 ? Math.ceil(x) : Math.floor(x); };
}
if (!Number.isFinite) {
  Number.isFinite = function(x) { return typeof x === 'number' && isFinite(x); };
}
`;

  const moduleSpecs = [
    ...CORE_FILES.map(f => ({ id: `./core/${f}`, src: path.join(ROOT, 'src', f) })),
    { id: './platform/PlatformManager.js', src: path.join(ROOT, 'platform', 'PlatformManager.js') },
    { id: './platform/TapTapAdapter.js', src: path.join(ROOT, 'platform', 'TapTapAdapter.js') },
    {
      id: './platform/platform-flags.js',
      code: [
        "'use strict';",
        "const __PLATFORM__ = 'taptap';",
        'const __WECHAT__ = false;',
        'const __DOUYIN__ = false;',
        'const __XIAOHONGSHU__ = false;',
        'const __TAPTAP__ = true;',
        'module.exports = { __PLATFORM__, __WECHAT__, __DOUYIN__, __XIAOHONGSHU__, __TAPTAP__ };'
      ].join('\n')
    },
    { id: './analytics.js', src: path.join(ROOT, 'minigame', 'analytics.js') },
    { id: './runtime.js', src: path.join(ROOT, 'minigame', 'runtime.js') }
  ];

  const entries = moduleSpecs.map(spec => {
    const body = spec.code !== undefined ? spec.code : fs.readFileSync(spec.src, 'utf8');
    return `${JSON.stringify(spec.id)}: function(require, module, exports) {\n${body}\n}`;
  });

  return `'use strict';
(function() {
${polyfills}
  var modules = {
    ${entries.join(',\n    ')}
  };
  var cache = {};
  function resolvePath(fromId, req) {
    if (!req.startsWith('./') && !req.startsWith('../')) return req;
    var base = fromId.split('/').slice(0, -1);
    var parts = req.split('/');
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i];
      if (!part || part === '.') continue;
      if (part === '..') base.pop();
      else base.push(part);
    }
    var resolved = base.join('/');
    if (!resolved.endsWith('.js') && !resolved.endsWith('.json')) resolved += '.js';
    return resolved;
  }
  function load(id) {
    if (cache[id]) return cache[id].exports;
    var factory = modules[id];
    if (!factory) throw new Error('Module not found: ' + id);
    var mod = { exports: {} };
    cache[id] = mod;
    factory(function(req) { return load(resolvePath(id, req)); }, mod, mod.exports);
    return mod.exports;
  }
  function patchCtx(ctx) {
    if (!ctx || ctx.__lshpPatched) return ctx;
    try { ctx.__lshpPatched = true; } catch (_) {}
    var stateStack = [];
    if (typeof ctx.save === 'function' && typeof ctx.restore === 'function') {
      var origSave = ctx.save.bind(ctx);
      var origRestore = ctx.restore.bind(ctx);
      ctx.save = function() {
        stateStack.push({
          alpha: typeof ctx.globalAlpha === 'number' ? ctx.globalAlpha : 1,
          comp: typeof ctx.globalCompositeOperation === 'string' ? ctx.globalCompositeOperation : 'source-over'
        });
        return origSave();
      };
      ctx.restore = function() {
        var res = origRestore();
        var st = stateStack.length ? stateStack.pop() : null;
        try {
          ctx.globalAlpha = st ? st.alpha : 1;
          ctx.globalCompositeOperation = st ? st.comp : 'source-over';
        } catch (_) {}
        return res;
      };
    }
    if (typeof ctx.ellipse !== 'function') {
      ctx.ellipse = function(x, y, rx, ry, rot, sa, ea, ccw) {
        if (rx <= 0 || ry <= 0) return;
        this.save();
        this.translate(x, y);
        if (rot) this.rotate(rot);
        this.scale(rx, ry);
        this.arc(0, 0, 1, sa || 0, ea === undefined ? Math.PI * 2 : ea, Boolean(ccw));
        this.restore();
      };
    }
    if (typeof ctx.setLineDash !== 'function') {
      ctx.setLineDash = function() {};
    }
    return ctx;
  }
  function wrapPlatform(raw) {
    var mem = {};
    var facade = {};
    var forward = [
      'getWindowInfo', 'getSystemInfoSync', 'getMenuButtonBoundingClientRect',
      'showShareMenu', 'onShareAppMessage', 'onShareTimeline', 'shareAppMessage',
      'onWindowResize', 'onError', 'onUnhandledRejection', 'getRealtimeLogManager',
      'reportGameStart', 'reportPerformance', 'reportEvent', 'reportAnalytics',
      'showToast', 'showModal', 'vibrateShort', 'vibrateLong',
      'onTouchStart', 'onTouchMove', 'onTouchEnd', 'onHide', 'onShow',
      'createImage', 'createWebAudioContext', 'login', 'checkCompliance'
    ];
    for (var i = 0; i < forward.length; i++) {
      var k = forward[i];
      if (raw && typeof raw[k] === 'function') {
        facade[k] = raw[k].bind(raw);
      }
    }
    facade.createCanvas = function() {
      var cv = raw && typeof raw.createCanvas === 'function' ? raw.createCanvas() : null;
      if (cv && typeof cv.getContext === 'function' && !cv.__lshpWrapped) {
        try { cv.__lshpWrapped = true; } catch (_) {}
        var origGetCtx = cv.getContext.bind(cv);
        cv.getContext = function(type, opts) { return patchCtx(origGetCtx(type, opts)); };
      }
      return cv;
    };
    facade.getLaunchOptionsSync = function() {
      try {
        if (raw && typeof raw.getLaunchOptionsSync === 'function') return raw.getLaunchOptionsSync() || { query: {} };
      } catch (_) {}
      return { query: {} };
    };
    facade.getStorageSync = function(key) {
      try {
        if (raw && typeof raw.getStorageSync === 'function') return raw.getStorageSync(key);
      } catch (_) {}
      return Object.prototype.hasOwnProperty.call(mem, key) ? mem[key] : '';
    };
    facade.setStorageSync = function(key, val) {
      mem[key] = val;
      try {
        if (raw && typeof raw.setStorageSync === 'function') raw.setStorageSync(key, val);
      } catch (_) {}
    };
    facade.removeStorageSync = function(key) {
      delete mem[key];
      try {
        if (raw && typeof raw.removeStorageSync === 'function') raw.removeStorageSync(key);
      } catch (_) {}
    };
    if (typeof facade.onTouchStart !== 'function') facade.onTouchStart = function() {};
    if (typeof facade.onTouchMove !== 'function') facade.onTouchMove = function() {};
    if (typeof facade.onTouchEnd !== 'function') facade.onTouchEnd = function() {};
    if (typeof facade.onHide !== 'function') facade.onHide = function() {};
    if (typeof facade.onShow !== 'function') facade.onShow = function() {};
    if (typeof facade.showToast !== 'function') facade.showToast = function() {};
    if (typeof facade.showModal !== 'function') facade.showModal = function() {};
    if (typeof facade.vibrateShort !== 'function') facade.vibrateShort = function() {};
    if (raw && typeof raw.createInnerAudioContext === 'function') {
      facade.createInnerAudioContext = function() {
        var ch = raw.createInnerAudioContext();
        if (ch) {
          if (typeof ch.play !== 'function') ch.play = function() {};
          if (typeof ch.pause !== 'function') ch.pause = function() {};
          if (typeof ch.stop !== 'function') ch.stop = function() {};
          if (typeof ch.destroy !== 'function') ch.destroy = function() {};
          if (typeof ch.onError !== 'function') ch.onError = function() {};
          if (typeof ch.onEnded !== 'function') ch.onEnded = function() {};
        }
        return ch;
      };
    }
    return facade;
  }
  function startGame() {
    var raw = typeof tap !== 'undefined' ? tap
      : (typeof wx !== 'undefined' ? wx
      : (typeof tt !== 'undefined' ? tt
      : (typeof qg !== 'undefined' ? qg : __g)));
    var reqFrame = typeof requestAnimationFrame === 'function'
      ? function(cb) { return requestAnimationFrame(cb); }
      : (raw && typeof raw.requestAnimationFrame === 'function' ? raw.requestAnimationFrame.bind(raw)
      : function(cb) { return setTimeout(function() { cb(Date.now()); }, 16); });
    var cancelFrame = typeof cancelAnimationFrame === 'function'
      ? function(id) { return cancelAnimationFrame(id); }
      : (raw && typeof raw.cancelAnimationFrame === 'function' ? raw.cancelAnimationFrame.bind(raw)
      : function(id) { clearTimeout(id); });
    var runtime = load('./runtime.js');
    var handle = runtime.createRuntime(wrapPlatform(raw), { request: reqFrame, cancel: cancelFrame });
    try { __g.__LSHP_TAPTAP_RUNTIME__ = handle; } catch (_) {}
    return handle;
  }
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startGame);
  } else {
    startGame();
  }
})();
`;
}

function buildTapTapPackage(outDir, zipName) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  // 1. 生成 TapTap 原生小游戏自包含入口 game.js（内含 tap 平台桥接 + patchCtx globalAlpha 栈修复）
  fs.writeFileSync(path.join(outDir, 'game.js'), buildTapTapGameJs(), 'utf8');

  // 2. 拷贝 TapTap 构建模板 (game.json + manifest.json)
  copyDirSync(path.join(ROOT, 'build-templates', 'taptap'), outDir);

  // 3. 保留 Web H5 兼容预览入口与脚本（兼顾 Web 试玩容器）
  fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(outDir, 'index.html'));
  if (fs.existsSync(path.join(ROOT, 'privacy.html'))) {
    fs.copyFileSync(path.join(ROOT, 'privacy.html'), path.join(outDir, 'privacy.html'));
  }
  if (fs.existsSync(path.join(ROOT, 'og-cover.jpg'))) {
    fs.copyFileSync(path.join(ROOT, 'og-cover.jpg'), path.join(outDir, 'og-cover.jpg'));
  }
  copyDirSync(path.join(ROOT, 'src'), path.join(outDir, 'src'));
  fs.mkdirSync(path.join(outDir, 'platform'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'platform', 'PlatformManager.js'), path.join(outDir, 'platform', 'PlatformManager.js'));
  fs.copyFileSync(path.join(ROOT, 'platform', 'TapTapAdapter.js'), path.join(outDir, 'platform', 'TapTapAdapter.js'));

  // 4. 拷贝精修运行素材与音频（共用同一份 assets/）
  copyDirSync(path.join(ROOT, 'assets', 'extracted'), path.join(outDir, 'assets', 'extracted'));
  copyDirSync(path.join(ROOT, 'assets', 'audio'), path.join(outDir, 'assets', 'audio'));

  // 5. 体积校验（≤ 4 MB）并输出标准 ZIP
  const bytes = directoryBytes(outDir);
  checkBytes(`taptap (${path.relative(ROOT, outDir)})`, bytes, MINIGAME_BUDGET);
  const zipPath = path.join(ROOT, 'release', zipName);
  zipDir(outDir, zipPath);
  return { target: 'taptap', outDir, bytes, zipPath };
}

function buildWebPackage(target, outDir, zipName) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(outDir, 'index.html'));
  if (fs.existsSync(path.join(ROOT, 'privacy.html'))) {
    fs.copyFileSync(path.join(ROOT, 'privacy.html'), path.join(outDir, 'privacy.html'));
  }
  if (fs.existsSync(path.join(ROOT, 'og-cover.jpg'))) {
    fs.copyFileSync(path.join(ROOT, 'og-cover.jpg'), path.join(outDir, 'og-cover.jpg'));
  }
  copyDirSync(path.join(ROOT, 'src'), path.join(outDir, 'src'));
  copyDirSync(path.join(ROOT, 'assets', 'extracted'), path.join(outDir, 'assets', 'extracted'));
  copyDirSync(path.join(ROOT, 'assets', 'audio'), path.join(outDir, 'assets', 'audio'));

  // 注入对应平台适配脚本
  fs.mkdirSync(path.join(outDir, 'platform'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'platform', 'PlatformManager.js'), path.join(outDir, 'platform', 'PlatformManager.js'));

  const zipPath = path.join(ROOT, 'release', zipName);
  zipDir(outDir, zipPath);
  if (target === 'h5') {
    const omgOut = path.join(ROOT, 'out');
    fs.rmSync(omgOut, { recursive: true, force: true });
    copyDirSync(outDir, omgOut);
  }
  return { target, outDir, zipPath };
}

function buildCrazyGamesFlat(outDir, zipName) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  // 1. 扁平化拷贝 index.html（重写为同级扁平路径，适配 CrazyGames 无子目录直传要求）
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  html = html
    .replaceAll('src="src/', 'src="')
    .replaceAll('src="platform/', 'src="')
    .replaceAll('assets/extracted/', '');
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');

  // 2. 扁平化拷贝核心 JS 与平台桥接（重写素材相对前缀为扁平根目录）
  for (const file of fs.readdirSync(path.join(ROOT, 'src'))) {
    let code = fs.readFileSync(path.join(ROOT, 'src', file), 'utf8');
    if (file === 'assets.js') code = code.replaceAll('assets/extracted/', '');
    if (file === 'audio.js') code = code.replaceAll('assets/audio/', '');
    fs.writeFileSync(path.join(outDir, file), code, 'utf8');
  }
  fs.copyFileSync(path.join(ROOT, 'platform', 'PlatformManager.js'), path.join(outDir, 'PlatformManager.js'));

  // 3. 扁平化拷贝全部图片与音频素材到根目录（零文件名冲突）
  for (const dir of [path.join(ROOT, 'assets', 'extracted'), path.join(ROOT, 'assets', 'audio')]) {
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      const sp = path.join(dir, f);
      if (fs.statSync(sp).isFile()) fs.copyFileSync(sp, path.join(outDir, f));
    }
  }

  const zipPath = path.join(ROOT, 'release', zipName);
  zipDir(outDir, zipPath);
  return { target: 'crazygames', outDir, zipPath };
}

function buildTarget(target) {
  if (target === 'wechat') return buildMiniGameTarget('wechat', path.join(ROOT, 'minigame'), 'wx');
  if (target === 'douyin') return buildMiniGameTarget('douyin', path.join(ROOT, 'douyin-minigame'), 'tt');
  if (target === 'xiaohongshu') return buildMiniGameTarget('xiaohongshu', path.join(ROOT, 'dist', 'xiaohongshu'), 'xhs');
  if (target === 'taptap') return buildTapTapPackage(path.join(ROOT, 'release', 'taptap-h5'), `taptap-h5-${pkg.version}.zip`);
  if (target === 'h5') return buildWebPackage('h5', path.join(ROOT, 'release', 'web-h5'), `liangshan-huahuapai-h5-${pkg.version}.zip`);
  if (target === 'crazygames') return buildCrazyGamesFlat(path.join(ROOT, 'release', 'crazygames-h5'), `crazygames-h5-${pkg.version}.zip`);
  if (target === 'all') {
    return ['wechat', 'douyin', 'xiaohongshu', 'taptap', 'h5', 'crazygames'].map(t => buildTarget(t));
  }
  throw new Error(`Unsupported target "${target}". Expected one of: ${VALID_TARGETS.join(', ')}`);
}

if (require.main === module) {
  const arg = process.argv.slice(2).find(a => a.startsWith('--target='));
  const target = arg ? arg.split('=')[1] : 'all';
  buildTarget(target);
}

module.exports = { buildTarget, VALID_TARGETS, CORE_FILES };
