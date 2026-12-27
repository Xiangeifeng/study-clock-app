import React from 'react';
import { store } from './clock.js';

const h = React.createElement;

const ICON_PROPS = {
  viewBox: '0 0 24 24',
  width: 21,
  height: 21,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

function Icon(props) {
  const kind = props.kind;
  if (kind === 'clock') {
    return h('svg', ICON_PROPS, h('circle', { cx: 12, cy: 12, r: 8.3 }), h('path', { d: 'M12 7.3V12l3.1 1.9' }));
  }
  if (kind === 'timer') {
    return h(
      'svg',
      ICON_PROPS,
      h('circle', { cx: 12, cy: 13.4, r: 7.4 }),
      h('path', { d: 'M12 10.2v3.6' }),
      h('path', { d: 'M9.6 3.6h4.8' }),
    );
  }
  if (kind === 'look') {
    return h(
      'svg',
      ICON_PROPS,
      h('circle', { cx: 12, cy: 12, r: 8.3 }),
      h('path', { d: 'M12 3.7a8.3 8.3 0 0 0 0 16.6z', fill: 'currentColor', stroke: 'none', opacity: 0.85 }),
    );
  }
  return h(
    'svg',
    ICON_PROPS,
    h('path', { d: 'M4 9.2V4h5.2' }),
    h('path', { d: 'M14.8 4H20v5.2' }),
    h('path', { d: 'M20 14.8V20h-5.2' }),
    h('path', { d: 'M9.2 20H4v-5.2' }),
  );
}

function scrollTo(id) {
  const scroller = document.querySelector('.sc-scroll');
  const target = document.getElementById(id);
  if (!scroller || !target) return;
  const top =
    target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 14;
  scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
}

function scrollTop() {
  const scroller = document.querySelector('.sc-scroll');
  if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * 底部图标栏：时钟 / 倒计时 / 外观 / 全屏。
 */
export function Dock() {
  const state = React.useSyncExternalStore(store.subscribe, store.get, store.get);

  const goClock = function () {
    scrollTop();
    if (store.get().screen === 'settings') {
      store.set({ screen: 'clock', mode: 'clock' });
    } else {
      store.set({ mode: 'clock' });
      scrollTop();
    }
  };

  const goTimer = function () {
    if (store.get().screen === 'settings') {
      store.set({ screen: 'clock', mode: 'countdown' });
      return;
    }
    store.set({ mode: 'countdown' });
    scrollTo('sc-timer');
  };

  const items = [
    { kind: 'clock', label: '时钟', on: state.mode === 'clock' && state.screen !== 'settings', action: goClock },
    { kind: 'timer', label: '倒计时', on: state.mode === 'countdown' && state.screen !== 'settings', action: goTimer },
    {
      kind: 'look',
      label: '设置',
      on: state.screen === 'settings',
      action: function () {
        if (store.get().screen === 'settings') store.set({ screen: 'clock' });
        else store.set({ screen: 'settings' });
      },
    },
    {
      kind: 'full',
      label: state.fullscreen ? '退出' : '全屏',
      on: state.fullscreen,
      action: function () { store.set({ fullscreen: !store.get().fullscreen }); },
    },
  ];

  return h(
    'nav',
    { className: 'sc-dock', 'aria-label': '快捷操作' },
    h(
      'div',
      { className: 'sc-dock-inner' },
      items.map(function (item) {
        return h(
          'button',
          {
            key: item.kind,
            type: 'button',
            className: 'sc-dock-btn',
            'data-on': item.on ? 'true' : 'false',
            'aria-label': item.label,
            onClick: item.action,
          },
          h(Icon, { kind: item.kind }),
          h('span', null, item.label),
        );
      }),
    ),
  );
}
