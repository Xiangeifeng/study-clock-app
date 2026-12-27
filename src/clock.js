import React from 'react';

/* 由 scripts/gen-clock.cjs 从 ../study-clock/client.js 生成，不要手改。 */
const h = React.createElement;
const { useEffect, useRef, useState } = React;

    const NS = 'study-clock';
    const VERSION = '1.4.0';
    const STORAGE_KEY = 'dsh.study-clock.v1';
    const WALLPAPER_KEY = 'dsh.study-clock.wallpaper.v1';
    const HISTORY_KEY = 'dsh.study-clock.wpHistory.v1';
    const HISTORY_MAX = 4;


    /* ---------- 视频背景：IndexedDB 存 blob ---------- */
    const MEDIA_DB = 'dsh-study-clock-media';
    const MEDIA_STORE = 'media';

    function openMediaDb() {
      return new Promise(function (resolve, reject) {
        if (typeof indexedDB === 'undefined') { reject(new Error('no indexedDB')); return; }
        const request = indexedDB.open(MEDIA_DB, 1);
        request.onupgradeneeded = function () {
          const db = request.result;
          if (!db.objectStoreNames.contains(MEDIA_STORE)) db.createObjectStore(MEDIA_STORE);
        };
        request.onsuccess = function () { resolve(request.result); };
        request.onerror = function () { reject(request.error || new Error('idb open failed')); };
      });
    }

    function mediaPut(key, blob) {
      return openMediaDb().then(function (db) {
        return new Promise(function (resolve, reject) {
          const tx = db.transaction(MEDIA_STORE, 'readwrite');
          tx.objectStore(MEDIA_STORE).put(blob, key);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { reject(tx.error || new Error('idb put failed')); };
        });
      });
    }

    function mediaGet(key) {
      return openMediaDb().then(function (db) {
        return new Promise(function (resolve, reject) {
          const tx = db.transaction(MEDIA_STORE, 'readonly');
          const request = tx.objectStore(MEDIA_STORE).get(key);
          request.onsuccess = function () { resolve(request.result || null); };
          request.onerror = function () { reject(request.error || new Error('idb get failed')); };
        });
      });
    }

    function mediaDelete(key) {
      return openMediaDb().then(function (db) {
        return new Promise(function (resolve) {
          const tx = db.transaction(MEDIA_STORE, 'readwrite');
          tx.objectStore(MEDIA_STORE).delete(key);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        });
      });
    }


    function sampleToneFromCanvas(canvas) {
      try {
        const probe = document.createElement('canvas');
        probe.width = 24;
        probe.height = 24;
        const ctx = probe.getContext('2d');
        if (!ctx) return DEFAULTS.wpTone;
        ctx.drawImage(canvas, 0, 0, 24, 24);
        const pixels = ctx.getImageData(4, 5, 16, 14).data;
        let total = 0;
        let count = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          total += (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) / 255;
          count += 1;
        }
        return count > 0 ? total / count : DEFAULTS.wpTone;
      } catch (error) {
        return DEFAULTS.wpTone;
      }
    }

    /* ---------- 内置背景：几何简约风，程序化生成不占包体积 ---------- */
    const BACKDROP_PRESETS = [
      {
        id: 'aurora',
        stops: ['#08161f', '#0d2f38', '#17555c'],
        shapes: [
          { k: 'ring', x: 0.5, y: 0.44, r: 0.44, color: '#7fe3d6', a: 0.42, w: 7 },
          { k: 'ring', x: 0.5, y: 0.44, r: 0.31, color: '#7fe3d6', a: 0.28, w: 4 },
          { k: 'dot', x: 0.5, y: 0.44, r: 0.012, color: '#c9fff6', a: 0.85 },
          { k: 'line', x1: 0.16, y1: 0.72, x2: 0.84, y2: 0.72, color: '#7fe3d6', a: 0.3, w: 5 },
        ],
      },
      {
        id: 'dusk',
        stops: ['#1b1220', '#4a2436', '#8f4a3c'],
        shapes: [
          { k: 'disc', x: 0.78, y: 0.26, r: 0.3, color: '#ffb482', a: 0.16 },
          { k: 'ring', x: 0.22, y: 0.62, r: 0.26, color: '#ffd2a8', a: 0.3, w: 6 },
          { k: 'line', x1: 0.5, y1: 0.06, x2: 0.5, y2: 0.94, color: '#ffd2a8', a: 0.12, w: 3 },
        ],
      },
      {
        id: 'ink',
        stops: ['#08090b', '#101317', '#191d22'],
        shapes: [
          { k: 'disc', x: 0.74, y: 0.3, r: 0.34, color: '#2a2f36', a: 0.55 },
          { k: 'ring', x: 0.26, y: 0.7, r: 0.27, color: '#3a4048', a: 0.5, w: 6 },
          { k: 'line', x1: 0.14, y1: 0.14, x2: 0.14, y2: 0.58, color: '#4a525c', a: 0.55, w: 8 },
        ],
      },
      {
        id: 'mint',
        stops: ['#eaf7f0', '#cfe9dc', '#a9d3c1'],
        shapes: [
          { k: 'ring', x: 0.52, y: 0.44, r: 0.38, color: '#4e9a7e', a: 0.55, w: 8 },
          { k: 'disc', x: 0.52, y: 0.44, r: 0.1, color: '#3f7d68', a: 0.22 },
          { k: 'line', x1: 0.16, y1: 0.78, x2: 0.84, y2: 0.78, color: '#4e9a7e', a: 0.42, w: 5 },
        ],
      },
      {
        id: 'sakura',
        stops: ['#2a1622', '#5c2a41', '#9a4d68'],
        shapes: [
          { k: 'disc', x: 0.5, y: 0.16, r: 0.34, color: '#ffb3c9', a: 0.12 },
          { k: 'ring', x: 0.3, y: 0.66, r: 0.3, color: '#ffd3df', a: 0.34, w: 6 },
          { k: 'dot', x: 0.74, y: 0.62, r: 0.018, color: '#ffe4ec', a: 0.7 },
        ],
      },
      {
        id: 'fog',
        kind: 'field',
        stops: ['#f2f4f6', '#e9ecef', '#dfe3e7'],
        circle: '#ffffff',
        base: 0.94,
        seed: 71,
      },
      {
        id: 'charcoal',
        kind: 'field',
        stops: ['#17191c', '#1d2024', '#262b30'],
        circle: '#0b0d0f',
        base: 0.06,
        seed: 83,
      },
      {
        id: 'ocean',
        stops: ['#04121f', '#0a2c44', '#12475f'],
        shapes: [
          { k: 'ring', x: 0.5, y: 0.46, r: 0.42, color: '#4fc6e8', a: 0.26, w: 5 },
          { k: 'ring', x: 0.5, y: 0.46, r: 0.30, color: '#4fc6e8', a: 0.34, w: 4 },
          { k: 'ring', x: 0.5, y: 0.46, r: 0.18, color: '#4fc6e8', a: 0.44, w: 3 },
          { k: 'dot', x: 0.5, y: 0.46, r: 0.011, color: '#bdefff', a: 0.9 },
        ],
      },
    ];

    function makePresetWallpaper(spec) {
      try {
        const width = 1200;
        const height = 1600;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        const grad = ctx.createLinearGradient(0, 0, width * 0.55, height);
        for (let i = 0; i < spec.stops.length; i += 1) {
          grad.addColorStop(i / (spec.stops.length - 1), spec.stops[i]);
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        const unit = Math.min(width, height);

        /* field：同色系里叠清晰圆，靠明度差做出几何层次 */
        if (spec.kind === 'field') {
          let seedState = spec.seed;
          const seedRand = function () {
            seedState = (seedState * 16807) % 2147483647;
            return seedState / 2147483647;
          };
          const baseValue = Math.round((spec.base || 0.5) * 255);
          for (let i = 0; i < 70; i += 1) {
            const v = Math.max(0, Math.min(255, Math.round(baseValue + (seedRand() - 0.5) * 120)));
            const x = seedRand() * width;
            const y = seedRand() * height;
            const r = 50 + seedRand() * 240;
            ctx.globalAlpha = 0.5;
            ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        ctx.globalCompositeOperation = 'source-over';
        const shapes = spec.shapes || [];
        for (let i = 0; i < shapes.length; i += 1) {
          const shape = shapes[i];
          ctx.save();
          ctx.globalAlpha = shape.a;
          ctx.strokeStyle = shape.color;
          ctx.fillStyle = shape.color;
          if (shape.k === 'line') {
            ctx.lineWidth = shape.w;
            ctx.beginPath();
            ctx.moveTo(shape.x1 * width, shape.y1 * height);
            ctx.lineTo(shape.x2 * width, shape.y2 * height);
            ctx.stroke();
          } else if (shape.k === 'ring') {
            ctx.lineWidth = shape.w;
            ctx.beginPath();
            ctx.arc(shape.x * width, shape.y * height, shape.r * unit, 0, Math.PI * 2);
            ctx.stroke();
          } else if (shape.k === 'disc') {
            ctx.beginPath();
            ctx.arc(shape.x * width, shape.y * height, shape.r * unit, 0, Math.PI * 2);
            ctx.fill();
          } else if (shape.k === 'dot') {
            ctx.beginPath();
            ctx.arc(shape.x * width, shape.y * height, shape.r * unit, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        const data = canvas.toDataURL('image/jpeg', 0.9);

        const probe = document.createElement('canvas');
        probe.width = 24;
        probe.height = 24;
        const pctx = probe.getContext('2d');
        let tone = 0.34;
        if (pctx) {
          pctx.drawImage(canvas, 0, 0, 24, 24);
          const pixels = pctx.getImageData(4, 5, 16, 14).data;
          let total = 0;
          let count = 0;
          for (let i = 0; i < pixels.length; i += 4) {
            total += (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) / 255;
            count += 1;
          }
          if (count > 0) tone = total / count;
        }
        return { data: data, tone: tone };
      } catch (error) {
        return null;
      }
    }



    /* ------------------------------------------------------------------ i18n */

    const DICT = {
      zh: {
        'panel.title': '自习时钟',
        'mode.label': '显示模式',
        'mode.clock': '当前时间',
        'mode.countdown': '倒计时',
        'action.fullscreen': '全屏',
        'action.back': '返回',
        'screen.settings': '设置',
        'action.mini': '小窗',
        'action.exit': '退出全屏',
        'action.expand': '打开面板',
        'action.start': '开始',
        'action.pause': '暂停',
        'action.resume': '继续',
        'action.restart': '再来一次',
        'action.reset': '重置',
        'action.import': '导入',
        'action.remove': '移除',
        'action.themeBg': '跟随主题',
        'countdown.title': '倒计时',
        'countdown.endsAt': '结束于',
        'countdown.status.running': '进行中',
        'countdown.status.paused': '已暂停',
        'countdown.status.idle': '待开始',
        'countdown.status.done': '时间到',
        'label.remaining': '剩余',
        'label.idle': '未开始',
        'label.done': '时间到',
        'unit.hours': '时',
        'unit.minutes': '分',
        'unit.seconds': '秒',
        'unit.min': '分',
        'settings.title': '外观与显示',
        'settings.bg': '背景颜色',
        'settings.bgHint': '纯色背景，可随时间缓慢变化；「跟随主题」跟随系统的深色或浅色',
        'settings.wp': '壁纸',
        'settings.wpOn': '背景图',
        'settings.wpVideo': '视频背景 · 循环播放，建议配省电模式',
        'error.videoSize': '视频太大了，换一个 24MB 以内的',
        'settings.wpKeep': '已保存，关闭开关只是暂时不显示',
        'settings.wpHistory': '最近导入',
        'settings.wpHistoryHint': '点缩略图可以直接换回来',
        'action.restore': '使用这张',
        'settings.presets': '预设背景',
        'settings.presetsHint': '点一下直接换，不用导入图片',
        'preset.aurora': '极光',
        'preset.dusk': '暮色',
        'preset.ink': '墨玉',
        'preset.mint': '青瓷',
        'preset.sakura': '樱雾',
        'preset.ocean': '深海',
        'preset.fog': '雾白',
        'preset.charcoal': '炭黑',
        'settings.wpHint': '支持图片、动图和视频，也可以直接拖到上面的时钟卡片上',
        'settings.wpSet': '已导入，可调整不透明度与模糊',
        'settings.wpOpacity': '不透明度',
        'settings.wpBlur': '模糊',
        'settings.burnIn': '防烧屏',
        'settings.powerSave': '省电模式',
        'settings.powerSaveHint': '关闭翻页动画、背景漂移和壁纸模糊，降低耗电',
        'settings.burnInHint': '背景缓慢流动、时间位置轻微漂移，避免长时间静止画面留下残影',
        'settings.fsSize': '时钟字号',
        'settings.fsSizeHint': '面板和全屏共用，单位像素；滑条上限就是当前窗口能放下的最大值',
        'settings.capped': '已按窗口宽度封顶',
        'action.auto': '自动',
        'settings.effect': '渲染效果',
        'settings.effectHint': '经典是纯文字；翻页是两位一张卡，可开关翻页动画；滚动像里程表；渐隐淡入淡出；描边空心大字',
        'settings.sound': '翻页音效',
        'settings.soundHint': '数字翻动时发出机械咔哒声，只在翻页效果下生效',
        'settings.format': '时间格式',
        'settings.formatHint': '只影响时钟显示；倒计时始终是 分:秒',
        'effect.plain': '经典',
        'effect.flip': '翻页',
        'effect.roll': '滚动',
        'effect.fade': '渐隐',
        'effect.outline': '描边',
        'settings.flipStyle': '翻页动画',
        'settings.flipAnimateHint': '滑动：数字上下滑过；翻盖：卡片从中间翻开；无：直接切换',
        'flipStyle.slide': '滑动',
        'flipStyle.flap': '翻盖',
        'flipStyle.none': '无',
        'settings.hour24': '24 小时制',
        'settings.hour24Hint': '关闭后使用 12 小时制',
        'settings.date': '显示日期',
        'settings.dateHint': '在时间下方显示月日与星期',
        'settings.lunar': '农历日期',
        'settings.lunarHint': '在公历后显示农历、节气与传统节日',
        'settings.battery': '显示电量',
        'settings.batteryHint': '在日期行显示当前电池百分比',
        'hint.fullscreen': 'Esc 退出全屏，+ / − 调整字号，移动鼠标显示控件',
        'hint.resize': '拖动右下角调整小窗大小',
        'error.imageType': '请选择图片文件',
        'error.imageRead': '无法读取这张图片，换一张试试',
      },
      en: {
        'panel.title': 'Study Clock',
        'mode.label': 'Display mode',
        'mode.clock': 'Clock',
        'mode.countdown': 'Countdown',
        'action.fullscreen': 'Fullscreen',
        'action.back': 'Back',
        'screen.settings': 'Settings',
        'action.mini': 'Mini',
        'action.exit': 'Exit',
        'action.expand': 'Open panel',
        'action.start': 'Start',
        'action.pause': 'Pause',
        'action.resume': 'Resume',
        'action.restart': 'Again',
        'action.reset': 'Reset',
        'action.import': 'Import',
        'action.remove': 'Remove',
        'action.themeBg': 'Theme',
        'countdown.title': 'Countdown',
        'countdown.endsAt': 'Ends at',
        'countdown.status.running': 'Running',
        'countdown.status.paused': 'Paused',
        'countdown.status.idle': 'Ready',
        'countdown.status.done': 'Time is up',
        'label.remaining': 'left',
        'label.idle': 'Not started',
        'label.done': 'Time is up',
        'unit.hours': 'h',
        'unit.minutes': 'm',
        'unit.seconds': 's',
        'unit.min': 'min',
        'settings.title': 'Look and display',
        'settings.bg': 'Background color',
        'settings.bgHint': 'A solid color that can drift slowly; Theme follows the system light or dark background',
        'settings.wp': 'Wallpaper',
        'settings.wpOn': 'Background',
        'settings.wpVideo': 'Video background — loops, pair it with power save',
        'error.videoSize': 'Video is too large, pick one under 24MB',
        'error.videoType': 'That video format is not supported',
        'settings.wpKeep': 'Saved — turning off just hides it',
        'settings.wpHistory': 'Recent',
        'settings.wpHistoryHint': 'Tap a thumbnail to bring it back',
        'action.restore': 'Use this',
        'settings.presets': 'Presets',
        'settings.presetsHint': 'Tap to switch, no image needed',
        'preset.aurora': 'Aurora',
        'preset.dusk': 'Dusk',
        'preset.ink': 'Ink',
        'preset.mint': 'Mint',
        'preset.sakura': 'Sakura',
        'preset.ocean': 'Ocean',
        'preset.fog': 'Fog',
        'preset.charcoal': 'Charcoal',
        'settings.wpHint': 'Images, GIFs and videos — or drop a file onto the clock card above',
        'settings.wpSet': 'Imported — adjust opacity and blur',
        'settings.wpOpacity': 'Opacity',
        'settings.wpBlur': 'Blur',
        'settings.burnIn': 'Burn-in protection',
        'settings.powerSave': 'Power saving',
        'settings.powerSaveHint': 'Turns off flip animation, background drift and wallpaper blur to save power',
        'settings.burnInHint': 'The background drifts and the time nudges slightly so a still frame never stays fixed',
        'settings.fsSize': 'Clock size',
        'settings.fsSizeHint': 'Shared by the panel and fullscreen, in pixels; the slider max is what the window can fit',
        'settings.capped': 'Capped to the window width',
        'action.auto': 'Auto',
        'settings.effect': 'Render effect',
        'settings.effectHint': 'Classic is plain digits; Flip puts two digits on a card with an optional slide; Roll is an odometer; Fade cross-fades; Outline draws hollow strokes',
        'settings.sound': 'Flip sound',
        'settings.soundHint': 'A mechanical click when a digit folds; flip effect only',
        'settings.format': 'Time format',
        'settings.formatHint': 'Clock only; the countdown always shows m:ss',
        'effect.plain': 'Classic',
        'effect.flip': 'Flip',
        'effect.roll': 'Roll',
        'effect.fade': 'Fade',
        'effect.outline': 'Outline',
        'settings.flipStyle': 'Flip animation',
        'settings.flipAnimateHint': 'Slide moves digits vertically; Flap opens the card from the middle; None swaps instantly',
        'flipStyle.slide': 'Slide',
        'flipStyle.flap': 'Flap',
        'flipStyle.none': 'None',
        'settings.hour24': '24-hour clock',
        'settings.hour24Hint': 'Turn off for a 12-hour clock',
        'settings.date': 'Show date',
        'settings.dateHint': 'Show month, day and weekday below the time',
        'settings.lunar': 'Lunar date',
        'settings.lunarHint': 'Append the Chinese lunar date and solar term',
        'settings.battery': 'Battery level',
        'settings.batteryHint': 'Show the battery percentage in the date line',
        'hint.fullscreen': 'Esc leaves fullscreen, + / − resize the clock, move the pointer for controls',
        'hint.resize': 'Drag the corner to resize',
        'error.imageType': 'Please choose an image file',
        'error.imageRead': 'This image could not be read, try another one',
      },
    };

    let lang = 'zh';
    let openPanel = function () {};

    function fallbackT(key) {
      const table = DICT[lang] || DICT.zh;
      return table[key] || DICT.zh[key] || key;
    }

    function pickT(props) {
      const bound = props && typeof props.t === 'function' ? props.t : null;
      if (!bound) return fallbackT;
      return function (key) {
        try {
          const value = bound(key);
          if (typeof value === 'string' && value !== '' && value !== key) return value;
        } catch (error) {
          /* fall back to the bundled dictionary */
        }
        return fallbackT(key);
      };
    }

    function isTypingTarget(target) {
      if (!target || typeof target.tagName !== 'string') return false;
      const tag = target.tagName.toUpperCase();
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable === true;
    }

    /* ------------------------------------------------------------- formatting */

    function pad2(value) {
      return String(value).padStart(2, '0');
    }

    function splitDuration(ms) {
      const total = Math.max(0, Math.floor(ms / 1000));
      return [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60];
    }

    function formatDuration(ms) {
      const parts = splitDuration(ms);
      if (parts[0] > 0) return parts[0] + ':' + pad2(parts[1]) + ':' + pad2(parts[2]);
      return pad2(parts[1]) + ':' + pad2(parts[2]);
    }

    function formatClock(date, hour24) {
      let hours = date.getHours();
      if (!hour24) {
        hours = hours % 12;
        if (hours === 0) hours = 12;
      }
      return { main: pad2(hours) + ':' + pad2(date.getMinutes()), sec: pad2(date.getSeconds()) };
    }

    function formatHourMinute(date, hour24) {
      const parts = formatClock(date, hour24);
      return parts.main;
    }

    function clockParts(date, hour24, format) {
      const clock = formatClock(date, hour24);
      if (format === 'hms') return { main: clock.main + ':' + clock.sec, sec: '' };
      if (format === 'hm') return { main: clock.main, sec: '' };
      return { main: clock.main, sec: clock.sec };
    }

    /* Rendered width of a time string in em, from the effect's own card metrics. */
    function timeEmWidth(main, sec, effect) {
      const count = function (value) {
        const text = String(value || '');
        return {
          digits: (text.match(/[0-9]/g) || []).length,
          colons: (text.match(/:/g) || []).length,
        };
      };
      if (effect === 'pair') effect = 'flip';
      if (effect === 'flip') {
        const units = (String(main || '').split(':').filter(Boolean).length) + (sec ? String(sec).split(':').filter(Boolean).length : 0);
        return Math.max(1, units * 1.22 + Math.max(0, units - 1) * 0.1);
      }
      const card = effect === 'flip' || effect === 'apple' || effect === 'roll' || effect === 'fade';
      const head = count(main);
      const tail = count(sec);
      if (!card) {
        const digits = head.digits + tail.digits;
        const colons = head.colons + tail.colons;
        return Math.max(1, digits * 0.585 + colons * 0.33 + Math.max(0, digits + colons - 1) * 0.02);
      }
      const smallSec = (effect === 'roll' || effect === 'fade') && sec ? 0.52 : 1;
      const headWidth = head.digits * 0.62 + head.colons * 0.24 + Math.max(0, head.digits + head.colons - 1) * 0.05;
      const tailWidth = sec ? (tail.digits * 0.62 + 0.12) * smallSec : 0;
      return Math.max(1, headWidth + tailWidth);
    }

    /* 宿主可注入的能力：农历与电量（网页版由 main.js 提供，DSH 插件里留空） */
    const hostExtra = { lunar: null, battery: null, orientation: null, fullscreen: null };

/* 电量：宿主注入优先，否则用浏览器的 Battery Status API */
    /* 把字形视觉中心对到卡片中心：不同字体的行盒差异很大，必须实测 */
    function calibrateGlyphShift() {
      if (typeof document === 'undefined' || !document.createElement) return;
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext && canvas.getContext('2d');
        if (!ctx) return;
        ctx.font = "600 100px 'SC Flip', 'Bahnschrift', 'DIN Alternate', 'Arial Narrow', sans-serif";
        const metrics = ctx.measureText('0123456789');
        const inkAsc = metrics.actualBoundingBoxAscent;
        const inkDesc = metrics.actualBoundingBoxDescent;
        if (typeof inkAsc !== 'number') return;
        const fontAsc = typeof metrics.fontBoundingBoxAscent === 'number' ? metrics.fontBoundingBoxAscent : inkAsc;
        const fontDesc = typeof metrics.fontBoundingBoxDescent === 'number' ? metrics.fontBoundingBoxDescent : (inkDesc || 0);
        const halfLeading = (100 - (fontAsc + fontDesc)) / 2;
        const baseline = halfLeading + fontAsc;
        const inkCenter = baseline - (inkAsc - (inkDesc || 0)) / 2;
        const shift = (50 - inkCenter) / 100;
        if (document.documentElement && document.documentElement.style) {
          document.documentElement.style.setProperty('--sc-glyph-shift', shift.toFixed(4) + 'em');
        }
      } catch (error) {
        /* 忽略：保留 CSS 兜底 */
      }
    }
    /* ---------- 农历：宿主没注入时自己算 ---------- */
    const LUNAR_INFO = [0x4bd8,0x4ae0,0xa570,0x54d5,0xd260,0xd950,0x16554,0x56a0,0x9ad0,0x55d2,0x4ae0,0xa5b6,0xa4d0,0xd250,0x1d255,0xb540,0xd6a0,0xada2,0x95b0,0x14977,0x4970,0xa4b0,0xb4b5,0x6a50,0x6d40,0x1ab54,0x2b60,0x9570,0x52f2,0x4970,0x6566,0xd4a0,0xea50,0x16a95,0x5ad0,0x2b60,0x186e3,0x92e0,0x1c8d7,0xc950,0xd4a0,0x1d8a6,0xb550,0x56a0,0x1a5b4,0x25d0,0x92d0,0xd2b2,0xa950,0xb557,0x6ca0,0xb550,0x15355,0x4da0,0xa5b0,0x14573,0x52b0,0xa9a8,0xe950,0x6aa0,0xaea6,0xab50,0x4b60,0xaae4,0xa570,0x5260,0xf263,0xd950,0x5b57,0x56a0,0x96d0,0x4dd5,0x4ad0,0xa4d0,0xd4d4,0xd250,0xd558,0xb540,0xb6a0,0x195a6,0x95b0,0x49b0,0xa974,0xa4b0,0xb27a,0x6a50,0x6d40,0xaf46,0xab60,0x9570,0x4af5,0x4970,0x64b0,0x74a3,0xea50,0x6b58,0x5ac0,0xab60,0x96d5,0x92e0,0xc960,0xd954,0xd4a0,0xda50,0x7552,0x56a0,0xabb7,0x25d0,0x92d0,0xcab5,0xa950,0xb4a0,0xbaa4,0xad50,0x55d9,0x4ba0,0xa5b0,0x15176,0x52b0,0xa930,0x7954,0x6aa0,0xad50,0x5b52,0x4b60,0xa6e6,0xa4e0,0xd260,0xea65,0xd530,0x5aa0,0x76a3,0x96d0,0x4afb,0x4ad0,0xa4d0,0x1d0b6,0xd250,0xd520,0xdd45,0xb5a0,0x56d0,0x55b2,0x49b0,0xa577,0xa4b0,0xaa50,0x1b255,0x6d20,0xada0,0x14b63,0x9370,0x49f8,0x4970,0x64b0,0x168a6,0xea50,0x6aa0,0x1a6c4,0xaae0,0x92e0,0xd2e3,0xc960,0xd557,0xd4a0,0xda50,0x5d55,0x56a0,0xa6d0,0x55d4,0x52d0,0xa9b8,0xa950,0xb4a0,0xb6a6,0xad50,0x55a0,0xaba4,0xa5b0,0x52b0,0xb273,0x6930,0x7337,0x6aa0,0xad50,0x14b55,0x4b60,0xa570,0x54e4,0xd160,0xe968,0xd520,0xdaa0,0x16aa6,0x56d0,0x4ae0,0xa9d4,0xa2d0,0xd150,0xf252];
    const LUNAR_EPOCH = Date.UTC(1900, 0, 31); /* 农历 1900 年正月初一 */
    const LUNAR_MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
    const LUNAR_DAYS = [
      '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
      '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
      '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
    ];

    function lunarLeapMonth(info) { return info & 0xf; }
    function lunarLeapDays(info) { return lunarLeapMonth(info) ? ((info & 0x10000) ? 30 : 29) : 0; }
    function lunarMonthDays(info, month) { return (info & (0x10000 >> month)) ? 30 : 29; }
    function lunarYearDays(info) {
      let sum = 348;
      for (let bit = 0x8000; bit > 0x8; bit >>= 1) sum += (info & bit) ? 1 : 0;
      return sum + lunarLeapDays(info);
    }

    function lunarParts(date) {
      const start = Math.round(
        (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - LUNAR_EPOCH) / 86400000
      );
      if (start < 0) return null;
      let offset = start;
      let index = 0;
      while (index < LUNAR_INFO.length) {
        const days = lunarYearDays(LUNAR_INFO[index]);
        if (offset < days) break;
        offset -= days;
        index += 1;
      }
      if (index >= LUNAR_INFO.length) return null;
      const info = LUNAR_INFO[index];
      const leap = lunarLeapMonth(info);
      for (let month = 1; month <= 12; month += 1) {
        const passes = leap === month
          ? [{ month: month, isLeap: false, days: lunarMonthDays(info, month) },
             { month: month, isLeap: true, days: lunarLeapDays(info) }]
          : [{ month: month, isLeap: false, days: lunarMonthDays(info, month) }];
        for (let k = 0; k < passes.length; k += 1) {
          const pass = passes[k];
          if (offset < pass.days) {
            return {
              year: 1900 + index,
              month: pass.month,
              day: offset + 1,
              isLeap: pass.isLeap,
              monthDays: pass.days,
            };
          }
          offset -= pass.days;
        }
      }
      return null;
    }

    function lunarFestival(lunar) {
      if (lunar.isLeap) return '';
      const fixed = {
        '1-1': '春节', '1-15': '元宵', '5-5': '端午', '7-7': '七夕',
        '8-15': '中秋', '9-9': '重阳', '12-8': '腊八', '12-23': '小年',
      };
      const hit = fixed[lunar.month + '-' + lunar.day];
      if (hit) return hit;
      if (lunar.month === 12 && lunar.day === lunar.monthDays) return '除夕';
      return '';
    }

    /* 与 App 端 lunarText 一致：冬月初四 / 冬月初四 春节 */
    function lunarLabel(date) {
      const lunar = lunarParts(date);
      if (!lunar) return '';
      const text = (lunar.isLeap ? '闰' : '') + LUNAR_MONTHS[lunar.month - 1] + '月' + LUNAR_DAYS[lunar.day - 1];
      const festival = lunarFestival(lunar);
      return festival ? text + ' ' + festival : text;
    }

    let fallbackBattery = null;

    function batteryAvailable() {
      if (typeof hostExtra.battery === 'function') return true;
      if (fallbackBattery) return true;
      return typeof navigator !== 'undefined' && typeof navigator.getBattery === 'function';
    }

    function batteryText() {
      /* 宿主可能还没轮询出结果（返回空串），这时用浏览器 API 兜底 */
      if (typeof hostExtra.battery === 'function') {
        const viaHost = hostExtra.battery();
        if (viaHost) return viaHost;
      }
      if (fallbackBattery) return fallbackBattery();
      return '';
    }

    function startBatteryWatch() {
      if (typeof navigator === 'undefined' || typeof navigator.getBattery !== 'function') return;
      const read = function (battery) {
        fallbackBattery = function () {
          const pct = Math.round(battery.level * 100);
          return pct + '%' + (battery.charging ? ' ⚡' : '');
        };
      };
      try {
        navigator.getBattery().then(function (battery) {
          read(battery);
          battery.addEventListener('levelchange', function () { read(battery); });
          battery.addEventListener('chargingchange', function () { read(battery); });
        }).catch(function () { /* 没有权限或不可用，保持隐藏 */ });
      } catch (error) {
        /* 忽略 */
      }
    }

    function setHostExtra(next) {
      if (!next) return;
      if (typeof next.lunar === 'function') hostExtra.lunar = next.lunar;
      if (typeof next.battery === 'function') hostExtra.battery = next.battery;
      if (typeof next.orientation === 'function') hostExtra.orientation = next.orientation;
      if (typeof next.fullscreen === 'function') hostExtra.fullscreen = next.fullscreen;
      if (typeof next.ownDock === 'boolean') hostExtra.ownDock = next.ownDock;
    }

    function dateLine(state, date) {
      let line = formatDate(date);
      if (state.showLunar) {
        const lunar = hostExtra.lunar ? hostExtra.lunar(date) : lunarLabel(date);
        if (lunar) line += ' · ' + lunar;
      }
      return line;
    }

    /* 电量独立成一段：这样即使关掉日期和农历，电量也能单独显示 */
    function batteryPart() {
      const battery = batteryText();
      return battery;
    }

    function formatDate(date) {
      try {
        return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'zh-CN', {
          month: lang === 'en' ? 'short' : 'long',
          day: 'numeric',
          weekday: 'short',
        }).format(date);
      } catch (error) {
        return date.toLocaleDateString();
      }
    }

    /* ----------------------------------------------------------------- color */

    function hexToHsl(hex) {
      const match = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
      if (!match) return { h: 214, s: 22, l: 18 };
      const value = parseInt(match[1], 16);
      const r = ((value >> 16) & 255) / 255;
      const g = ((value >> 8) & 255) / 255;
      const b = (value & 255) / 255;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const l = (max + min) / 2;
      const d = max - min;
      let hue = 0;
      let sat = 0;
      if (d > 0) {
        sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) hue = ((g - b) / d) % 6;
        else if (max === g) hue = (b - r) / d + 2;
        else hue = (r - g) / d + 4;
        hue *= 60;
        if (hue < 0) hue += 360;
      }
      return { h: hue, s: sat * 100, l: l * 100 };
    }

    /* 判断一个 hex 颜色是不是浅色（用于切换整套控件的明暗） */
    function isLightColor(hex) {
      const hsl = hexToHsl(hex);
      return relativeLuminance(hsl.h, hsl.s, hsl.l) > 0.52;
    }

    function relativeLuminance(hue, sat, light) {      const s = sat / 100;
      const l = light / 100;
      const c = (1 - Math.abs(2 * l - 1)) * s;
      const hp = (hue % 360) / 60;
      const x = c * (1 - Math.abs((hp % 2) - 1));
      let r = 0;
      let g = 0;
      let b = 0;
      if (hp < 1) { r = c; g = x; }
      else if (hp < 2) { r = x; g = c; }
      else if (hp < 3) { g = c; b = x; }
      else if (hp < 4) { g = x; b = c; }
      else if (hp < 5) { r = x; b = c; }
      else { r = c; b = x; }
      const m = l - c / 2;
      return 0.2126 * (r + m) + 0.7152 * (g + m) + 0.0722 * (b + m);
    }

    /* ----------------------------------------------------------------- store */

    const DEFAULTS = {
      mode: 'clock',
      bg: null,
      wallpaper: null,
      wpTone: 0.32, /* 壁纸中心区域亮度，导入时计算 */
      wpOn: true, /* 背景图开关：关掉只是不显示，图片还留着 */
      wpKind: null, /* import | preset | video | gif | null */
      wpPreset: null,
      wpHistory: [], /* 最近导入，存在独立 key 里 */
      wpOpacity: 0.62,
      wpBlur: 0,
      burnIn: true,
      powerSave: false,
      hour24: true,
      showDate: true,
      showLunar: true,
      orientation: 'auto',
      showBattery: false,
      mini: false,
      miniX: null,
      miniY: null,
      miniScale: 1,
      fontPx: null,
      effect: 'plain',
      sound: false,
      format: 'hm_s',
      durationMs: 25 * 60 * 1000,
      endsAt: null,
      pausedRemaining: null,
      done: false,
      fullscreen: false,
      screen: 'clock',
      flipStyle: 'slide',
    };

    const MAX_DURATION = 99 * 3600000 + 59 * 60000 + 59000;

    function clampNumber(value, min, max, fallback) {
      const num = typeof value === 'number' ? value : Number(value);
      if (!Number.isFinite(num)) return fallback;
      return Math.min(max, Math.max(min, num));
    }

    function normalize(raw) {
      const next = Object.assign({}, DEFAULTS);
      if (!raw || typeof raw !== 'object') return next;
      next.mode = raw.mode === 'countdown' ? 'countdown' : 'clock';
      next.bg = /^#[0-9a-f]{6}$/i.test(String(raw.bg || '')) ? String(raw.bg).toLowerCase() : null;
      next.wallpaper = typeof raw.wallpaper === 'string' && /^data:image\//.test(raw.wallpaper) ? raw.wallpaper : null;
      next.wpOn = raw.wpOn === false ? false : true;
      next.wpKind = raw.wpKind === 'preset' || raw.wpKind === 'import' || raw.wpKind === 'video' || raw.wpKind === 'gif'
        ? raw.wpKind
        : null;
      next.wpPreset = typeof raw.wpPreset === 'string' ? raw.wpPreset : null;
      next.wpHistory = Array.isArray(raw.wpHistory)
        ? raw.wpHistory
          .filter(function (item) {
            return item && typeof item.data === 'string' && item.data.indexOf('data:image/') === 0;
          })
          .slice(0, HISTORY_MAX)
        : [];
      next.wpTone = typeof raw.wpTone === 'number' && isFinite(raw.wpTone)
        ? Math.min(1, Math.max(0, raw.wpTone))
        : DEFAULTS.wpTone;
      next.wpOpacity = clampNumber(raw.wpOpacity, 0.05, 1, DEFAULTS.wpOpacity);
      next.wpBlur = clampNumber(raw.wpBlur, 0, 24, DEFAULTS.wpBlur);
      next.burnIn = typeof raw.burnIn === 'boolean' ? raw.burnIn : DEFAULTS.burnIn;
      next.powerSave = raw.powerSave === true;
      next.hour24 = typeof raw.hour24 === 'boolean' ? raw.hour24 : DEFAULTS.hour24;
      next.showDate = typeof raw.showDate === 'boolean' ? raw.showDate : DEFAULTS.showDate;
      next.showLunar = typeof raw.showLunar === 'boolean' ? raw.showLunar : DEFAULTS.showLunar;
      next.orientation = 'auto';
      next.showBattery = typeof raw.showBattery === 'boolean' ? raw.showBattery : DEFAULTS.showBattery;
      next.mini = raw.mini === true;
      next.miniX = Number.isFinite(Number(raw.miniX)) ? Number(raw.miniX) : null;
      next.miniY = Number.isFinite(Number(raw.miniY)) ? Number(raw.miniY) : null;
      next.miniScale = clampNumber(raw.miniScale, 0.4, 4, 1);
      next.fontPx = Number.isFinite(Number(raw.fontPx)) && Number(raw.fontPx) > 0
        ? Math.round(clampNumber(raw.fontPx, 24, 600, 120))
        : null;
      // 旧版本的 apple / pair / flat 全部归到 flip
      if (raw.effect === 'apple' || raw.effect === 'pair') raw.effect = 'flip';
      if (raw.effect === 'flat') {
        raw.effect = 'flip';
        if (raw.flipAnimate === undefined) raw.flipAnimate = false;
      }
      next.effect = ['plain', 'flip', 'roll', 'fade', 'outline'].indexOf(raw.effect) >= 0 ? raw.effect : 'flip';
      next.sound = raw.sound === true;
      next.format = ['hms', 'hm_s', 'hm'].indexOf(raw.format) >= 0 ? raw.format : 'hm_s';
      next.durationMs = Math.round(clampNumber(raw.durationMs, 1000, MAX_DURATION, DEFAULTS.durationMs) / 1000) * 1000;
      const endsAt = Number(raw.endsAt);
      const paused = Number(raw.pausedRemaining);
      next.endsAt = Number.isFinite(endsAt) && endsAt > 0 ? endsAt : null;
      next.pausedRemaining = Number.isFinite(paused) && paused >= 0 ? paused : null;
      next.done = raw.done === true;
      if (next.endsAt !== null && next.endsAt <= Date.now()) {
        next.endsAt = null;
        next.pausedRemaining = 0;
        next.done = true;
      }
      if (next.pausedRemaining === null && next.endsAt === null) next.pausedRemaining = next.durationMs;
      /* 记住上次停留在哪个界面、是否全屏 */
      next.fullscreen = raw.fullscreen === true;
      next.screen = raw.screen === 'settings' ? 'settings' : 'clock';
      if (raw.flipAnimate === false && raw.flipStyle === undefined) raw.flipStyle = 'none';
      next.flipStyle = ['slide', 'flap', 'none'].indexOf(raw.flipStyle) >= 0 ? raw.flipStyle : 'slide';
      return next;
    }

    function readWallpaper() {
      try {
        const raw = window.localStorage.getItem(WALLPAPER_KEY);
        return typeof raw === 'string' && /^data:image\//.test(raw) ? raw : null;
      } catch (error) {
        return null;
      }
    }

    function readHistory() {
      try {
        const raw = window.localStorage.getItem(HISTORY_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter(function (item) {
          return item && typeof item.data === 'string' && item.data.indexOf('data:image/') === 0;
        }).slice(0, HISTORY_MAX);
      } catch (error) {
        return [];
      }
    }

    function readStorage() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return null;
        /* 老版本把壁纸塞在状态里，迁移到独立 key */
        if (typeof parsed.wallpaper === 'string' && parsed.wallpaper.indexOf('data:image/') === 0) {
          try { window.localStorage.setItem(WALLPAPER_KEY, parsed.wallpaper); } catch (error) { /* 忽略 */ }
        }
        parsed.wallpaper = readWallpaper();
        parsed.wpHistory = readHistory();
        return parsed;
      } catch (error) {
        return null;
      }
    }

    /* 壁纸只在变化时写一次，状态里不再带它 */
    let savedWallpaper = undefined;

    let savedHistory = null;

    function saveState(state) {
      try {
        const payload = Object.assign({}, state, { wallpaper: null });
        delete payload.wpHistory; /* 历史单独存，避免每次改设置都重写几百 KB */
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));

        if (state.wallpaper !== savedWallpaper) {
          savedWallpaper = state.wallpaper;
          if (state.wallpaper) {
            window.localStorage.setItem(WALLPAPER_KEY, state.wallpaper);
          } else {
            window.localStorage.removeItem(WALLPAPER_KEY);
          }
        }

        const historyJson = JSON.stringify(state.wpHistory || []);
        if (historyJson !== savedHistory) {
          savedHistory = historyJson;
          if (state.wpHistory && state.wpHistory.length) {
            window.localStorage.setItem(HISTORY_KEY, historyJson);
          } else {
            window.localStorage.removeItem(HISTORY_KEY);
          }
        }
        return true;
      } catch (error) {
        return false;
      }
    }

    function remainingMs(state, now) {
      if (state.endsAt !== null && state.endsAt !== undefined) return Math.max(0, state.endsAt - now);
      if (state.pausedRemaining !== null && state.pausedRemaining !== undefined) {
        return Math.max(0, state.pausedRemaining);
      }
      return Math.max(0, state.durationMs || 0);
    }

    let audioContext = null;
    let lastClickAt = 0;

    function ensureAudio() {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        if (!audioContext) audioContext = new Ctor();
        if (audioContext.state === 'suspended') audioContext.resume().catch(function () {});
        return audioContext;
      } catch (error) {
        return null;
      }
    }

    function chime() {
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        const start = ctx.currentTime;
        [0, 0.3, 0.6].forEach(function (offset, index) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = 880 * Math.pow(1.25, index);
          gain.gain.setValueAtTime(0.0001, start + offset);
          gain.gain.exponentialRampToValueAtTime(0.16, start + offset + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.55);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start + offset);
          osc.stop(start + offset + 0.6);
        });
      } catch (error) {
        /* audio is a nicety; never break the timer */
      }
    }

    function flipClick() {
      const now = Date.now();
      if (now - lastClickAt < 90) return;
      lastClickAt = now;
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        const length = Math.max(1, Math.floor(ctx.sampleRate * 0.022));
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i += 1) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1700;
        filter.Q.value = 1.1;
        const gain = ctx.createGain();
        gain.gain.value = 0.2;
        source.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        source.start(ctx.currentTime);
      } catch (error) {
        /* a missing click must never break the clock */
      }
    }

    function createStore() {
      let state = normalize(readStorage());
      savedWallpaper = state.wallpaper;
      savedHistory = JSON.stringify(state.wpHistory || []);
      /* 老版本导入的壁纸没有亮度数据，启动时补算一次 */
      if (state.wallpaper) {
        try {
          const probeImage = new Image();
          probeImage.onload = function () {
            try {
              const probeCanvas = document.createElement('canvas');
              probeCanvas.width = 24;
              probeCanvas.height = 24;
              const probeContext = probeCanvas.getContext('2d');
              if (!probeContext) return;
              probeContext.drawImage(probeImage, 0, 0, 24, 24);
              const pixels = probeContext.getImageData(4, 5, 16, 14).data;
              let total = 0;
              let count = 0;
              for (let i = 0; i < pixels.length; i += 4) {
                total += (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) / 255;
                count += 1;
              }
              if (count > 0) store.set({ wpTone: total / count });
            } catch (error) { /* 忽略 */ }
          };
          probeImage.src = state.wallpaper;
        } catch (error) { /* 忽略 */ }
      }
      savedWallpaper = state.wallpaper;
      /* 老版本导入的壁纸没有亮度数据，启动时补算一次 */
      if (state.wallpaper) {
        try {
          const probeImage = new Image();
          probeImage.onload = function () {
            try {
              const probeCanvas = document.createElement('canvas');
              probeCanvas.width = 24;
              probeCanvas.height = 24;
              const probeContext = probeCanvas.getContext('2d');
              if (!probeContext) return;
              probeContext.drawImage(probeImage, 0, 0, 24, 24);
              const pixels = probeContext.getImageData(4, 5, 16, 14).data;
              let total = 0;
              let count = 0;
              for (let i = 0; i < pixels.length; i += 4) {
                total += (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) / 255;
                count += 1;
              }
              if (count > 0) store.set({ wpTone: total / count });
            } catch (error) { /* 忽略 */ }
          };
          probeImage.src = state.wallpaper;
        } catch (error) { /* 忽略 */ }
      }
      const listeners = new Set();

      function notify() {
        listeners.forEach(function (listener) {
          try {
            listener();
          } catch (error) {
            /* a throwing subscriber must not stop the others */
          }
        });
      }

      function commit(next) {
        if (!next || next === state) return;
        state = next;
        saveState(state);
        notify();
      }

      const store = {
        get: function () {
          return state;
        },
        subscribe: function (listener) {
          listeners.add(listener);
          return function () {
            listeners.delete(listener);
          };
        },
        set: function (patch) {
          const next = typeof patch === 'function' ? patch(state) : Object.assign({}, state, patch);
          commit(next);
        },
        tick: function () {
          if (state.endsAt === null) return;
          if (Date.now() < state.endsAt) return;
          const next = Object.assign({}, state, { endsAt: null, pausedRemaining: 0, done: true });
          commit(next);
          chime();
        },
        start: function () {
          ensureAudio();
          const now = Date.now();
          let left = remainingMs(state, now);
          if (left <= 0) {
            if (state.durationMs <= 0) return;
            left = state.durationMs;
          }
          commit(Object.assign({}, state, {
            endsAt: now + left,
            pausedRemaining: null,
            done: false,
          }));
        },
        pause: function () {
          if (state.endsAt === null) return;
          const left = remainingMs(state, Date.now());
          commit(Object.assign({}, state, { endsAt: null, pausedRemaining: left, done: false }));
        },
        reset: function () {
          commit(Object.assign({}, state, {
            endsAt: null,
            pausedRemaining: state.durationMs,
            done: false,
          }));
        },
        setDuration: function (ms) {
          const value = Math.round(clampNumber(ms, 0, MAX_DURATION, 0) / 1000) * 1000;
          commit(Object.assign({}, state, {
            durationMs: value,
            endsAt: null,
            pausedRemaining: value,
            done: false,
          }));
        },
      };

      return store;
    }

    const store = createStore();

    const useStoreState = typeof React.useSyncExternalStore === 'function'
      ? function () {
        return React.useSyncExternalStore(store.subscribe, store.get, store.get);
      }
      : function () {
        const [value, setValue] = useState(store.get());
        useEffect(function () {
          setValue(store.get());
          return store.subscribe(function () {
            setValue(store.get());
          });
        }, []);
        return value;
      };

    function useNow(interval, enabled) {
      const [, bump] = useState(0);
      const live = enabled !== false;
      useEffect(function () {
        if (!live) return undefined;
        const id = window.setInterval(function () {
          bump(function (value) {
            return (value + 1) % 1000000;
          });
        }, interval);
        return function () {
          window.clearInterval(id);
        };
      }, [interval, live]);
      return Date.now();
    }


    /* ---------- 视频 URL：模块级单例，三个视图共用 ---------- */
    const videoStore = {
      url: null,
      loading: false,
      listeners: new Set(),
      set: function (url) {
        this.url = url;
        this.listeners.forEach(function (listener) { listener(url); });
      },
      load: function () {
        const self = this;
        if (self.loading || self.url) return;
        self.loading = true;
        mediaGet('wallpaper').then(function (blob) {
          self.loading = false;
          if (!blob) return;
          self.set(URL.createObjectURL(blob));
        }).catch(function () { self.loading = false; });
      },
      clear: function () {
        if (this.url) {
          try { URL.revokeObjectURL(this.url); } catch (error) { /* 忽略 */ }
        }
        this.set(null);
      },
    };

    function useVideoUrl() {
      const [url, setUrl] = React.useState(videoStore.url);
      React.useEffect(function () {
        videoStore.listeners.add(setUrl);
        /* 启动时的异步加载可能早于订阅，挂载后同步一次 */
        if (videoStore.url) setUrl(videoStore.url);
        else videoStore.load();
        return function () { videoStore.listeners.delete(setUrl); };
      }, []);
      return url;
    }

    /* -------------------------------------------------------------- backdrop */

    function surfaceLook(state, now, calm) {
      const seconds = now / 1000;
      const burn = state.burnIn === true && calm !== true;
      const k = burn ? 1 : 0;
      const dx = 8 * Math.sin(seconds / 97) * k;
      const dy = 7 * Math.cos(seconds / 131) * k;
      const gx = 50 + 26 * Math.sin(seconds / 83) * k;
      const gy = 44 + 22 * Math.cos(seconds / 101) * k;
      const isVideo = state.wpKind === 'video' && state.wpOn !== false;
      const hasWallpaper = !!state.wallpaper && state.wpOn !== false;

      let background = 'var(--dsw-alias-bg-base)';
      let fg = 'var(--dsw-alias-label-primary)';

      if (state.bg) {
        const hsl = hexToHsl(state.bg);
        const hue = (hsl.h + (burn ? 18 * Math.sin(seconds / 210) : 0) + 360) % 360;
        const light = Math.min(94, Math.max(3, hsl.l + (burn ? 5.5 * Math.sin(seconds / 260 + 1.1) : 0)));
        background = 'hsl(' + hue.toFixed(1) + ', ' + hsl.s.toFixed(1) + '%, ' + light.toFixed(1) + '%)';
        fg = relativeLuminance(hue, hsl.s, light) > 0.52 ? '#0d1117' : '#f4f7fb';
      }

      if (hasWallpaper) fg = '#f8fafc';

      /* 亮照片需要更重的暗纱和更强的文字阴影，暗照片则保持通透 */
      const tone = typeof state.wpTone === 'number' ? state.wpTone : DEFAULTS.wpTone;
      /* 全局只压一层薄纱，照片才像照片；对比度交给文字区域的局部暗垫 */
      const scrimOpacity = Math.min(0.46, 0.14 + tone * 0.26);
      const vignetteOpacity = Math.min(0.42, 0.1 + tone * 0.24);
      const glowOpacity = Math.min(0.72, 0.24 + tone * 0.46);
      const cardAlpha = Math.min(0.94, 0.72 + tone * 0.18);
      const textShadow = hasWallpaper
        ? '0 2px 26px rgba(0,0,0,' + (0.34 + tone * 0.22).toFixed(2) + '), 0 1px 3px rgba(0,0,0,0.38)'
        : 'none';

      const tint = burn
        ? 'radial-gradient(115% 105% at ' + gx.toFixed(1) + '% ' + gy.toFixed(1) + '%, rgba(255,255,255,0.10), rgba(255,255,255,0) 58%), radial-gradient(95% 95% at ' + (100 - gx).toFixed(1) + '% ' + (100 - gy).toFixed(1) + '%, rgba(0,0,0,0.15), rgba(0,0,0,0) 62%)'
        : 'none';

      return {
        background: background,
        fg: fg,
        card: hasWallpaper ? 'rgba(15,19,25,' + cardAlpha.toFixed(2) + ')' : (state.bg ? background : 'var(--dsw-alias-bg-base)'),
        scrimOpacity: scrimOpacity,
        vignetteOpacity: vignetteOpacity,
        glowOpacity: glowOpacity,
        textShadow: textShadow,
        isVideo: isVideo,
        wallpaperStyle: hasWallpaper ? {
          backgroundImage: 'url("' + state.wallpaper + '")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          opacity: state.wpOpacity,
          filter: state.powerSave === true ? 'none' : 'blur(' + state.wpBlur + 'px) saturate(1.05)',
          transform: state.wpBlur > 0 ? 'scale(' + (1 + state.wpBlur / 160).toFixed(3) + ')' : 'none',
        } : null,
        tintStyle: { background: tint, opacity: burn ? 1 : 0 },
        drift: burn ? 'translate3d(' + dx.toFixed(2) + 'px, ' + dy.toFixed(2) + 'px, 0)' : 'none',
      };
    }

    function Backdrop(props) {
      const look = props.look;
      const videoRef = React.useRef(null);
      const videoUrl = props.videoUrl || null;

      /* 视频：省电模式、关掉背景、切到后台时暂停，回来接着放 */
      React.useEffect(function () {
        const el = videoRef.current;
        if (!el) return undefined;
        const shouldPlay = look.isVideo && !!videoUrl && props.wpOn !== false && props.powerSave !== true;
        try {
          if (shouldPlay) {
            const started = el.play();
            if (started && typeof started.catch === 'function') started.catch(function () {});
          } else {
            el.pause();
          }
        } catch (error) { /* 忽略 */ }
        const onVisibility = function () {
          try {
            if (document.hidden) el.pause();
            else if (shouldPlay) el.play().catch(function () {});
          } catch (error) { /* 忽略 */ }
        };
        document.addEventListener('visibilitychange', onVisibility);
        return function () { document.removeEventListener('visibilitychange', onVisibility); };
      }, [look.isVideo, videoUrl, props.wpOn, props.powerSave]);

      const showLayers = !!look.wallpaperStyle || (look.isVideo && !!videoUrl);
      return h(React.Fragment, null,
        h('div', { className: 'sc-layer sc-bg', style: { background: look.background } }),
        look.wallpaperStyle ? h('div', { className: 'sc-layer sc-wp', style: look.wallpaperStyle }) : null,
        look.isVideo && videoUrl
          ? h('div', { className: 'sc-layer sc-wp' },
              h('video', {
                ref: videoRef,
                className: 'sc-wp-video',
                src: videoUrl,
                muted: true,
                loop: true,
                autoPlay: true,
                playsInline: true,
                preload: 'auto',
                disablePictureInPicture: true,
              }))
          : null,
        showLayers
          ? h('div', { className: 'sc-layer sc-scrim', style: { opacity: look.scrimOpacity } })
          : null,
        showLayers
          ? h('div', { className: 'sc-layer sc-vignette', style: { opacity: look.vignetteOpacity } })
          : null,
        showLayers
          ? h('div', { className: 'sc-layer sc-glow', style: { opacity: look.glowOpacity } })
          : null,
        h('div', { className: 'sc-layer sc-tint', style: look.tintStyle }));
    }

    /* ---------------------------------------------------------------- pieces */

    function ExpandIcon() {
      return h('svg', {
        width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, h('path', { d: 'M6 2H2v4M10 2h4v4M10 14h4v-4M6 14H2v-4' }));
    }

    function BackIcon() {
      return h('svg', {
        width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, h('path', { d: 'M15 5l-7 7 7 7' }));
    }

    function SidebarIcon(props) {
      const size = props && typeof props.size === 'number' ? props.size : 18;
      return h('svg', {
        viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true,
        style: { display: 'block' },
      },
        h('circle', {
          cx: 12, cy: 12, r: 8.1, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6,
        }),
        h('path', {
          d: 'M12 7.3V12l3.2 2.1', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6,
          strokeLinecap: 'round', strokeLinejoin: 'round',
        }),
        h('circle', { cx: 12, cy: 12, r: 1.15, fill: 'currentColor' }));
    }

    function Switch(props) {
      return h('button', {
        type: 'button',
        className: 'sc-switch',
        role: 'switch',
        'aria-checked': props.on ? 'true' : 'false',
        'data-on': props.on ? 'true' : 'false',
        'aria-label': props.label,
        onClick: props.onToggle,
      }, h('i'));
    }

    function NumberField(props) {
      const [focused, setFocused] = useState(false);
      const text = focused ? String(props.value) : pad2(props.value);
      return h('label', { className: 'sc-field' },
        h('input', {
          className: 'sc-input',
          type: 'text',
          inputMode: 'numeric',
          maxLength: 2,
          value: text,
          disabled: props.disabled,
          'aria-label': props.label,
          onFocus: function () { setFocused(true); },
          onBlur: function () { setFocused(false); },
          onChange: function (event) {
            const digits = String(event.target.value).replace(/[^0-9]/g, '').slice(0, 2);
            const value = digits === '' ? 0 : Math.min(props.max, parseInt(digits, 10));
            props.onChange(value);
          },
        }),
        h('span', { className: 'sc-field-unit' }, props.unit));
    }

    function Segmented(props) {
      const t = props.t;
      return h('div', { className: 'sc-seg', role: 'tablist', 'aria-label': t('mode.label') },
        h('button', {
          type: 'button', role: 'tab', className: 'sc-seg-btn',
          'aria-selected': props.mode === 'clock' ? 'true' : 'false',
          'data-on': props.mode === 'clock' ? 'true' : 'false',
          onClick: function () { store.set({ mode: 'clock' }); },
        }, t('mode.clock')),
        h('button', {
          type: 'button', role: 'tab', className: 'sc-seg-btn',
          'aria-selected': props.mode === 'countdown' ? 'true' : 'false',
          'data-on': props.mode === 'countdown' ? 'true' : 'false',
          onClick: function () { store.set({ mode: 'countdown' }); },
        }, t('mode.countdown')));
    }

    function Choice(props) {
      return h('div', { className: 'sc-choice', role: 'radiogroup', 'aria-label': props.label },
        props.options.map(function (option) {
          return h('button', {
            key: option.id,
            type: 'button',
            role: 'radio',
            className: 'sc-chip',
            'aria-checked': props.value === option.id ? 'true' : 'false',
            'data-on': props.value === option.id ? 'true' : 'false',
            onClick: function () { props.onChange(option.id); },
          }, option.label);
        }));
    }

    function DigitCard(props) {
      const effect = props.effect;
      const [card, setCard] = useState({ value: props.value, prev: props.value, token: 0 });
      const lastValue = useRef(props.value);

      useEffect(function () {
        if (lastValue.current === props.value) return;
        lastValue.current = props.value;
        if (effect === 'flip' || effect === 'apple') {
          if (store.get().sound === true) flipClick();
        }
        setCard(function (current) {
          return { value: props.value, prev: current.value, token: current.token + 1 };
        });
      }, [props.value, effect]);

      const animate = card.token > 0 ? 'true' : 'false';
      const token = card.token;

      if (effect === 'roll') {
        return h('span', { className: 'sc-roll' },
          h('span', { key: 'r' + token, className: 'sc-roll-track', 'data-anim': animate },
            h('i', null, card.prev),
            h('i', null, card.value)));
      }

      if (effect === 'fade') {
        return h('span', { className: 'sc-fade' },
          h('i', { key: 'p' + token, className: 'sc-fade-prev', 'data-anim': animate }, card.prev),
          h('i', { key: 'n' + token, className: 'sc-fade-next', 'data-anim': animate }, card.value));
      }

      const style = props.style === 'flap' ? 'flap' : props.style === 'none' ? 'none' : 'slide';

      // 翻盖（参考软件那种）：卡片上下两半，上半翻下来盖住
      if (style === 'flap') {
        return h('span', { className: 'sc-flip' },
          h('span', { className: 'sc-flip-face sc-flip-face-top' }, h('b', null, card.value)),
          h('span', { className: 'sc-flip-face sc-flip-face-bottom' }, h('b', null, card.prev)),
          card.token > 0 ? h('span', { key: 't' + token, className: 'sc-flip-flap sc-flip-flap-top' }, h('b', null, card.prev)) : null,
          card.token > 0 ? h('span', { key: 'b' + token, className: 'sc-flip-flap sc-flip-flap-bottom' }, h('b', null, card.value)) : null);
      }

      // 滑动（当前这种）：旧数字上滑离开、新数字从下滑入；style 为 none 时直接切换
      const animating = style === 'slide' && card.token > 0;
      return h('span', { className: 'sc-flat-card' },
        animating ? h('b', { key: 'p' + token, className: 'sc-flat-num sc-flat-prev' }, card.prev) : null,
        h('b', { key: 'n' + token, className: 'sc-flat-num sc-flat-next', 'data-anim': animating ? 'true' : 'false' }, card.value));
    }

    function DigitGroup(props) {
      const chars = Array.from(String(props.text));
      const dots = props.effect === 'flip';
      return h(React.Fragment, null, chars.map(function (char, index) {
        if (!/[0-9]/.test(char)) {
          return h('span', {
            key: index,
            className: dots ? 'sc-anim-sep sc-anim-sep-dots' : 'sc-anim-sep',
          }, dots ? [h('i', { key: 'a' }), h('i', { key: 'b' })] : char);
        }
        return h(DigitCard, { key: index, index: index, effect: props.effect, value: char });
      }));
    }

    function TimeDisplay(props) {
      const className = props.className || '';
      const style = Object.assign({ '--sc-card': props.card }, props.style || {});
      const effect = props.effect || 'plain';

      if (effect === 'flip') {
        const units = [];
        String(props.main || '').split(':').forEach(function (part) { if (part) units.push(part); });
        if (props.sec) String(props.sec).split(':').forEach(function (part) { if (part) units.push(part); });
        const flipStyle = props.flipStyle || store.get().flipStyle || 'slide';
        return h('div', { className: className + ' sc-time-anim', style: style, 'data-effect': 'flip', 'data-flip': flipStyle },
          units.map(function (unit, index) {
            return h(DigitCard, { key: index, index: index, effect: 'flip', style: flipStyle, value: unit });
          }));
      }

      if (effect === 'roll' || effect === 'fade') {
        return h('div', { className: className + ' sc-time-anim', style: style, 'data-effect': effect },
          h(DigitGroup, { effect: effect, text: props.main }),
          props.sec ? h('span', { className: 'sc-time-sec' }, h(DigitGroup, { effect: effect, text: props.sec })) : null);
      }

      return h('div', { className: className + (effect === 'outline' ? ' sc-time-outline' : ''), style: style },
        h('span', null, props.main),
        props.sec ? h('span', { className: 'sc-time-sec' }, props.sec) : null);
    }

    /* ----------------------------------------------------------------- panel */


    function DockIcon(props) {
      const p = {
        viewBox: '0 0 24 24', width: 21, height: 21, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.7,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      };
      if (props.kind === 'clock') {
        return h('svg', p, h('circle', { cx: 12, cy: 12, r: 8.3 }), h('path', { d: 'M12 7.3V12l3.1 1.9' }));
      }
      if (props.kind === 'timer') {
        return h('svg', p,
          h('circle', { cx: 12, cy: 13.4, r: 7.4 }),
          h('path', { d: 'M12 10.2v3.6' }),
          h('path', { d: 'M9.6 3.6h4.8' }));
      }
      if (props.kind === 'look') {
        return h('svg', p,
          h('circle', { cx: 12, cy: 12, r: 8.3 }),
          h('path', { d: 'M12 3.7a8.3 8.3 0 0 0 0 16.6z', fill: 'currentColor', stroke: 'none', opacity: .85 }));
      }
      return h('svg', p,
        h('path', { d: 'M4 9.2V4h5.2' }),
        h('path', { d: 'M14.8 4H20v5.2' }),
        h('path', { d: 'M20 14.8V20h-5.2' }),
        h('path', { d: 'M9.2 20H4v-5.2' }));
    }

    /* 底部图标栏：切换「时钟 / 倒计时 / 设置 / 全屏」 */
    function Dock(props) {
      /* App 端有自己的图标栏（dock.js），这里就不再重复渲染 */
      if (hostExtra.ownDock === true) return null;
      const t = props.t;
      const state = props.state;
      const items = [
        {
          kind: 'clock', label: t('mode.clock'),
          on: state.screen !== 'settings' && state.mode === 'clock',
          action: function () { store.set({ screen: 'clock', mode: 'clock' }); },
        },
        {
          kind: 'timer', label: t('mode.countdown'),
          on: state.screen !== 'settings' && state.mode === 'countdown',
          action: function () { store.set({ screen: 'clock', mode: 'countdown' }); },
        },
        {
          kind: 'look', label: t('screen.settings'),
          on: state.screen === 'settings',
          action: function () { store.set({ screen: store.get().screen === 'settings' ? 'clock' : 'settings' }); },
        },
        {
          kind: 'full', label: t('action.fullscreen'),
          on: state.fullscreen === true,
          action: function () { store.set({ fullscreen: store.get().fullscreen !== true }); },
        },
      ];
      return h('nav', { className: 'sc-dock', 'aria-label': t('mode.label') },
        h('div', { className: 'sc-dock-inner' },
          items.map(function (item) {
            return h('button', {
              key: item.kind,
              type: 'button',
              className: 'sc-dock-btn',
              'data-on': item.on ? 'true' : 'false',
              'aria-label': item.label,
              title: item.label,
              onClick: item.action,
            }, h(DockIcon, { kind: item.kind }), h('span', null, item.label));
          })));
    }

    function Panel(props) {
      const t = pickT(props);
      const state = useStoreState();
      const now = useNow(state.screen === 'settings' || state.endsAt === null ? 1000 : 250);
      const videoUrl = useVideoUrl();
      const [notice, setNotice] = useState('');
      const [previewMode, setPreviewMode] = useState(function () { return store.get().mode === 'countdown' ? 'countdown' : 'clock'; });
      const [fitScale, setFitScale] = useState(1);
      const fileRef = useRef(null);
      const surfaceRef = useRef(null);
      const panelFontRef = useRef(120);
      const [cardWidth, setCardWidth] = useState(0);

      useEffect(function () {
        const element = surfaceRef.current;
        if (!element) return undefined;
        const measure = function () { setCardWidth(element.clientWidth || 0); };
        measure();
        if (typeof ResizeObserver !== 'undefined') {
          const observer = new ResizeObserver(measure);
          observer.observe(element);
          return function () { observer.disconnect(); };
        }
        window.addEventListener('resize', measure);
        return function () { window.removeEventListener('resize', measure); };
      }, []);

      /* 字号估算可能偏小，渲染后实测宽度，溢出就把字号缩回来 */
      useEffect(function () {
        setFitScale(1);
      }, [cardWidth, state.effect, state.format, state.fontPx]);

      /* 只在相关输入变化时测一次，并且只缩小不放大，避免反复触发 */
      useEffect(function () {
        const host = surfaceRef.current;
        if (!host) return;
        const clock = host.querySelector('.sc-time');
        if (!clock) return;
        const available = Math.max(80, host.clientWidth - 14);
        const width = clock.getBoundingClientRect().width;
        if (width <= available + 1) return;
        const target = Math.max(0.3, (available / width) * 0.97);
        setFitScale(function (current) {
          const next = Math.min(current, target);
          return next < current - 0.005 ? next : current;
        });
      }, [cardWidth, state.effect, state.format, state.fontPx, state.mode, state.screen, fitScale]);

      // 屏幕方向：auto 时全屏用横屏，其余跟随设置
      useEffect(function () {
        if (!hostExtra.orientation) return;
        const wanted = state.orientation === 'auto' ? (state.fullscreen ? 'landscape' : 'auto') : state.orientation;
        hostExtra.orientation(wanted);
        if (hostExtra.fullscreen) hostExtra.fullscreen(state.fullscreen === true);
      }, [state.orientation, state.fullscreen]);

      // 时钟背景是浅色时，整页控件切成浅色（宿主可自行忽略）
      useEffect(function () {
        if (typeof document === 'undefined') return;
        const root = document.documentElement;
        if (!root || !root.classList) return;
        root.classList.toggle('sc-light-chrome', state.bg ? isLightColor(state.bg) : false);
      }, [state.bg]);

      useEffect(function () {
        if (state.fullscreen) return undefined;
        const onKey = function (event) {
          if (isTypingTarget(event.target)) return;
          const plus = event.key === '+' || event.key === '=' || event.code === 'Equal' || event.code === 'NumpadAdd';
          const minus = event.key === '-' || event.key === '_' || event.code === 'Minus' || event.code === 'NumpadSubtract';
          const zero = event.key === '0' || event.code === 'Digit0' || event.code === 'Numpad0';
          if (!plus && !minus && !zero) return;
          event.preventDefault();
          if (zero) {
            store.set({ fontPx: null });
            return;
          }
          const stored = store.get().fontPx;
          const base = stored !== null ? stored : panelFontRef.current;
          const current = Number.isFinite(base) ? Math.round(base) : 120;
          store.set({ fontPx: Math.round(clampNumber(current + (plus ? 20 : -20), 24, 600, current)) });
        };
        window.addEventListener('keydown', onKey, true);
        return function () { window.removeEventListener('keydown', onKey, true); };
      }, [state.fullscreen]);

      const remaining = remainingMs(state, now);
      const running = state.endsAt !== null;
      const done = !running && state.done === true && remaining <= 0;
      const midway = !running && !done && remaining > 0 && remaining < state.durationMs;
      const ratio = state.durationMs > 0 ? Math.min(1, Math.max(0, 1 - remaining / state.durationMs)) : 0;
      /* 省电模式或设置页：不跑防烧屏漂移 */
      const powerSave = state.powerSave === true;
      const look = surfaceLook(state, now, state.screen === 'settings' || powerSave);
      const date = new Date(now);
      // 时钟模式下预览永远是时钟；只有倒计时模式才允许在预览里切
      const viewMode = state.screen === 'settings'
        ? (state.mode == 'countdown' ? previewMode : 'clock')
        : state.mode;
      let timeMain;
      let timeSec = '';
      let subText;
      if (viewMode === 'countdown') {
        timeMain = formatDuration(remaining);
        if (done) subText = t('label.done');
        else if (running) subText = t('countdown.endsAt') + ' ' + formatHourMinute(new Date(state.endsAt), state.hour24);
        else subText = (midway ? t('countdown.status.paused') : t('label.idle')) + ' · ' + formatDuration(remaining);
      } else {
        const clock = clockParts(date, state.hour24, state.format);
        timeMain = clock.main;
        timeSec = clock.sec;
        const pieces = [];
        if (state.showDate) pieces.push(dateLine(state, date));
        if (state.showBattery) { const battery = batteryPart(); if (battery) pieces.push(battery); }
        if (done) pieces.push(t('label.done'));
        else if (running) pieces.push(t('label.remaining') + ' ' + formatDuration(remaining));
        subText = pieces.join('  ·  ');
      }

      const viewportWidth = (typeof window !== 'undefined' && Number(window.innerWidth)) || 1280;
      const cardInset = cardWidth > 0 && cardWidth < 340 ? 18 : 60;
      const available = (cardWidth > 0 ? cardWidth : Math.min(Math.max(300, viewportWidth - 360), 1040)) - cardInset;
      const emWidth = timeEmWidth(timeMain, timeSec, state.effect);
      const panelFit = Math.min(Math.max(180, available) * 0.98 / emWidth, 420);
      const panelAuto = Math.max(24, panelFit * 0.94);
      const panelFont = state.fontPx !== null ? Math.min(state.fontPx, panelFit) : panelAuto;
      const sliderMax = Math.max(60, Math.round(panelFit));
      panelFontRef.current = panelFont;

      const bigNode = h(TimeDisplay, {
        effect: state.effect,
        flipStyle: powerSave ? 'none' : undefined,
        main: timeMain,
        sec: timeSec,
        card: look.card,
        className: 'sc-time',
        style: { fontSize: (panelFont * fitScale).toFixed(1) + 'px' },
      });

      const statusText = running
        ? t('countdown.status.running')
        : done ? t('countdown.status.done') : midway ? t('countdown.status.paused') : t('countdown.status.idle');

      const primaryLabel = running
        ? t('action.pause')
        : done ? t('action.restart') : midway ? t('action.resume') : t('action.start');

      const primary = function () {
        if (running) {
          store.pause();
          return;
        }
        store.start();
        if (state.mode !== 'countdown') store.set({ mode: 'countdown' });
      };

      const parts = splitDuration(state.durationMs);
      const setPart = function (index, value) {
        const next = splitDuration(state.durationMs);
        next[index] = value;
        store.setDuration(next[0] * 3600000 + next[1] * 60000 + next[2] * 1000);
      };

      /* 视频背景：文件存 IndexedDB，避免撑爆 localStorage */
      const importVideo = function (file) {
        if (file.size > 24 * 1024 * 1024) {
          setNotice(t('error.videoSize'));
          return;
        }
        mediaPut('wallpaper', file).then(function () {
          let url = null;
          try { url = URL.createObjectURL(file); } catch (error) { url = null; }
          if (url) videoStore.set(url);
          videoStore.loading = true;
          const probe = document.createElement('video');
          probe.muted = true;
          probe.playsInline = true;
          probe.preload = 'auto';
          probe.addEventListener('loadeddata', function () {
            let tone = DEFAULTS.wpTone;
            try {
              const frame = document.createElement('canvas');
              frame.width = 120;
              frame.height = 160;
              const frameContext = frame.getContext('2d');
              if (frameContext) {
                frameContext.drawImage(probe, 0, 0, 120, 160);
                tone = sampleToneFromCanvas(frame);
              }
            } catch (error) { /* 用默认亮度 */ }
            store.set({ wallpaper: null, wpTone: tone, wpPreset: null, wpKind: 'video', wpOn: true });
            setNotice('');
          }, { once: true });
          probe.addEventListener('error', function () {
            store.set({ wallpaper: null, wpKind: 'video', wpOn: true });
            setNotice('');
          }, { once: true });
          probe.src = url || '';
          try { probe.load(); } catch (error) { /* 忽略 */ }
        }).catch(function () {
          setNotice(t('error.imageRead'));
        });
      };

      /* 动图：保留原始文件，转码会变成静图 */
      const importGif = function (file) {
        const reader = new FileReader();
        reader.onerror = function () { setNotice(t('error.imageRead')); };
        reader.onload = function () {
          const data = String(reader.result || '');
          const image = new Image();
          image.onerror = function () { setNotice(t('error.imageRead')); };
          image.onload = function () {
            let tone = DEFAULTS.wpTone;
            try {
              const frame = document.createElement('canvas');
              frame.width = 120;
              frame.height = 160;
              const frameContext = frame.getContext('2d');
              if (frameContext) {
                frameContext.drawImage(image, 0, 0, 120, 160);
                tone = sampleToneFromCanvas(frame);
              }
            } catch (error) { /* 用默认亮度 */ }
            store.set({ wallpaper: data, wpTone: tone, wpPreset: null, wpKind: 'gif', wpOn: true });
            setNotice('');
          };
          image.src = data;
        };
        reader.readAsDataURL(file);
      };

      const importImage = function (file) {
        if (!file) return;
        const kind = String(file.type || '');
        if (/^video\//.test(kind)) {
          importVideo(file);
          return;
        }
        if (!/^image\//.test(kind)) {
          setNotice(t('error.imageType'));
          return;
        }
        if ((kind === 'image/gif' || kind === 'image/webp') && file.size <= 1600000) {
          importGif(file);
          return;
        }
        const reader = new FileReader();
        reader.onerror = function () { setNotice(t('error.imageRead')); };
        reader.onload = function () {
          const image = new Image();
          image.onerror = function () { setNotice(t('error.imageRead')); };
          image.onload = function () {
            try {
              let width = image.naturalWidth || image.width;
              let height = image.naturalHeight || image.height;
              /* 壁纸是当模糊背景用的，长边 1280 足够，越小越省内存和重绘 */
              const scale = Math.min(1, 1280 / width, 1280 / height);
              width = Math.max(1, Math.round(width * scale));
              height = Math.max(1, Math.round(height * scale));
              const canvas = document.createElement('canvas');
              canvas.width = width;
              canvas.height = height;
              const context = canvas.getContext('2d');
              if (!context) {
                setNotice(t('error.imageRead'));
                return;
              }
              context.imageSmoothingQuality = 'high';
              context.drawImage(image, 0, 0, width, height);

              const MAX_CHARS = 700000; /* 约 500KB 二进制 */
              let quality = 0.82;
              let data = canvas.toDataURL('image/jpeg', quality);
              while (data.length > MAX_CHARS && quality > 0.5) {
                quality -= 0.1;
                data = canvas.toDataURL('image/jpeg', quality);
              }
              /* 还超就先缩尺寸，再降质量 */
              let shrink = 1;
              while (data.length > MAX_CHARS && shrink > 0.35) {
                shrink *= 0.8;
                const small = document.createElement('canvas');
                small.width = Math.max(1, Math.round(width * shrink));
                small.height = Math.max(1, Math.round(height * shrink));
                const smallContext = small.getContext('2d');
                if (!smallContext) break;
                smallContext.imageSmoothingQuality = 'high';
                smallContext.drawImage(canvas, 0, 0, small.width, small.height);
                data = small.toDataURL('image/jpeg', Math.max(0.6, quality));
              }
              /* 采样中心区域亮度：文字就压在这里，决定后面用多重的暗纱 */
              let tone = DEFAULTS.wpTone;
              try {
                const probe = document.createElement('canvas');
                probe.width = 24;
                probe.height = 24;
                const probeContext = probe.getContext('2d');
                if (probeContext) {
                  probeContext.drawImage(canvas, 0, 0, 24, 24);
                  const pixels = probeContext.getImageData(4, 5, 16, 14).data;
                  let total = 0;
                  let count = 0;
                  for (let i = 0; i < pixels.length; i += 4) {
                    total += (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) / 255;
                    count += 1;
                  }
                  if (count > 0) tone = total / count;
                }
              } catch (error) { /* 读不到就用默认值 */ }
              let thumb = '';
              try {
                const thumbCanvas = document.createElement('canvas');
                thumbCanvas.width = 120;
                thumbCanvas.height = 160;
                const thumbContext = thumbCanvas.getContext('2d');
                if (thumbContext) {
                  thumbContext.drawImage(canvas, 0, 0, 120, 160);
                  thumb = thumbCanvas.toDataURL('image/jpeg', 0.68);
                }
              } catch (error) { /* 缩略图失败不影响主流程 */ }

              const entry = { id: Date.now(), thumb: thumb, data: data, tone: tone };
              const previous = state.wpHistory || [];
              const history = [entry]
                .concat(previous.filter(function (item) { return item.data !== data; }))
                .slice(0, HISTORY_MAX);

              store.set({
                wallpaper: data,
                wpTone: tone,
                wpPreset: null,
                wpKind: 'import',
                wpOn: true,
                wpHistory: history,
              });
              setNotice('');
            } catch (error) {
              setNotice(t('error.imageRead'));
            }
          };
          image.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
      };

      const colors = ['#000000', '#0e1720', '#18222e', '#1d2a24', '#2a2438', '#3a2a22', '#f3eee4', '#e6edf5', '#101114'];

      const settingsRows = [];

      settingsRows.push(h('div', { className: 'sc-row', key: 'bg' },
        h('div', { className: 'sc-row-label' },
          h('div', { className: 'sc-row-name' }, t('settings.bg')),
          h('div', { className: 'sc-row-hint' }, t('settings.bgHint'))),
        h('div', { className: 'sc-ctrl' },
          h('div', { className: 'sc-swatches' },
            colors.map(function (color) {
              return h('button', {
                key: color,
                type: 'button',
                className: 'sc-swatch',
                style: { background: color },
                title: color,
                'aria-label': color,
                'data-on': state.bg === color ? 'true' : 'false',
                onClick: function () { store.set({ bg: color }); },
              });
            })),
          h('label', { className: 'sc-color', title: t('settings.bg') },
            h('input', {
              type: 'color',
              value: state.bg || '#18222e',
              'aria-label': t('settings.bg'),
              onChange: function (event) { store.set({ bg: event.target.value }); },
            })),
          h('button', {
            type: 'button',
            className: 'sc-btn',
            disabled: !state.bg,
            onClick: function () { store.set({ bg: null }); },
          }, t('action.themeBg')))));

      /* 背景图：开关 + 导入 / 移除 */
      settingsRows.push(h('div', { className: 'sc-row', key: 'wp' },
        h('div', { className: 'sc-row-label' },
          h('div', { className: 'sc-row-name' }, t('settings.wpOn')),
          h('div', { className: 'sc-row-hint' }, state.wpKind === 'video'
            ? t('settings.wpVideo')
            : (state.wallpaper ? t('settings.wpKeep') : t('settings.wpHint')))),
        h('div', { className: 'sc-ctrl' },
          h(Switch, {
            on: state.wpOn !== false,
            label: t('settings.wpOn'),
            onToggle: function () { store.set({ wpOn: !(state.wpOn !== false) }); },
          }),
          h('button', {
            type: 'button',
            className: 'sc-btn',
            onClick: function () { if (fileRef.current) fileRef.current.click(); },
          }, t('action.import')),
          (state.wallpaper || state.wpKind === 'video') ? h('button', {
            type: 'button',
            className: 'sc-btn',
            onClick: function () {
              videoStore.clear();
              mediaDelete('wallpaper').catch(function () {});
              store.set({ wallpaper: null, wpKind: null, wpPreset: null, wpTone: DEFAULTS.wpTone });
            },
          }, t('action.remove')) : null)));

      const applyPreset = function (spec) {
        const built = makePresetWallpaper(spec);
        if (!built) {
          setNotice(t('error.imageRead'));
          return;
        }
        store.set({
          wallpaper: built.data,
          wpTone: built.tone,
          wpPreset: spec.id,
          wpKind: 'preset',
          wpOn: true,
        });
        setNotice('');
      };

      /* 预设：紧凑网格，自动换行 */
      settingsRows.push(h('div', { className: 'sc-wp-block', key: 'presets' },
        h('div', { className: 'sc-wp-title' }, t('settings.presets')),
        h('div', { className: 'sc-wp-grid' },
          BACKDROP_PRESETS.map(function (spec) {
            return h('button', {
              key: spec.id,
              type: 'button',
              title: t('preset.' + spec.id),
              'aria-label': t('preset.' + spec.id),
              className: 'sc-wp-chip' + (state.wpPreset === spec.id && state.wallpaper ? ' is-on' : ''),
              style: { background: 'linear-gradient(135deg, ' + spec.stops.join(', ') + ')' },
              onClick: function () { applyPreset(spec); },
            });
          }))));

      /* 最近导入：有历史才显示 */
      if (state.wpHistory && state.wpHistory.length) {
        settingsRows.push(h('div', { className: 'sc-wp-block', key: 'history' },
          h('div', { className: 'sc-wp-title' }, t('settings.wpHistory')),
          h('div', { className: 'sc-wp-grid' },
            state.wpHistory.map(function (item, index) {
              return h('button', {
                key: item.id || index,
                type: 'button',
                title: t('action.restore'),
                className: 'sc-wp-thumb' + (state.wallpaper === item.data ? ' is-on' : ''),
                style: { backgroundImage: 'url("' + (item.thumb || item.data) + '")' },
                onClick: function () {
                  store.set({
                    wallpaper: item.data,
                    wpTone: typeof item.tone === 'number' ? item.tone : DEFAULTS.wpTone,
                    wpPreset: null,
                    wpKind: 'import',
                    wpOn: true,
                  });
                },
              });
            }))));
      }

      if (state.wallpaper) {
        settingsRows.push(h('div', { className: 'sc-row', key: 'wp-opacity' },
          h('div', { className: 'sc-row-label' }, h('div', { className: 'sc-row-name' }, t('settings.wpOpacity'))),
          h('div', { className: 'sc-ctrl' },
            h('input', {
              className: 'sc-range', type: 'range', min: 5, max: 100, step: 1,
              value: Math.round(state.wpOpacity * 100),
              'aria-label': t('settings.wpOpacity'),
              onChange: function (event) { store.set({ wpOpacity: Number(event.target.value) / 100 }); },
            }))));
        settingsRows.push(h('div', { className: 'sc-row', key: 'wp-blur' },
          h('div', { className: 'sc-row-label' }, h('div', { className: 'sc-row-name' }, t('settings.wpBlur'))),
          h('div', { className: 'sc-ctrl' },
            h('input', {
              className: 'sc-range', type: 'range', min: 0, max: 24, step: 1,
              value: Math.round(state.wpBlur),
              'aria-label': t('settings.wpBlur'),
              onChange: function (event) { store.set({ wpBlur: Number(event.target.value) }); },
            }))));
      }

      settingsRows.push(h('div', { className: 'sc-row', key: 'burn' },
        h('div', { className: 'sc-row-label' },
          h('div', { className: 'sc-row-name' }, t('settings.burnIn')),
          h('div', { className: 'sc-row-hint' }, t('settings.burnInHint'))),
        h('div', { className: 'sc-ctrl' },
          h(Switch, {
            on: state.burnIn,
            label: t('settings.burnIn'),
            onToggle: function () { store.set({ burnIn: !state.burnIn }); },
          }))));

      settingsRows.push(h('div', { className: 'sc-row', key: 'powerSave' },
        h('div', { className: 'sc-row-label' },
          h('div', { className: 'sc-row-name' }, t('settings.powerSave')),
          h('div', { className: 'sc-row-hint' }, t('settings.powerSaveHint'))),
        h('div', { className: 'sc-ctrl' },
          h(Switch, {
            on: state.powerSave === true,
            label: t('settings.powerSave'),
            onToggle: function () { store.set({ powerSave: state.powerSave !== true }); },
          }))));

      settingsRows.push(h('div', { className: 'sc-row', key: 'fs-size' },
        h('div', { className: 'sc-row-label' },
          h('div', { className: 'sc-row-name' }, t('settings.fsSize')),
          h('div', { className: 'sc-row-hint' }, t('settings.fsSizeHint'))),
        h('div', { className: 'sc-ctrl' },
          h('input', {
            className: 'sc-range', type: 'range', min: 16, max: sliderMax, step: 1,
            value: Math.round(state.fontPx !== null ? Math.min(state.fontPx, sliderMax) : panelFont),
            'aria-label': t('settings.fsSize'),
            onChange: function (event) { store.set({ fontPx: Number(event.target.value) }); },
          }),
          h('span', {
            className: 'sc-value',
            title: state.fontPx !== null && state.fontPx > panelFont + 0.5 ? t('settings.capped') : '',
          }, state.fontPx !== null ? Math.round(panelFont) + 'px' : t('action.auto')),
          h('button', {
            type: 'button',
            className: 'sc-btn',
            disabled: state.fontPx === null,
            onClick: function () { store.set({ fontPx: null }); },
          }, t('action.auto')))));

      settingsRows.push(h('div', { className: 'sc-row', key: 'effect' },
        h('div', { className: 'sc-row-label' },
          h('div', { className: 'sc-row-name' }, t('settings.effect')),
          h('div', { className: 'sc-row-hint' }, t('settings.effectHint'))),
        h('div', { className: 'sc-ctrl' },
          h(Choice, {
            label: t('settings.effect'),
            value: state.effect,
            options: [
              { id: 'plain', label: t('effect.plain') },
              { id: 'flip', label: t('effect.flip') },
              { id: 'roll', label: t('effect.roll') },
              { id: 'fade', label: t('effect.fade') },
              { id: 'outline', label: t('effect.outline') },
            ],
            onChange: function (value) { store.set({ effect: value }); },
          }))));

      if (state.effect === 'flip') {
        settingsRows.push(h('div', { className: 'sc-row', key: 'flipAnimate' },
          h('div', { className: 'sc-row-label' },
            h('div', { className: 'sc-row-name' }, t('settings.flipStyle')),
            h('div', { className: 'sc-row-hint' }, t('settings.flipAnimateHint'))),
          h('div', { className: 'sc-ctrl' },
            h(Choice, {
              label: t('settings.flipStyle'),
              value: state.flipStyle,
              options: [
                { id: 'slide', label: t('flipStyle.slide') },
                { id: 'flap', label: t('flipStyle.flap') },
                { id: 'none', label: t('flipStyle.none') },
              ],
              onChange: function (value) { store.set({ flipStyle: value }); },
            }))));
      }

      if (state.effect === 'flip') settingsRows.push(h('div', { className: 'sc-row', key: 'sound' },
        h('div', { className: 'sc-row-label' },
          h('div', { className: 'sc-row-name' }, t('settings.sound')),
          h('div', { className: 'sc-row-hint' }, t('settings.soundHint'))),
        h('div', { className: 'sc-ctrl' },
          h(Switch, {
            on: state.sound,
            label: t('settings.sound'),
            onToggle: function () {
              ensureAudio();
              store.set({ sound: !state.sound });
              if (!state.sound) flipClick();
            },
          }))));

      settingsRows.push(h('div', { className: 'sc-row', key: 'format' },
        h('div', { className: 'sc-row-label' },
          h('div', { className: 'sc-row-name' }, t('settings.format')),
          h('div', { className: 'sc-row-hint' }, t('settings.formatHint'))),
        h('div', { className: 'sc-ctrl' },
          h(Choice, {
            label: t('settings.format'),
            value: state.format,
            options: [
              { id: 'hms', label: '12:12:12' },
              { id: 'hm_s', label: '12:12 12' },
              { id: 'hm', label: '12:12' },
            ],
            onChange: function (value) { store.set({ format: value }); },
          }))));

      settingsRows.push(h('div', { className: 'sc-row', key: 'hour24' },
        h('div', { className: 'sc-row-label' },
          h('div', { className: 'sc-row-name' }, t('settings.hour24')),
          h('div', { className: 'sc-row-hint' }, t('settings.hour24Hint'))),
        h('div', { className: 'sc-ctrl' },
          h(Switch, {
            on: state.hour24,
            label: t('settings.hour24'),
            onToggle: function () { store.set({ hour24: !state.hour24 }); },
          }))));

      settingsRows.push(h('div', { className: 'sc-row', key: 'date' },
        h('div', { className: 'sc-row-label' },
          h('div', { className: 'sc-row-name' }, t('settings.date')),
          h('div', { className: 'sc-row-hint' }, t('settings.dateHint'))),
        h('div', { className: 'sc-ctrl' },
          h(Switch, {
            on: state.showDate,
            label: t('settings.date'),
            onToggle: function () { store.set({ showDate: !state.showDate }); },
          }))));


      settingsRows.push(h('div', { className: 'sc-row', key: 'lunar' },
        h('div', { className: 'sc-row-label' },
          h('div', { className: 'sc-row-name' }, t('settings.lunar')),
          h('div', { className: 'sc-row-hint' }, t('settings.lunarHint'))),
        h('div', { className: 'sc-ctrl' },
          h(Switch, {
            on: state.showLunar,
            label: t('settings.lunar'),
            onToggle: function () { store.set({ showLunar: !state.showLunar }); },
          }))));

      if (batteryAvailable()) settingsRows.push(h('div', { className: 'sc-row', key: 'battery' },
        h('div', { className: 'sc-row-label' },
          h('div', { className: 'sc-row-name' }, t('settings.battery')),
          h('div', { className: 'sc-row-hint' }, t('settings.batteryHint'))),
        h('div', { className: 'sc-ctrl' },
          h(Switch, {
            on: state.showBattery,
            label: t('settings.battery'),
            onToggle: function () { store.set({ showBattery: !state.showBattery }); },
          }))));

      return h('div', { className: 'sc-page ' + (state.screen === 'settings' ? 'sc-page-settings' : 'sc-page-clock') + ' sc-mode-' + viewMode + (state.fullscreen === true ? ' sc-fs-on' : '') },
        h(Dock, { t: t, state: state }),
        h('div', { className: 'sc-scroll' },
          h('div', { className: 'sc-content' },
            h('div', { className: 'sc-head' },
              state.screen === 'settings'
                ? h('button', {
                  type: 'button',
                  className: 'sc-back',
                  'aria-label': t('action.back'),
                  onClick: function () { store.set({ screen: 'clock' }); },
                }, h(BackIcon))
                : null,
              h('h1', { className: 'sc-title' }, state.screen === 'settings' ? t('screen.settings') : t('panel.title')),
              h('span', { className: 'sc-version', title: 'study-clock ' + VERSION }, 'v' + VERSION),
              h('div', { className: 'sc-head-actions' },
                h('button', {
                  type: 'button',
                  className: 'sc-btn sc-btn-mini',
                  'aria-pressed': state.mini ? 'true' : 'false',
                  'data-on': state.mini ? 'true' : 'false',
                  title: t('action.mini'),
                  onClick: function () { store.set({ mini: !state.mini }); },
                }, t('action.mini')),
                h('button', {
                  type: 'button',
                  className: 'sc-btn sc-btn-primary',
                  onClick: function () { store.set({ fullscreen: true }); },
                }, h(ExpandIcon), h('span', null, t('action.fullscreen'))))),

            state.screen === 'settings' && state.mode === 'countdown'
              ? h('div', { className: 'sc-preview-tabs' },
                h('button', {
                  type: 'button',
                  className: 'sc-chip',
                  'data-on': previewMode === 'clock' ? 'true' : 'false',
                  onClick: function () { setPreviewMode('clock'); },
                }, t('mode.clock')),
                h('button', {
                  type: 'button',
                  className: 'sc-chip',
                  'data-on': previewMode === 'countdown' ? 'true' : 'false',
                  onClick: function () { setPreviewMode('countdown'); },
                }, t('mode.countdown')))
              : null,

            h('div', {
              ref: surfaceRef,
              className: 'sc-surface',
              style: { color: look.fg, textShadow: look.textShadow },
              'data-done': done && viewMode === 'countdown' ? 'true' : 'false',
              onDragOver: function (event) { event.preventDefault(); },
              onDrop: function (event) {
                event.preventDefault();
                const files = event.dataTransfer && event.dataTransfer.files;
                if (files && files[0]) importImage(files[0]);
              },
            },
              h(Backdrop, { look: look, videoUrl: videoUrl, wpOn: state.wpOn, powerSave: state.powerSave === true }),
              h('div', { className: 'sc-surface-body', style: { transform: look.drift } },
                state.effect === 'apple' && subText ? h('div', { className: 'sc-sub sc-sub-top' }, subText) : null,
                bigNode,
                state.effect !== 'apple' && subText ? h('div', { className: 'sc-sub' }, subText) : null),
              viewMode === 'countdown'
                ? h('div', { className: 'sc-progress' }, h('i', { style: { width: (ratio * 100).toFixed(2) + '%' } }))
                : null),

            h('div', { className: 'sc-card', id: 'sc-timer' },
              h('div', { className: 'sc-card-head' },
                h('span', { className: 'sc-card-title' }, t('countdown.title')),
                h('span', { className: 'sc-status' }, statusText)),
              h('div', { className: 'sc-presets' },
                [5, 15, 25, 45, 60, 90].map(function (minutes) {
                  return h('button', {
                    key: minutes,
                    type: 'button',
                    className: 'sc-chip',
                    'data-on': state.durationMs === minutes * 60000 ? 'true' : 'false',
                    onClick: function () { store.setDuration(minutes * 60000); },
                  }, minutes + ' ' + t('unit.min'));
                })),
              h('div', { className: 'sc-actions' },
                h('div', { className: 'sc-fields' },
                  h(NumberField, {
                    value: parts[0], max: 99, unit: t('unit.hours'), label: t('unit.hours'),
                    disabled: running, onChange: function (value) { setPart(0, value); },
                  }),
                  h('span', { className: 'sc-colon' }, ':'),
                  h(NumberField, {
                    value: parts[1], max: 59, unit: t('unit.minutes'), label: t('unit.minutes'),
                    disabled: running, onChange: function (value) { setPart(1, value); },
                  }),
                  h('span', { className: 'sc-colon' }, ':'),
                  h(NumberField, {
                    value: parts[2], max: 59, unit: t('unit.seconds'), label: t('unit.seconds'),
                    disabled: running, onChange: function (value) { setPart(2, value); },
                  })),
                h('button', { type: 'button', className: 'sc-btn sc-btn-primary', onClick: primary }, primaryLabel),
                h('button', { type: 'button', className: 'sc-btn', onClick: function () { store.reset(); } }, t('action.reset')))),
            notice ? h('div', { className: 'sc-notice' }, notice) : null,

            /* 只在设置页挂载设置面板：时钟页每 250ms 重渲染，挂着 12 行控件太浪费 */
            state.screen === 'settings'
              ? h('div', { className: 'sc-card', id: 'sc-look' },
                h('div', { className: 'sc-card-head' },
                  h('span', { className: 'sc-card-title' }, t('settings.title'))),
                settingsRows)
              : null,

            h('input', {
              ref: fileRef,
              type: 'file',
              accept: 'image/*,video/*',
              style: { display: 'none' },
              onChange: function (event) {
                const file = event.target.files && event.target.files[0];
                event.target.value = '';
                importImage(file);
              },
            }))));
    }

    /* ------------------------------------------------------------ fullscreen */

    function FullscreenLayer(props) {
      const t = pickT(props);
      const state = useStoreState();
      const active = state.fullscreen === true;
      const now = useNow(200, active);
      const videoUrl = useVideoUrl();
      const rootRef = useRef(null);
      const hideTimer = useRef(0);
      const fontSizeRef = useRef(200);
      const [barVisible, setBarVisible] = useState(true);

      useEffect(function () {
        if (!active) return undefined;
        const element = rootRef.current;
        try {
          if (element && typeof element.requestFullscreen === 'function' && !document.fullscreenElement) {
            const request = element.requestFullscreen({ navigationUI: 'hide' });
            if (request && typeof request.catch === 'function') request.catch(function () {});
          }
        } catch (error) {
          /* the overlay already covers the frame */
        }

        const arm = function () {
          window.clearTimeout(hideTimer.current);
          hideTimer.current = window.setTimeout(function () { setBarVisible(false); }, 5000);
        };
        const wake = function () {
          setBarVisible(true);
          arm();
        };
        const onKey = function (event) {
          if (event.key === 'Escape') {
            event.preventDefault();
            store.set({ fullscreen: false });
            return;
          }
          const plus = event.key === '+' || event.key === '=' || event.code === 'Equal' || event.code === 'NumpadAdd';
          const minus = event.key === '-' || event.key === '_' || event.code === 'Minus' || event.code === 'NumpadSubtract';
          const zero = event.key === '0' || event.code === 'Digit0' || event.code === 'Numpad0';
          if (plus || minus || zero) {
            event.preventDefault();
            event.stopPropagation();
            if (zero) {
              store.set({ fontPx: null });
              wake();
              return;
            }
            const stored = store.get().fontPx;
            const current = stored !== null ? stored : Math.round(fontSizeRef.current);
            store.set({ fontPx: Math.round(clampNumber(current + (plus ? 20 : -20), 24, 600, current)) });
            wake();
            return;
          }
          wake();
        };
        const onFullscreenChange = function () {
          if (!document.fullscreenElement) store.set({ fullscreen: false });
        };

        setBarVisible(true);
        arm();
        // 手机上"点一下"不会触发 pointermove，必须单独监听按下
        const onPress = function () { wake(); };
        window.addEventListener('pointermove', wake);
        window.addEventListener('pointerdown', onPress, true);
        window.addEventListener('touchstart', onPress, { passive: true });
        window.addEventListener('keydown', onKey, true);
        document.addEventListener('fullscreenchange', onFullscreenChange);

        return function () {
          window.clearTimeout(hideTimer.current);
          window.removeEventListener('pointermove', wake);
          window.removeEventListener('pointerdown', onPress, true);
          window.removeEventListener('touchstart', onPress);
          window.removeEventListener('keydown', onKey, true);
          document.removeEventListener('fullscreenchange', onFullscreenChange);
          try {
            if (document.fullscreenElement) {
              const exit = document.exitFullscreen();
              if (exit && typeof exit.catch === 'function') exit.catch(function () {});
            }
          } catch (error) {
            /* nothing to restore */
          }
        };
      }, [active]);

      if (!active) return null;

      /* 省电模式或设置页：不跑防烧屏漂移 */
      const powerSave = state.powerSave === true;
      const look = surfaceLook(state, now, state.screen === 'settings' || powerSave);
      const remaining = remainingMs(state, now);
      const running = state.endsAt !== null;
      const done = !running && state.done === true && remaining <= 0;
      const ratio = state.durationMs > 0 ? Math.min(1, Math.max(0, 1 - remaining / state.durationMs)) : 0;
      const date = new Date(now);
      const viewMode = state.mode;

      let subText;
      let bigText;
      let clockMain = '';
      let clockSec = '';
      if (state.mode === 'countdown') {
        bigText = formatDuration(remaining);
        if (done) subText = t('label.done');
        else if (running) subText = t('countdown.endsAt') + ' ' + formatHourMinute(new Date(state.endsAt), state.hour24) + '  ·  ' + formatHourMinute(date, state.hour24);
        else subText = (remaining > 0 && remaining < state.durationMs ? t('countdown.status.paused') : t('label.idle')) + '  ·  ' + formatHourMinute(date, state.hour24);
      } else {
        const clock = clockParts(date, state.hour24, state.format);
        clockMain = clock.main;
        clockSec = clock.sec;
        bigText = clock.main + clock.sec;
        const pieces = [];
        if (state.showDate) pieces.push(dateLine(state, date));
        if (state.showBattery) { const battery = batteryPart(); if (battery) pieces.push(battery); }
        if (done) pieces.push(t('label.done'));
        else if (running) pieces.push(t('label.remaining') + ' ' + formatDuration(remaining));
        subText = pieces.join('  ·  ');
      }

      const viewportWidth = (typeof window !== 'undefined' && window.innerWidth) || 1280;
      const viewportHeight = (typeof window !== 'undefined' && window.innerHeight) || 800;
      const emWidth = timeEmWidth(
        state.mode === 'countdown' ? bigText : clockMain,
        state.mode === 'countdown' ? '' : clockSec,
        state.effect,
      );
      const fitSize = Math.min((viewportWidth * 0.98) / emWidth, (viewportHeight * 0.86) / 1.12);
      const autoSize = fitSize * 0.6;
      const fontSize = state.fontPx !== null ? Math.min(state.fontPx, fitSize) : autoSize;
      const timeStyle = { fontSize: fontSize.toFixed(1) + 'px' };
      fontSizeRef.current = fontSize;

      const bigNode = h(TimeDisplay, {
        effect: state.effect,
        main: state.mode === 'countdown' ? bigText : clockMain,
        sec: state.mode === 'countdown' ? '' : clockSec,
        card: look.card,
        style: timeStyle,
        className: 'sc-fs-time',
      });

      const bumpFont = function (delta) {
        const stored = store.get().fontPx;
        const current = stored !== null ? stored : Math.round(fontSize);
        store.set({ fontPx: Math.round(clampNumber(current + delta, 24, 600, current)) });
      };

      const primaryLabel = running
        ? t('action.pause')
        : done ? t('action.restart') : remaining > 0 && remaining < state.durationMs ? t('action.resume') : t('action.start');

      const primary = function () {
        if (running) {
          store.pause();
          return;
        }
        store.start();
        if (state.mode !== 'countdown') store.set({ mode: 'countdown' });
      };

      return h('div', {
        ref: rootRef,
        className: 'sc-fs',
        style: { background: look.background, color: look.fg, textShadow: look.textShadow },
        'data-done': done && state.mode === 'countdown' ? 'true' : 'false',
      },
        h(Backdrop, { look: look, videoUrl: videoUrl, wpOn: state.wpOn, powerSave: state.powerSave === true }),
        h('div', { className: 'sc-fs-stage', style: { transform: look.drift } },
          state.effect === 'apple' && subText ? h('div', { className: 'sc-fs-sub sc-fs-sub-top' }, subText) : null,
          bigNode,
          state.effect !== 'apple' && subText ? h('div', { className: 'sc-fs-sub' }, subText) : null),
        state.mode === 'countdown'
          ? h('div', { className: 'sc-fs-progress', style: { width: (ratio * 100).toFixed(2) + '%' } })
          : null,
        h('div', { className: 'sc-fs-bar', 'data-show': barVisible ? 'true' : 'false' },
          h(Segmented, { t: t, mode: state.mode }),
          h('div', { className: 'sc-fs-size' },
            h('button', {
              type: 'button',
              className: 'sc-btn',
              title: t('settings.fsSize'),
              'aria-label': t('settings.fsSize') + ' -',
              onClick: function () { bumpFont(-20); },
            }, 'A−'),
            h('button', {
              type: 'button',
              className: 'sc-btn',
              title: t('settings.fsSize'),
              'aria-label': t('settings.fsSize') + ' +',
              onClick: function () { bumpFont(20); },
            }, 'A+')),
          h('button', { type: 'button', className: 'sc-btn', onClick: primary }, primaryLabel),
          h('button', { type: 'button', className: 'sc-btn', onClick: function () { store.reset(); } }, t('action.reset')),
          h('button', { type: 'button', className: 'sc-btn', onClick: function () { store.set({ fullscreen: false }); } }, t('action.exit'))),
        h('div', { className: 'sc-fs-hint' }, t('hint.fullscreen') + '  ·  ' + Math.round(fontSize) + 'px'));
    }

    /* -------------------------------------------------------------- mini window */

    function MiniClock(props) {
      const t = pickT(props);
      const state = useStoreState();
      const visible = state.mini === true && state.fullscreen !== true;
      const now = useNow(250, visible);
      const videoUrl = useVideoUrl();
      const rootRef = useRef(null);
      const dragRef = useRef(null);
      const posRef = useRef(null);
      const resizeRef = useRef(null);
      const scaleRef = useRef(1);
      const movedRef = useRef(false);
      const [pos, setPos] = useState(null);
      const [dragging, setDragging] = useState(false);
      const [localScale, setLocalScale] = useState(null);
      const placed = state.miniX !== null && state.miniY !== null;

      useEffect(function () {
        if (!visible || !placed) return;
        const element = rootRef.current;
        if (!element) return;
        const rect = element.getBoundingClientRect();
        const maxX = Math.max(8, window.innerWidth - rect.width - 8);
        const maxY = Math.max(8, window.innerHeight - rect.height - 8);
        const x = Math.min(Math.max(8, state.miniX), maxX);
        const y = Math.min(Math.max(8, state.miniY), maxY);
        if (x !== state.miniX || y !== state.miniY) store.set({ miniX: x, miniY: y });
      }, [visible, placed, state.miniX, state.miniY, state.mini]);

      if (!visible) return null;

      const referencePx = state.fontPx !== null ? state.fontPx : 120;
      const miniScale = localScale !== null ? localScale : clampNumber(state.miniScale, 0.4, 4, 1);
      const miniFont = Math.max(12, Math.min(160, Math.round(referencePx * 0.22 * miniScale)));
      const miniBtn = Math.max(18, Math.min(34, Math.round(miniFont * 0.36)));
      const subFont = Math.max(9, Math.min(40, Math.round(miniFont * 0.4)));

      /* 省电模式或设置页：不跑防烧屏漂移 */
      const powerSave = state.powerSave === true;
      const look = surfaceLook(state, now, state.screen === 'settings' || powerSave);
      const remaining = remainingMs(state, now);
      const running = state.endsAt !== null;
      const done = !running && state.done === true && remaining <= 0;
      const date = new Date(now);
      const viewMode = state.mode;
      const showCountdown = state.mode === 'countdown' || running;

      const miniStyle = {
        color: look.fg,
        fontSize: miniFont + 'px',
        '--sc-mini-btn': miniBtn + 'px',
        '--sc-mini-sub': subFont + 'px',
        '--sc-mini-tools': (miniBtn * 3 + 10) + 'px',
      };
      const baseX = pos ? pos.x : state.miniX;
      const baseY = pos ? pos.y : state.miniY;
      if (baseX !== null && baseY !== null) {
        miniStyle.left = Math.round(baseX) + 'px';
        miniStyle.top = Math.round(baseY) + 'px';
      } else {
        miniStyle.right = '28px';
        miniStyle.bottom = '104px';
      }

      let timeMain;
      let timeSec = '';
      let subText;
      if (showCountdown) {
        timeMain = formatDuration(remaining);
        if (done) subText = t('label.done');
        else if (running) subText = t('countdown.endsAt') + ' ' + formatHourMinute(new Date(state.endsAt), state.hour24);
        else subText = (remaining > 0 && remaining < state.durationMs ? t('countdown.status.paused') : t('label.idle'));
      } else {
        const clock = clockParts(date, state.hour24, state.format);
        timeMain = clock.main;
        timeSec = clock.sec;
        subText = state.showDate ? dateLine(state, date) : '';
      }

      const bigNode = h(TimeDisplay, {
        effect: state.effect,
        flipStyle: powerSave ? 'none' : undefined,
        main: timeMain,
        sec: timeSec,
        card: look.card,
        className: 'sc-mini-time',
      });

      const finishDrag = function () {
        const current = posRef.current;
        if (current) store.set({ miniX: current.x, miniY: current.y });
      };

      const startResize = function (event) {
        if (event.button !== 0 && event.button !== undefined) return;
        event.preventDefault();
        event.stopPropagation();
        resizeRef.current = { x: event.clientX, y: event.clientY, scale: miniScale };
        scaleRef.current = miniScale;
        setLocalScale(miniScale);
        try {
          if (event.currentTarget.setPointerCapture) event.currentTarget.setPointerCapture(event.pointerId);
        } catch (error) {
          /* resize still works through pointermove */
        }
      };
      const moveResize = function (event) {
        const info = resizeRef.current;
        if (!info) return;
        event.stopPropagation();
        const delta = ((event.clientX - info.x) + (event.clientY - info.y)) / 2;
        const rounded = Math.round(clampNumber(info.scale + delta / 70, 0.4, 4, info.scale) * 100) / 100;
        scaleRef.current = rounded;
        setLocalScale(rounded);
      };
      const endResize = function (event) {
        if (!resizeRef.current) return;
        resizeRef.current = null;
        if (typeof scaleRef.current === 'number') store.set({ miniScale: scaleRef.current });
        setLocalScale(null);
        try {
          if (event.currentTarget && event.currentTarget.releasePointerCapture) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
        } catch (error) {
          /* nothing to release */
        }
      };

      return h('div', {
        ref: rootRef,
        className: 'sc-mini',
        style: miniStyle,
        'data-dragging': dragging || localScale !== null ? 'true' : 'false',
        title: t('action.expand'),
        onPointerDown: function (event) {
          if (event.button !== 0 && event.button !== undefined) return;
          const target = event.target;
          if (target && target.closest && target.closest('button')) return;
          const rect = rootRef.current.getBoundingClientRect();
          dragRef.current = {
            dx: event.clientX - rect.left,
            dy: event.clientY - rect.top,
            w: rect.width,
            h: rect.height,
          };
          movedRef.current = false;
          setDragging(true);
          try {
            if (event.currentTarget.setPointerCapture) event.currentTarget.setPointerCapture(event.pointerId);
          } catch (error) {
            /* dragging still works through the pointermove listener */
          }
        },
        onPointerMove: function (event) {
          const drag = dragRef.current;
          if (!drag) return;
          const maxX = Math.max(8, window.innerWidth - drag.w - 8);
          const maxY = Math.max(8, window.innerHeight - drag.h - 8);
          const next = {
            x: Math.min(Math.max(8, event.clientX - drag.dx), maxX),
            y: Math.min(Math.max(8, event.clientY - drag.dy), maxY),
          };
          posRef.current = next;
          movedRef.current = true;
          setPos(next);
        },
        onPointerUp: function (event) {
          if (!dragRef.current) return;
          dragRef.current = null;
          setDragging(false);
          finishDrag();
          try {
            if (event.currentTarget.releasePointerCapture) event.currentTarget.releasePointerCapture(event.pointerId);
          } catch (error) {
            /* nothing to release */
          }
        },
        onPointerCancel: function () {
          dragRef.current = null;
          setDragging(false);
          finishDrag();
        },
        onClick: function (event) {
          const target = event.target;
          if (target && target.closest && target.closest('button')) return;
          if (movedRef.current) {
            movedRef.current = false;
            return;
          }
          openPanel();
        },
      },
        h(Backdrop, { look: look, videoUrl: videoUrl, wpOn: state.wpOn, powerSave: state.powerSave === true }),
        h('div', { className: 'sc-mini-body' },
          bigNode,
          h('div', {
            className: 'sc-mini-sub',
            style: { fontSize: subFont + 'px', lineHeight: Math.round(subFont * 1.4) + 'px' },
          }, subText || '\u00A0')),
        h('div', { className: 'sc-mini-tools' },
          h('button', {
            type: 'button',
            className: 'sc-mini-btn',
            'aria-label': running ? t('action.pause') : t('action.start'),
            title: running ? t('action.pause') : t('action.start'),
            onClick: function (event) {
              event.stopPropagation();
              if (running) store.pause();
              else store.start();
            },
          }, running ? 'Ⅱ' : '▶'),
          h('button', {
            type: 'button',
            className: 'sc-mini-btn',
            'aria-label': t('action.expand'),
            title: t('action.expand'),
            onClick: function (event) {
              event.stopPropagation();
              openPanel();
            },
          }, '⤢'),
          h('button', {
            type: 'button',
            className: 'sc-mini-btn',
            'aria-label': '×',
            title: '×',
            onClick: function (event) {
              event.stopPropagation();
              store.set({ mini: false });
            },
          }, '×')),
        h('span', {
          className: 'sc-mini-grip',
          title: t('hint.resize'),
          'aria-hidden': 'true',
          onPointerDown: startResize,
          onPointerMove: moveResize,
          onPointerUp: endResize,
          onPointerCancel: endResize,
          onClick: function (event) { event.stopPropagation(); },
        }));
    }

    /* ------------------------------------------------------------------ style */

    const CSS = `
/* ---------- 模式布局：时钟页纯时钟 ---------- */
.sc-page.sc-page-clock .sc-head,
.sc-page.sc-page-clock .sc-card,
.sc-page.sc-page-clock .sc-notice,
.sc-page.sc-page-clock .sc-version {
  display: none !important;
}
.sc-page.sc-page-clock .sc-content {
  display: block;
  height: 100%;
  max-width: none;
  padding: 0 !important;
}
.sc-page.sc-page-clock .sc-scroll {
  height: 100%;
  overflow: hidden;
}
.sc-page.sc-page-clock .sc-surface {
  height: 100%;
  min-height: 0 !important;
  margin: 0 !important;
  border: 0 !important;
  border-radius: 0 !important;
}
.sc-page.sc-page-clock .sc-surface-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 0 16px;
}

/* 时钟模式下不显示倒计时面板 */
.sc-mode-clock #sc-timer {
  display: none !important;
}

.sc-preview-tabs {
  display: flex;
  gap: 8px;
  margin: 2px 0 10px;
}
.sc-preview-tabs .sc-chip {
  height: 32px;
  padding: 0 14px;
  border-radius: 999px;
}

/* ---------- 底部图标栏 ---------- */
.sc-dock {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 40;
  display: flex;
  justify-content: center;
  padding: 10px 12px calc(12px + env(safe-area-inset-bottom, 0px));
  pointer-events: none;
}
.sc-dock-inner {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px;
  border: 1px solid color-mix(in srgb, currentColor 9%, transparent);
  border-radius: 999px;
  color: var(--dsw-alias-label-tertiary);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 92%, transparent);
  box-shadow: 0 10px 30px rgba(0, 0, 0, .34);
}
.sc-dock-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 60px;
  height: 44px;
  padding: 0 14px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  transition: color .18s ease, background-color .18s ease;
}
.sc-dock-btn:hover {
  color: var(--dsw-alias-label-secondary);
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);
}
.sc-dock-btn[data-on='true'] {
  color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent);
}

/* 全屏时隐藏图标栏（全屏有自己的胶囊） */
.sc-fs-on .sc-dock {
  display: none !important;
}

/* 给图标栏让出空间 */
.sc-page .sc-content {
  padding-bottom: calc(96px + env(safe-area-inset-bottom, 0px)) !important;
}

.sc-page {
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
}
.sc-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; scrollbar-gutter: stable; }
.sc-content { box-sizing: border-box; width: 100%; max-width: 1040px; margin: 0 auto; padding: 0 clamp(18px, 3vw, 28px) 44px; }
.sc-head { display: flex; align-items: center; gap: 12px; padding-top: 28px; margin-bottom: 16px; }
[data-platform='darwin'] .sc-head { padding-top: calc(28px + var(--dsh-frame-top-clearance, 0px)); }
.sc-title { flex: 0 1 auto; min-width: 0; margin: 0; font-size: 20px; font-weight: 500; line-height: 28px; }
.sc-head-actions { display: flex; flex: none; align-items: center; gap: 8px; margin-left: auto; }

.sc-surface {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  box-sizing: border-box;
  min-height: 248px;
  margin-bottom: 4px;
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 16px;
}
.sc-wp-block {
  display: flex;
  flex-direction: column;
  gap: .42rem;
  padding: .15rem 0 .55rem;
  border-bottom: 1px solid var(--sc-line, rgba(255,255,255,.08));
}
.sc-wp-title { font-size: .86em; font-weight: 500; opacity: .82; }
.sc-wp-grid {
  display: flex;
  flex-wrap: wrap;
  gap: .46rem;
}
.sc-wp-thumb {
  flex: 0 0 auto;
  width: 2.05rem;
  height: 2.05rem;
  border-radius: .5rem;
  border: 2px solid transparent;
  background-size: cover;
  background-position: center;
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.12), 0 1px 2px rgba(0,0,0,.22);
  cursor: pointer;
  padding: 0;
}
.sc-wp-thumb.is-on { border-color: currentColor; }
.sc-wp-chip {
  flex: 0 0 auto;
  width: 1.85rem;
  height: 1.85rem;
  border-radius: .75rem;
  border: 2px solid transparent;
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.14), 0 1px 3px rgba(0,0,0,.25);
  cursor: pointer;
  padding: 0;
  transition: transform .12s ease, border-color .12s ease;
}
.sc-wp-chip:hover { transform: translateY(-1px); }
.sc-wp-chip.is-on { border-color: currentColor; }
.sc-layer { position: absolute; inset: 0; z-index: 0; pointer-events: none; }
.sc-wp { transition: opacity .35s ease, filter .35s ease; will-change: opacity; }
.sc-wp-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  pointer-events: none;
  filter: none;
}
.sc-scrim { background: linear-gradient(to top, rgba(0,0,0,.52), rgba(0,0,0,.1) 55%, rgba(0,0,0,.26)); }
/* 文字垫：只在时钟所在的中央区域压暗，保证对比度又不毁掉照片 */
.sc-glow {
  background:
    radial-gradient(58% 40% at 50% 46%, rgba(0,0,0,.62) 0%, rgba(0,0,0,.34) 42%, rgba(0,0,0,0) 74%);
}
/* 晕影：把注意力收到中间，边缘压暗，让照片不像贴图 */
.sc-vignette {
  background:
    radial-gradient(118% 92% at 50% 42%, rgba(0,0,0,0) 40%, rgba(0,0,0,.26) 76%, rgba(0,0,0,.5) 100%),
    linear-gradient(to top, rgba(0,0,0,.2), rgba(0,0,0,0) 34%);
}
.sc-tint { transition: opacity .4s ease; }
.sc-surface-body { position: relative; z-index: 2; padding: 26px 30px 24px; will-change: transform; }
.sc-time {
  display: flex;
  align-items: baseline;
  gap: 2px;
  font-size: clamp(54px, 9vw, 96px);
  font-weight: 300;
  line-height: 1;
  letter-spacing: -.035em;
  font-variant-numeric: tabular-nums;
  font-feature-settings: 'tnum' 1;
}
.sc-time-sec { font-size: .52em; font-weight: 400; letter-spacing: -.01em; opacity: .66; }
.sc-time-anim { display: inline-flex; align-items: center; gap: .05em; }
.sc-time-anim.sc-time-anim { align-items: center; }
.sc-time-anim .sc-time-sec { display: inline-flex; align-items: center; }
.sc-time-anim[data-effect='flip'] .sc-time-sec,
.sc-time-anim[data-effect='apple'] .sc-time-sec { flex: none; margin-left: .12em; font-size: 1em; font-weight: inherit; opacity: 1; }
.sc-time-outline { -webkit-text-fill-color: transparent; -webkit-text-stroke: max(1px, .02em) currentColor; }
.sc-time-pair { display: inline-flex; align-items: center; gap: .1em; }
.sc-pair-card {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 1.22em;
  height: 1.16em;
  border-radius: .15em;
  overflow: hidden;
  background-color: var(--sc-card, #24262b);
  background-color: color-mix(in srgb, var(--sc-card, #24262b) 78%, #7c8088 22%);
  background-image: none;
  box-shadow: none;
}
.sc-pair-card::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1px;
  background: rgba(0, 0, 0, .5);
}
.sc-pair-num {
  font-family: 'SC Flip', 'Bahnschrift', 'DIN Alternate', 'Arial Narrow', sans-serif;
  font-weight: 600;
  font-size: 1.06em;
  line-height: 1;
  letter-spacing: -.005em;
  color: inherit;
  transform: translateY(-.02em);
}
.sc-flip {
  position: relative;
  display: inline-block;
  box-sizing: border-box;
  width: .62em;
  height: 1.08em;
  overflow: hidden;
  vertical-align: middle;
  border-radius: .1em;
  background: color-mix(in srgb, var(--sc-card, #1b1b1d) 90%, currentColor 10%);
  color: inherit;
  font-family: 'SC Flip', 'Bahnschrift', 'DIN Alternate', 'Arial Narrow', sans-serif;
  font-weight: 600;
  letter-spacing: 0;
  font-variant-numeric: tabular-nums;
  font-feature-settings: 'tnum' 1;
  perspective: 2.4em;
  box-shadow: none;
}
.sc-flip::before { display: none; }
.sc-flip::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: calc(50% - .5px);
  z-index: 4;
  height: 1px;
  background: color-mix(in srgb, currentColor 22%, transparent);
  box-shadow: none;
}
.sc-flip-face, .sc-flip-flap { position: absolute; left: 0; right: 0; height: 50%; overflow: hidden; }
.sc-flip-face b, .sc-flip-flap b {
  position: absolute;
  left: 0;
  right: 0;
  height: 200%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  font-weight: inherit;
  line-height: 1;
  text-align: center;
  text-shadow: none;
  /* 由 calibrateGlyphShift() 实测写入；兜底 -0.045em 是 Barlow 的实测值 */
  transform: translateY(var(--sc-glyph-shift, -0.045em));
}
.sc-flip-face-top { top: 0; background: transparent; }
.sc-flip-face-top b { top: 0; }
.sc-flip-face-bottom { bottom: 0; background: transparent; }
.sc-flip-face-bottom b { top: -100%; }
.sc-flip-flap { z-index: 3; backface-visibility: hidden; }
.sc-flip-flap-top {
  top: 0;
  transform-origin: 50% 100%;
  border-radius: .1em .1em 0 0;
  background: color-mix(in srgb, var(--sc-card, #1b1b1d) 90%, currentColor 10%);
  box-shadow: 0 .02em .05em rgba(0, 0, 0, .28);
  animation: sc-flip-top .13s cubic-bezier(.55, .06, .68, .19) var(--sc-lag, 0ms) forwards;
}
.sc-flip-flap-top b { top: 0; }
.sc-flip-flap-bottom {
  bottom: 0;
  transform-origin: 50% 0;
  border-radius: 0 0 .1em .1em;
  background: color-mix(in srgb, var(--sc-card, #1b1b1d) 90%, currentColor 10%);
  animation: sc-flip-bottom .17s calc(.13s + var(--sc-lag, 0ms)) cubic-bezier(.22, 1.3, .44, 1) backwards;
}
.sc-flip-flap-bottom b { top: -100%; }
/* 翻页 / 平面 都是「两位数字一张卡」，卡片随之加宽 */
.sc-time-anim[data-effect='flip'],
.sc-time-anim[data-effect='flat'] { gap: .09em; }
.sc-time-anim[data-effect='flip'] .sc-flip,
.sc-time-anim[data-effect='flat'] .sc-flip {
  width: 1.26em;
  height: 1.18em;
  border-radius: .09em;
}
/* 数字比卡片略大，被卡片边缘裁掉 */
.sc-time-anim[data-effect='flip'] .sc-flip-face b,
.sc-time-anim[data-effect='flip'] .sc-flip-flap b,
.sc-time-anim[data-effect='flat'] .sc-flip-face b {
  font-size: 1.16em;
  line-height: 1;
}
/* 平面卡片：一张完整的卡，没有拼接缝 */
.sc-flat-card {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 1.26em;
  height: 1.18em;
  overflow: hidden;
  border-radius: .07em;
  background: color-mix(in srgb, var(--sc-card, #1b1b1d) 90%, currentColor 10%);
  color: inherit;
}
/* 滑动翻页：上一帧上滑淡出，下一帧从下滑入 */
.sc-flat-prev,
.sc-flat-next {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.sc-flat-prev {
  will-change: transform, opacity;
  animation: sc-flat-out .12s cubic-bezier(.4, 0, .6, 1) forwards;
}
.sc-flat-next[data-anim='true'] {
  will-change: transform, opacity;
  animation: sc-flat-in .12s cubic-bezier(.4, 0, .6, 1) both;
}
@keyframes sc-flat-out {
  from { transform: translateY(0); opacity: 1; }
  to { transform: translateY(-72%); opacity: 0; }
}
@keyframes sc-flat-in {
  from { transform: translateY(72%); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
.sc-flat-num {
  font-family: 'SC Flip', 'Bahnschrift', 'DIN Alternate', 'Arial Narrow', sans-serif;
  font-size: 1.16em;
  line-height: 1;
  font-weight: inherit;
  letter-spacing: inherit;
  text-align: center;
  white-space: nowrap;
}

/* 平面模式：纯平、无中缝，只保留卡片底色差异 */
.sc-time-anim[data-effect='flat'] { gap: .05em; }

.sc-time-anim[data-effect='flat'] .sc-flip {
  border-radius: .07em;
  /* 卡片向文字色偏 10%：深色主题下比背景亮一点，浅色主题下比背景暗一点 */
  background: color-mix(in srgb, var(--sc-card, #1b1b1d) 90%, currentColor 10%);
  color: inherit;
  box-shadow: none;
  border: 0;
}
.sc-time-anim[data-effect='flat'] .sc-flip-face,
.sc-time-anim[data-effect='flat'] .sc-flip-flap { background: transparent; }
/* 平面就是纯平：没有浮雕、没有投影、没有中缝 */
.sc-time-anim[data-effect='flat'] .sc-flip::before,
.sc-time-anim[data-effect='flat'] .sc-flip::after { display: none; }
.sc-time-anim[data-effect='flat'] .sc-flip-face b { text-shadow: none; }
.sc-time-anim[data-effect='flat'] .sc-flip-face-top { background: color-mix(in srgb, var(--sc-card, #1b1b1d) 92%, #000000 8%); }
.sc-time-anim[data-effect='flat'] .sc-flip-face-bottom { background: color-mix(in srgb, var(--sc-card, #1b1b1d) 95%, #000000 5%); }

.sc-time-anim[data-effect='apple'] { gap: .06em; }
.sc-time-anim[data-effect='apple'] .sc-flip {
  width: .6em;
  height: 1.06em;
  border-radius: .05em;
  background: color-mix(in srgb, var(--sc-card, #1b1b1d) 90%, #000000 10%);
  color: inherit;
  font-family: 'SC Inter', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
  font-weight: 600;
  letter-spacing: -.005em;
  box-shadow: none;
}
/* Fliqlo 是扁平的：去掉浮雕高光和投影 */
.sc-time-anim[data-effect='apple'] .sc-flip::before { display: none; }
.sc-time-anim[data-effect='apple'] .sc-flip::after {
  height: 1px;
  top: calc(50% - .5px);
  background: rgba(0, 0, 0, .85);
  box-shadow: none;
}
.sc-time-anim[data-effect='apple'] .sc-flip-face b,
.sc-time-anim[data-effect='apple'] .sc-flip-flap b { text-shadow: none; }
.sc-time-anim[data-effect='apple'] .sc-flip-face-top,
.sc-time-anim[data-effect='apple'] .sc-flip-flap-top { background: color-mix(in srgb, var(--sc-card, #1b1b1d) 86%, #000000 14%); }
.sc-time-anim[data-effect='apple'] .sc-flip-face-bottom,
.sc-time-anim[data-effect='apple'] .sc-flip-flap-bottom { background: color-mix(in srgb, var(--sc-card, #1b1b1d) 94%, #000000 6%); }
.sc-time-anim[data-effect='apple'] .sc-anim-sep { opacity: .8; font-weight: 600; }
.sc-anim-sep { display: inline-block; opacity: .55; }
.sc-anim-sep-dots {
  display: inline-flex;
  flex-direction: column;
  justify-content: center;
  gap: .15em;
  width: .24em;
  height: 1.08em;
  opacity: 1;
}
.sc-anim-sep-dots i { display: block; width: .09em; height: .09em; margin: 0 auto; border-radius: 50%; background: #cfd7e3; opacity: .8; }
@keyframes sc-flip-top {
  0% { transform: rotateX(0deg); filter: brightness(1); }
  100% { transform: rotateX(-90deg); filter: brightness(.42); }
}
@keyframes sc-flip-bottom {
  0% { transform: rotateX(90deg); filter: brightness(.42); }
  100% { transform: rotateX(0deg); filter: brightness(1); }
}

.sc-roll { position: relative; display: inline-block; width: .68em; height: 1.04em; overflow: hidden; vertical-align: middle; }
.sc-roll-track { position: absolute; left: 0; top: 0; display: flex; flex-direction: column; width: 100%; height: 200%; transform: translateY(-50%); }
.sc-roll-track i { display: block; height: 50%; font-style: normal; line-height: 1.04em; text-align: center; }
.sc-roll-track[data-anim='true'] { animation: sc-roll-up .34s cubic-bezier(.25, .9, .3, 1); }
@keyframes sc-roll-up { from { transform: translateY(0); } to { transform: translateY(-50%); } }

.sc-fade { position: relative; display: inline-block; width: .68em; height: 1.04em; overflow: hidden; vertical-align: middle; }
.sc-fade i { position: absolute; inset: 0; font-style: normal; line-height: 1.04em; text-align: center; }
.sc-fade-prev[data-anim='true'] { animation: sc-fade-out .3s ease both; }
.sc-fade-next[data-anim='true'] { animation: sc-fade-in .3s ease both; }
@keyframes sc-fade-out { from { opacity: 1; transform: translateY(0); } to { opacity: 0; transform: translateY(-14%); } }
@keyframes sc-fade-in { from { opacity: 0; transform: translateY(14%); } to { opacity: 1; transform: translateY(0); } }
.sc-sub { display: flex; align-items: center; gap: 8px; min-height: 20px; margin-top: 12px; font-size: 13.5px; line-height: 20px; letter-spacing: .015em; opacity: .74; }
.sc-sub-top { margin-top: 0; margin-bottom: 10px; }
.sc-surface[data-done='true'] .sc-time { animation: sc-pulse 1.7s ease-in-out infinite; }
@keyframes sc-pulse { 0%, 100% { opacity: .6; } 50% { opacity: 1; } }

.sc-seg {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 3;
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
  background: color-mix(in srgb, currentColor 10%, transparent);
  backdrop-filter: blur(8px);
}
.sc-seg-btn {
  height: 24px;
  padding: 0 10px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 11.5px;
  line-height: 24px;
  opacity: .72;
  cursor: pointer;
  white-space: nowrap;
  transition: background .16s ease, opacity .16s ease;
}
.sc-seg-btn:hover { opacity: 1; }
.sc-seg-btn:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; opacity: 1; }
.sc-seg-btn[data-on='true'] { opacity: 1; background: color-mix(in srgb, currentColor 18%, transparent); }

.sc-progress { position: absolute; left: 0; right: 0; bottom: 0; z-index: 3; height: 3px; background: color-mix(in srgb, currentColor 16%, transparent); }
.sc-progress > i { display: block; height: 100%; background: currentColor; opacity: .5; transition: width .22s linear; }

.sc-card { box-sizing: border-box; margin-top: 12px; padding: 14px 16px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.sc-card-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.sc-card-title { flex: 1 1 auto; min-width: 0; margin: 0; font-size: 12px; font-weight: 600; letter-spacing: .02em; color: var(--dsw-alias-label-secondary); }
.sc-status { flex: none; font-size: 11.5px; line-height: 16px; color: var(--dsw-alias-label-tertiary); }
.sc-version { flex: none; font-size: 10.5px; line-height: 16px; color: var(--dsw-alias-label-tertiary); opacity: .65; font-variant-numeric: tabular-nums; }

.sc-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; padding: 9px 0; }
.sc-row + .sc-row { border-top: 1px solid var(--dsw-alias-border-l1); }
.sc-row-label { flex: 1 1 168px; min-width: 0; }
.sc-row-name { font-size: 13px; line-height: 20px; }
.sc-row-hint { margin-top: 2px; font-size: 11.5px; line-height: 16px; color: var(--dsw-alias-label-tertiary); }
.sc-ctrl { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-left: auto; }

.sc-presets { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
.sc-chip {
  height: 26px;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  transition: background .16s ease, color .16s ease, border-color .16s ease;
}
.sc-chip:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); color: var(--dsw-alias-label-primary); }
.sc-chip:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.sc-chip[data-on='true'] { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, transparent); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); color: var(--dsw-alias-brand-primary); }

.sc-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 4px; }
.sc-fields { display: flex; align-items: center; gap: 5px; }
.sc-field {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
  box-sizing: border-box;
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2);
}
.sc-field:focus-within { border-color: var(--dsw-alias-brand-primary); }
.sc-field-unit { font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.sc-input {
  width: 22px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 14px;
  line-height: 30px;
  text-align: center;
  font-variant-numeric: tabular-nums;
  outline: none;
}
.sc-input:disabled { color: var(--dsw-alias-label-tertiary); }
.sc-colon { color: var(--dsw-alias-label-tertiary); font-size: 13px; }

.sc-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12.5px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background .16s ease, border-color .16s ease, color .16s ease, opacity .16s ease;
}
.sc-btn:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); }
.sc-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.sc-btn:disabled { opacity: .45; cursor: default; }
.sc-btn:disabled:hover { background: transparent; }
.sc-btn[data-on='true'] { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, transparent); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); color: var(--dsw-alias-brand-primary); }
.sc-btn-primary { border-color: transparent; background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary-foreground, #fff); }
.sc-btn-primary:hover { background: var(--dsw-alias-brand-primary); filter: brightness(1.07); }

.sc-swatches { display: flex; align-items: center; gap: 6px; }
.sc-swatch { box-sizing: border-box; width: 20px; height: 20px; padding: 0; border: 1px solid var(--dsw-alias-border-l2); border-radius: 50%; cursor: pointer; }
.sc-swatch:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.sc-swatch[data-on='true'] { box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-1), 0 0 0 3.5px var(--dsw-alias-brand-primary); }
.sc-color { position: relative; display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; width: 24px; height: 24px; overflow: hidden; border: 1px solid var(--dsw-alias-border-l2); border-radius: 6px; cursor: pointer; }
.sc-color input { position: absolute; inset: -8px; width: 44px; height: 44px; padding: 0; border: 0; background: transparent; cursor: pointer; }

.sc-switch {
  position: relative;
  flex: none;
  box-sizing: border-box;
  width: 34px;
  height: 20px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  cursor: pointer;
  transition: background .18s ease, border-color .18s ease;
}
.sc-switch > i { position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: var(--dsw-alias-label-secondary); transition: transform .18s ease, background .18s ease; }
.sc-switch[data-on='true'] { background: var(--dsw-alias-brand-primary); border-color: transparent; }
.sc-switch[data-on='true'] > i { transform: translateX(14px); background: #fff; }
.sc-switch:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }

.sc-choice { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }

.sc-range { width: 168px; height: 18px; accent-color: var(--dsw-alias-brand-primary); cursor: pointer; }
.sc-value { min-width: 38px; font-size: 11.5px; line-height: 18px; color: var(--dsw-alias-label-tertiary); text-align: right; font-variant-numeric: tabular-nums; }
.sc-notice { margin-top: 8px; font-size: 11.5px; line-height: 16px; color: var(--dsw-alias-state-warn-primary); }

.sc-mini {
  position: fixed;
  z-index: 2147482000;
  box-sizing: border-box;
  width: max-content;
  min-width: 4.4em;
  max-width: 14em;
  overflow: hidden;
  isolation: isolate;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: .5em;
  box-shadow: 0 12px 30px rgba(0, 0, 0, .24);
  cursor: grab;
  user-select: none;
  touch-action: none;
}
.sc-mini[data-dragging='true'] { cursor: grabbing; }
.sc-mini-body { position: relative; z-index: 2; display: flex; flex-direction: column; justify-content: center; min-width: 0; padding: .42em .54em .46em; }
.sc-mini-time { font-size: 1em; font-weight: 300; line-height: 1.05; letter-spacing: -.03em; font-variant-numeric: tabular-nums; font-feature-settings: 'tnum' 1; white-space: nowrap; }
.sc-mini-sub { margin-top: .18em; padding-right: calc(var(--sc-mini-tools, 58px) + .3em); overflow: hidden; font-size: var(--sc-mini-sub, 10.5px); line-height: 1.4; letter-spacing: .02em; opacity: .7; white-space: nowrap; text-overflow: ellipsis; }
.sc-mini-tools { position: absolute; bottom: calc(var(--sc-mini-btn, 20px) * .28); right: calc(var(--sc-mini-btn, 20px) * .95); z-index: 3; display: flex; gap: .12em; opacity: 0; transition: opacity .16s ease; }
.sc-mini:hover .sc-mini-tools, .sc-mini:focus-within .sc-mini-tools { opacity: 1; }
.sc-mini-btn {
  width: var(--sc-mini-btn, 20px);
  height: var(--sc-mini-btn, 20px);
  padding: 0;
  border: 0;
  border-radius: .3em;
  background: color-mix(in srgb, currentColor 16%, transparent);
  color: inherit;
  font: inherit;
  font-size: calc(var(--sc-mini-btn, 20px) * .5);
  line-height: var(--sc-mini-btn, 20px);
  cursor: pointer;
}
.sc-mini-btn:hover { background: color-mix(in srgb, currentColor 28%, transparent); }
.sc-mini-btn:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }
.sc-mini-grip {
  position: absolute;
  right: 0;
  bottom: 0;
  z-index: 4;
  width: calc(var(--sc-mini-btn, 20px) * .95);
  height: calc(var(--sc-mini-btn, 20px) * .95);
  cursor: nwse-resize;
  touch-action: none;
  color: inherit;
  opacity: 0;
  transition: opacity .16s ease;
}
.sc-mini:hover .sc-mini-grip, .sc-mini[data-dragging='true'] .sc-mini-grip { opacity: .6; }
.sc-mini-grip::before {
  content: '';
  position: absolute;
  right: 4px;
  bottom: 4px;
  width: 7px;
  height: 7px;
  border-right: 1.5px solid currentColor;
  border-bottom: 1.5px solid currentColor;
  border-radius: 0 0 2px 0;
}

.sc-fs {
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  pointer-events: auto;
}
.sc-fs-stage { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; padding: 0 5vw; text-align: center; will-change: transform; }
.sc-fs-time {
  display: flex;
  align-items: baseline;
  gap: .04em;
  font-size: clamp(64px, min(17vw, 28vh), 400px);
  font-weight: 300;
  line-height: .96;
  letter-spacing: -.04em;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  font-feature-settings: 'tnum' 1;
}
.sc-fs-time .sc-time-sec { font-size: .5em; opacity: .6; }
.sc-fs-sub { margin-top: clamp(12px, 2.4vh, 26px); font-size: clamp(13px, 1.8vh, 20px); line-height: 1.4; letter-spacing: .06em; opacity: .62; }
.sc-fs-sub-top { margin-top: 0; margin-bottom: clamp(12px, 2.4vh, 26px); }
.sc-fs[data-done='true'] .sc-fs-time { animation: sc-pulse 1.7s ease-in-out infinite; }
/* 全屏底部：和首页图标栏同款的胶囊（圆角、毛玻璃、无边框按钮） */
.sc-fs-bar {
  position: absolute;
  left: 50%;
  bottom: calc(14px + env(safe-area-inset-bottom, 0px));
  z-index: 4;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px;
  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, currentColor 7%, transparent);
  backdrop-filter: blur(18px) saturate(1.3);
  -webkit-backdrop-filter: blur(18px) saturate(1.3);
  opacity: 1;
  pointer-events: auto;
  transform: translateX(-50%);
  transition: opacity .3s ease;
}
.sc-fs-bar[data-show='false'] { opacity: 0; pointer-events: none; }
.sc-fs-bar .sc-seg { position: static; }
.sc-fs-size { display: flex; gap: 4px; }
.sc-fs-bar .sc-btn {
  min-width: 42px;
  height: 42px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font-size: 14px;
}
.sc-fs-bar .sc-btn:hover { background: color-mix(in srgb, currentColor 10%, transparent); }
.sc-fs-bar .sc-btn:active { background: color-mix(in srgb, currentColor 16%, transparent); }
.sc-fs-bar .sc-btn-primary {
  background: color-mix(in srgb, currentColor 16%, transparent);
  color: inherit;
  font-weight: 600;
}
.sc-fs-progress { position: absolute; left: 0; bottom: 0; z-index: 3; height: 2px; background: currentColor; opacity: .35; transition: width .24s linear; }
.sc-fs-hint { position: absolute; left: 50%; bottom: 84px; z-index: 3; color: inherit; font-size: 11.5px; letter-spacing: .04em; opacity: .28; transform: translateX(-50%); pointer-events: none; }

@media (prefers-reduced-motion: reduce) {
  .sc-tint, .sc-wp, .sc-progress > i, .sc-fs-progress, .sc-fs-bar { transition: none; }
  .sc-surface[data-done='true'] .sc-time, .sc-fs[data-done='true'] .sc-fs-time { animation: none; }
  .sc-flip-flap, .sc-roll-track, .sc-fade i { animation-duration: .01s; animation-delay: 0s; }
}
`;

    /* ------------------------------------------------------------- activation */

    function apply(ctx) {
      const safe = function (label, run) {
        try {
          return run();
        } catch (error) {
          console.error('[study-clock] ' + label + ' failed', error);
          return undefined;
        }
      };

      safe('styles', function () {
        ctx.effect(function () {
          const element = document.createElement('style');
          element.setAttribute('data-study-clock', '1');
          element.textContent = CSS;
          document.head.appendChild(element);
          return function () {
            element.remove();
          };
        }, 'study-clock: styles');
      });

      let t = fallbackT;

      safe('dictionaries', function () {
        ctx.effect(function () {
          return ctx.locale.register(NS, DICT);
        }, 'study-clock: dictionaries');
        t = ctx.locale.bind(NS);
      });

      openPanel = function () {
        try {
          const layout = typeof ctx.get === 'function' ? ctx.get('layout') : undefined;
          if (layout && typeof layout.selectPanel === 'function') layout.selectPanel(NS);
        } catch (error) {
          /* opening the panel from the mini window is optional */
        }
      };

      const readLang = function () {
        try {
          const snapshot = ctx.locale.getLocale();
          lang = snapshot && snapshot.active === 'en' ? 'en' : 'zh';
        } catch (error) {
          lang = 'zh';
        }
      };
      safe('language', function () {
        readLang();
        ctx.effect(function () {
          return ctx.locale.subscribe(readLang);
        }, 'study-clock: language');
      });

      safe('countdown engine', function () {
        ctx.effect(function () {
          if (ctx.timer && typeof ctx.timer.interval === 'function') {
            return ctx.timer.interval(function () { store.tick(); }, 500);
          }
          const id = window.setInterval(function () { store.tick(); }, 500);
          return function () { window.clearInterval(id); };
        }, 'study-clock: countdown engine');
      });

      safe('sidebar entry', function () {
        ctx.slots.inject('sidebar.panellist', function () {
          return ctx.slots.register({
            name: 'sidebar.panellist',
            id: NS,
            order: 30,
            label: function () { return t('panel.title'); },
            locale: NS,
          }, SidebarIcon);
        });
      });

      safe('panel', function () {
        ctx.slots.inject('main', function () {
          return ctx.slots.register({
            name: 'main',
            key: NS,
            locale: NS,
          }, Panel);
        });
      });

      safe('fullscreen layer', function () {
        ctx.slots.inject('shell.overlay', function () {
          return ctx.slots.register({
            name: 'shell.overlay',
            id: 'study-clock-fullscreen',
            order: 20,
            locale: NS,
          }, FullscreenLayer);
        });
      });

      safe('mini window', function () {
        ctx.slots.inject('shell.overlay', function () {
          return ctx.slots.register({
            name: 'shell.overlay',
            id: 'study-clock-mini',
            order: 21,
            locale: NS,
          }, MiniClock);
        });
      });

      startBatteryWatch();
      calibrateGlyphShift();
      if (typeof document !== 'undefined' && document.fonts && document.fonts.ready && document.fonts.ready.then) {
        document.fonts.ready.then(function () { calibrateGlyphShift(); }).catch(function () {});
      }

      if (typeof console !== 'undefined' && console.info) {
        console.info('[study-clock] client half activated');
      }
    }

export { apply, store, setHostExtra };
