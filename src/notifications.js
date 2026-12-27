import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { LocalNotifications } from '@capacitor/local-notifications';

const NOTIFICATION_ID = 4101;
const CHANNEL_ID = 'study-clock-countdown';

const isNative = Capacitor.isNativePlatform();

let permissionReady = false;
let channelReady = false;

async function ensureChannel() {
  if (channelReady || !isNative || Capacitor.getPlatform() !== 'android') return;
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: '倒计时结束',
      description: '自习时钟倒计时到点提醒',
      importance: 5,
      visibility: 1,
      vibration: true,
      lights: true,
    });
    channelReady = true;
  } catch (error) {
    /* 渠道已存在时会抛错，忽略 */
  }
}

async function ensurePermission() {
  if (!isNative) return false;
  if (permissionReady) return true;
  try {
    let status = await LocalNotifications.checkPermissions();
    if (status.display !== 'granted') status = await LocalNotifications.requestPermissions();
    permissionReady = status.display === 'granted';
    return permissionReady;
  } catch (error) {
    return false;
  }
}

async function cancelTimer() {
  if (!isNative) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: NOTIFICATION_ID }] });
  } catch (error) {
    /* 没有排程时忽略 */
  }
}

async function scheduleTimer(endsAt) {
  if (!isNative) return;
  if (!Number.isFinite(endsAt) || endsAt <= Date.now()) return;
  if (!(await ensurePermission())) return;
  await ensureChannel();
  await cancelTimer();
  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: NOTIFICATION_ID,
          title: '时间到',
          body: '自习倒计时结束了，休息一下。',
          channelId: CHANNEL_ID,
          schedule: { at: new Date(endsAt), allowWhileIdle: true },
        },
      ],
    });
  } catch (error) {
    /* 排程失败不影响应用内计时 */
  }
}

/**
 * 前台用应用内提示音，退到后台才排程系统通知；回到前台立即撤销未发出的通知。
 * @param {{ get: () => any, subscribe: (fn: () => void) => () => void }} store
 */
export function attachCountdownNotifications(store) {
  if (!isNative) return function () {};

  let scheduledFor = null;
  let disposed = false;
  let lastEndsAt = null;

  const syncBackground = function (background) {
    if (disposed) return;
    const state = store.get();
    const endsAt = state.endsAt;

    if (!background) {
      if (scheduledFor !== null) {
        scheduledFor = null;
        cancelTimer();
      }
      return;
    }

    if (endsAt && endsAt !== scheduledFor) {
      scheduledFor = endsAt;
      scheduleTimer(endsAt);
    }
  };

  const appListener = App.addListener('appStateChange', function (info) {
    syncBackground(!info.isActive);
  });

  const onVisibility = function () {
    syncBackground(document.visibilityState !== 'visible');
  };
  document.addEventListener('visibilitychange', onVisibility);

  const unsubscribe = store.subscribe(function () {
    // 用户刚点了「开始」：此时在前台，趁这个机会申请通知权限
    const state = store.get();
    if (state.endsAt && !lastEndsAt) {
      ensurePermission();
      ensureChannel();
    }
    lastEndsAt = state.endsAt;

    // 后台期间状态被改动（极少见）时同步一次排程
    if (document.visibilityState !== 'visible') syncBackground(true);
  });

  return function () {
    disposed = true;
    document.removeEventListener('visibilitychange', onVisibility);
    unsubscribe();
    cancelTimer();
    if (appListener && typeof appListener.then === 'function') {
      appListener.then(function (handle) {
        if (handle && typeof handle.remove === 'function') handle.remove();
      });
    }
  };
}
