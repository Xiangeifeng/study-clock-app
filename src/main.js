import React from 'react';
import ReactDOM from 'react-dom/client';
import './app.css';
import { apply, store, setHostExtra } from './clock.js';
import { attachCountdownNotifications } from './notifications.js';
import { lunarText, batteryText, startBatteryPolling, applyOrientation, applyFullscreenChrome } from './extras.js';
import { Dock } from './dock.js';

/* ------------------------------------------------------------ host adapter */

const components = {};
const disposers = [];

const ctx = {
  effect(fn) {
    const dispose = fn();
    if (typeof dispose === 'function') disposers.push(dispose);
    return dispose;
  },
  get(name) {
    if (name === 'layout') {
      return {
        selectPanel() {
          const scroller = document.querySelector('.sc-scroll');
          if (scroller && typeof scroller.scrollTo === 'function') {
            scroller.scrollTo({ top: 0, behavior: 'smooth' });
          }
        },
      };
    }
    return undefined;
  },
  locale: {
    register() {
      return function () {};
    },
    bind() {
      return function (key) {
        return key;
      };
    },
    getLocale() {
      const language = (typeof navigator !== 'undefined' && navigator.language) || 'zh';
      return { active: String(language).toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en' };
    },
    subscribe() {
      return function () {};
    },
  },
  timer: {
    interval(fn, ms) {
      const id = window.setInterval(fn, ms);
      return function () {
        window.clearInterval(id);
      };
    },
  },
  slots: {
    inject(key, callback) {
      const dispose = callback();
      if (typeof dispose === 'function') disposers.push(dispose);
      return function () {};
    },
    register(options, component) {
      const key = options.name + '#' + (options.id || options.key);
      components[key] = component;
      return function () {};
    },
  },
};

apply(ctx);

/* -------------------------------------------------------------------- mount */

const Panel = components['main#study-clock'];
const Fullscreen = components['shell.overlay#study-clock-fullscreen'];
const Mini = components['shell.overlay#study-clock-mini'];

function App() {
  return React.createElement(
    'div',
    { className: 'sc-app' },
    React.createElement(Panel, null),
    React.createElement(Dock, null),
    React.createElement(Fullscreen, null),
    React.createElement(Mini, null),
  );
}

const container = document.getElementById('root');
const root = ReactDOM.createRoot(container);
root.render(React.createElement(App, null));

/* --------------------------------------------- background countdown alert */

attachCountdownNotifications(store);

/* ------------------------------------------------- lunar date and battery */

startBatteryPolling();

/* 进入画中画时强制回到纯时钟界面 */
if (typeof MutationObserver !== 'undefined') {
  const pipWatch = new MutationObserver(function () {
    if (document.documentElement.classList.contains('is-pip') && store.get().screen !== 'clock') {
      store.set({ screen: 'clock' });
    }
  });
  pipWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}

/* 整个 App 都隐藏状态栏，保持沉浸（和主界面一致） */
function syncImmersive() {
  applyFullscreenChrome(true);
}

/* 全屏时把首页的底部图标栏换成全屏自己的同款胶囊 */
function syncFullscreenClass() {
  document.documentElement.classList.toggle('is-fullscreen', store.get().fullscreen === true);
}
store.subscribe(syncFullscreenClass);
syncFullscreenClass();
setHostExtra({
  lunar: lunarText,
  battery: batteryText,
  orientation: applyOrientation,
  fullscreen: syncImmersive,
  /* App 有自己的底部图标栏（dock.js），让插件不要重复渲染 */
  ownDock: true,
});
syncImmersive();

/* 触屏设备：隐藏只对桌面有意义的提示文字 */
if (typeof window !== 'undefined' && (('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0)) {
  document.body.classList.add('is-touch');
}

/* ------------------------------------------------------- keep screen awake */

let wakeLock = null;

async function acquireWakeLock() {
  if (typeof navigator === 'undefined' || !navigator.wakeLock) return;
  if (document.visibilityState !== 'visible' || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', function () {
      wakeLock = null;
    });
  } catch (error) {
    wakeLock = null;
  }
}

function releaseWakeLock() {
  if (!wakeLock) return;
  try {
    wakeLock.release();
  } catch (error) {
    /* released already */
  }
  wakeLock = null;
}

window.addEventListener('pointerdown', acquireWakeLock);
window.addEventListener('keydown', acquireWakeLock);
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'visible') acquireWakeLock();
  else releaseWakeLock();
});
acquireWakeLock();
