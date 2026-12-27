/*
 * 从 DSH 插件生成独立版 UI 模块。
 * 用法：node scripts/gen-clock.cjs
 * 源文件：../study-clock/client.js（DSH 插件）
 * 产物：src/clock.js
 */
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const SRC = path.resolve(HERE, '../../study-clock/client.js');
const OUT = path.resolve(HERE, '../src/clock.js');

if (!fs.existsSync(SRC)) {
  console.error('找不到插件源文件：' + SRC);
  process.exit(1);
}

const source = fs.readFileSync(SRC, 'utf8');

const bodyStart = source.indexOf('    const { useEffect, useRef, useState } = React;');
if (bodyStart < 0) {
  console.error('源文件结构变了：找不到组件体起始位置');
  process.exit(1);
}

const tailMarker = "    return {\n      name: '@local/study-clock',";
const tailStart = source.indexOf(tailMarker);
if (tailStart < 0) {
  console.error('源文件结构变了：找不到 apply 结尾标记');
  process.exit(1);
}

let body = source.slice(bodyStart, tailStart);
body = body.replace('    const { useEffect, useRef, useState } = React;\n', '');
body = body.replace(/\s+$/, '');

// 字体替换：Android 上没有 Bahnschrift / Segoe UI，改用自带的 OFL 字体（见 src/app.css）
// 用 split/join 做全局替换（replace 只会换第一处）
body = body
  .split("'Bahnschrift', 'DIN Alternate', 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif")
  .join("'SC Barlow Condensed', 'DIN Alternate', 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif");
body = body
  .split("'Segoe UI', 'Helvetica Neue', 'Inter', Arial, sans-serif")
  .join("'SC Inter', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif");

const header = [
  "import React from 'react';",
  '',
  '/* 由 scripts/gen-clock.cjs 从 ../study-clock/client.js 生成，不要手改。 */',
  'const h = React.createElement;',
  'const { useEffect, useRef, useState } = React;',
  '',
].join('\n');

fs.writeFileSync(OUT, header + body + '\n\nexport { apply, store, setHostExtra };\n', 'utf8');
console.log('已生成 ' + OUT);
