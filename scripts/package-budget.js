'use strict';

const fs = require('node:fs');
const path = require('node:path');

function directoryBytes(dir, excluded = []) {
  if (!fs.existsSync(dir)) return 0;
  return fs.readdirSync(dir, { withFileTypes: true }).reduce((total, entry) => {
    if (excluded.includes(entry.name)) return total;
    const filename = path.join(dir, entry.name);
    return total + (entry.isDirectory() ? directoryBytes(filename, excluded) : fs.statSync(filename).size);
  }, 0);
}

function checkBytes(label, bytes, limit) {
  const mb = (bytes / (1024 * 1024)).toFixed(2);
  const limMb = (limit / (1024 * 1024)).toFixed(2);
  if (bytes > limit) {
    throw new Error(`${label} ${mb} MB (${bytes} B) 超过小游戏主包预算 ${limMb} MB (${limit} B)`);
  }
  console.log(`[Budget OK] ${label}: ${mb} MB / ${limMb} MB`);
}

module.exports = { directoryBytes, checkBytes };
