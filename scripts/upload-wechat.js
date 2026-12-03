'use strict';

/**
 * 微信小游戏 CI 密钥上传脚本（参照《喵塔叠叠乐》upload-wechat.js）
 * 使用方法：
 *   1. 在 minigame/project.config.json 中填入你的真实微信小游戏 AppID（替换 touristappid）
 *   2. npm install --no-save --package-lock=false miniprogram-ci@2.1.31
 *   3. $env:WECHAT_UPLOAD_KEY = "你的私密路径/private.<appid>.key"
 *   4. npm run upload:wechat
 */

const path = require('node:path');
const fs = require('node:fs');
const { buildTarget } = require('./build-platform');

async function main() {
  const privateKeyPath = process.env.WECHAT_UPLOAD_KEY || process.argv[2];
  if (!privateKeyPath || !fs.existsSync(privateKeyPath)) {
    throw new Error('请设置环境变量 WECHAT_UPLOAD_KEY 指向微信代码上传密钥文件路径');
  }

  let ci;
  try {
    ci = require('miniprogram-ci');
  } catch (_) {
    throw new Error('请先安装 miniprogram-ci：npm install --no-save --package-lock=false miniprogram-ci@2.1.31');
  }

  buildTarget('wechat');
  const projectPath = process.env.WECHAT_PROJECT_PATH
    ? path.resolve(process.env.WECHAT_PROJECT_PATH)
    : path.resolve(__dirname, '../minigame');

  const config = JSON.parse(fs.readFileSync(path.join(projectPath, 'project.config.json'), 'utf8'));
  if (!config.appid || config.appid === 'touristappid' || config.compileType !== 'game') {
    throw new Error('请先在 minigame/project.config.json 填入真实小游戏 appid（不能为 touristappid）');
  }

  const project = new ci.Project({
    appid: config.appid,
    type: 'miniGame',
    projectPath,
    privateKeyPath,
    ignores: ['node_modules/**/*', '**/*.key', '**/*.pem', 'project.private.config.json']
  });

  const version = process.env.WECHAT_UPLOAD_VERSION || require('../package.json').version;
  const desc = process.env.WECHAT_UPLOAD_DESC || `梁山花牌局 ${version} · 陕西48张传统花花牌（三人15张留3底）`;

  const result = await ci.upload({
    project,
    version,
    desc,
    setting: { useProjectConfig: true, codeProtect: true, minifyJS: true },
    robot: 1,
    threads: 2
  });

  console.log('UPLOAD_SUCCESS', JSON.stringify({ appid: config.appid, version, result }));
}

main().catch((err) => {
  console.error('UPLOAD_FAILED', String(err.message || err).replace(/-----BEGIN[\s\S]*?-----END[^-]*-----/g, '[REDACTED]'));
  process.exitCode = 1;
});
