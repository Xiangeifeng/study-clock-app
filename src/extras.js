import { Capacitor } from '@capacitor/core';
import { Device } from '@capacitor/device';
import { ScreenOrientation } from '@capacitor/screen-orientation';
import { StatusBar } from '@capacitor/status-bar';
import lunarPkg from 'lunar-javascript';

const { Solar } = lunarPkg;

const ZH_MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];

/**
 * 农历日期：冬月初三 / 冬月初三 大雪 / 冬月初三 春节
 */
export function lunarText(date) {
  try {
    const lunar = Solar.fromDate(date).getLunar();
    const month = lunar.getMonth();
    const monthName = ZH_MONTHS[Math.abs(month) - 1] + '月';
    const leap = month < 0 ? '闰' : '';
    const day = lunar.getDayInChinese();

    let suffix = '';
    try {
      const festivals = lunar.getFestivals() || [];
      if (festivals.length > 0) suffix = festivals[0];
    } catch (error) {
      /* 无节日 */
    }
    if (!suffix) {
      try {
        suffix = lunar.getJieQi() || '';
      } catch (error) {
        /* 无节气 */
      }
    }

    return leap + monthName + day + (suffix ? ' ' + suffix : '');
  } catch (error) {
    return '';
  }
}

let cachedBattery = '';

async function refreshBattery() {
  try {
    if (Capacitor.isNativePlatform()) {
      const info = await Device.getBatteryInfo();
      const level = Number(info.batteryLevel);
      if (Number.isFinite(level) && level >= 0) {
        const percent = Math.round(level * 100);
        cachedBattery = percent + '%';
        return;
      }
    }
  } catch (error) {
    /* 走网页兜底 */
  }

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.getBattery === 'function') {
      const manager = await navigator.getBattery();
      cachedBattery = Math.round(manager.level * 100) + '%';
      return;
    }
  } catch (error) {
    /* 不支持 */
  }

  cachedBattery = '';
}

export function batteryText() {
  return cachedBattery;
}

export function startBatteryPolling(intervalMs = 30000) {
  refreshBattery();
  const timer = setInterval(refreshBattery, intervalMs);
  return function () {
    clearInterval(timer);
  };
}

/**
 * 全屏时隐藏状态栏，退出时恢复。
 */
export async function applyFullscreenChrome(on) {
  if (!Capacitor.isNativePlatform()) return;
  try {
    if (on) await StatusBar.hide();
    else await StatusBar.show();
  } catch (error) {
    /* 忽略 */
  }
}

/**
 * 应用屏幕方向：auto 解除锁定，portrait / landscape 锁定。
 */
export async function applyOrientation(mode) {
  if (Capacitor.isNativePlatform()) {
    try {
      if (mode === 'auto') await ScreenOrientation.unlock();
      else await ScreenOrientation.lock({ orientation: mode });
      return;
    } catch (error) {
      /* 落到网页兜底 */
    }
  }

  try {
    if (mode === 'auto') {
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
    } else if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock(mode);
    }
  } catch (error) {
    /* 网页端只在全屏时允许锁定，失败就忽略 */
  }
}
