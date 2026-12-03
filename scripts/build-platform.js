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

function buildWebPackage(target, outDir, zipName) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(outDir, 'index.html'));
  if (fs.existsSync(path.join(ROOT, 'og-cover.jpg'))) {
    fs.copyFileSync(path.join(ROOT, 'og-cover.jpg'), path.join(outDir, 'og-cover.jpg'));
  }
  copyDirSync(path.join(ROOT, 'src'), path.join(outDir, 'src'));
  copyDirSync(path.join(ROOT, 'assets', 'extracted'), path.join(outDir, 'assets', 'extracted'));
  copyDirSync(path.join(ROOT, 'assets', 'audio'), path.join(outDir, 'assets', 'audio'));

  // 注入对应平台适配脚本
  fs.mkdirSync(path.join(outDir, 'platform'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'platform', 'PlatformManager.js'), path.join(outDir, 'platform', 'PlatformManager.js'));
  if (target === 'taptap') {
    fs.copyFileSync(path.join(ROOT, 'platform', 'TapTapAdapter.js'), path.join(outDir, 'platform', 'TapTapAdapter.js'));
    copyDirSync(path.join(ROOT, 'build-templates', 'taptap'), outDir);
  }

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
  if (target === 'taptap') return buildWebPackage('taptap', path.join(ROOT, 'release', 'taptap-h5'), `taptap-h5-${pkg.version}.zip`);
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
