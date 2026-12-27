# 自习时钟 · Study Clock

一个为「放下手机专心学习」而做的全屏时钟 App：纯时钟界面、可调字号、「翻页」数字效果、画中画小窗、省电模式。

- **平台**：Android（Capacitor 打包）；网页版可直接用浏览器打开
- **体积**：release APK 约 1 MB
- **离线**：不联网、不收集任何数据，所有设置存在本地

<p align="center">
  <img src="docs/screenshots/clock.png" width="30%" alt="时钟界面">
  <img src="docs/screenshots/countdown.png" width="30%" alt="倒计时">
  <img src="docs/screenshots/settings.png" width="30%" alt="设置">
</p>

## 功能

**主界面**
- 纯时钟铺满整屏，无标题栏、无多余元素，状态栏隐藏（沉浸显示）
- 底部浮动图标栏：时钟 / 倒计时 / 设置 / 全屏
- 日期行：公历 + 农历（含节气与传统节日）+ 电量百分比

**渲染效果**

| 效果 | 说明 |
|---|---|
| 经典 | 纯文字，系统字体 |
| 翻页 | 两位一张卡、三张卡；可选「滑动 / 翻盖 / 无」三种翻页动画 |
| 滚动 | 里程表式滚动 |
| 渐隐 | 淡入淡出 |
| 描边 | 空心大字 |

**倒计时**
- 预设 5 / 15 / 25 / 45 / 60 / 90 分钟，也可自定义时:分:秒
- 精确到秒，进度条，结束提示与提示音
- 切到后台时下发系统通知提醒，回到前台自动撤销

**显示与外观**
- 背景色（预设色板 / 取色器 / 跟随系统深浅色）
- 壁纸导入（可调透明度和模糊）
- 字体大小（滑条 + 自动适应窗口，溢出会自动回缩）
- 12 / 24 小时制、时间格式、日期 / 农历 / 电量开关
- 防烧屏（背景缓慢漂移 + 时间位置轻微抖动）
- **省电模式**：关闭翻页动画、背景漂移、壁纸模糊，CPU 占用约减半

**小窗 / 全屏**
- 离开 App 自动进入画中画（Android PiP），小窗内只显示时间
- 全屏模式：横屏大字、底部同款胶囊可调字号
- 屏幕常亮（`FLAG_KEEP_SCREEN_ON` + `navigator.wakeLock` 双保险）

## 安装

从 [GitHub Releases](https://github.com/Xiangeifeng/study-clock-app/releases/latest) 下载 APK 安装即可（Android 8.0 以上）。

注意：v1.0.8 使用新的 release 签名密钥；若手机上已有其他签名的旧版本，需要先卸载再安装。

也可以直接从源码构建，见下方「打 release APK」。

## 本地开发

需要 Node.js 24+（Capacitor CLI 要求；已在 24.22.3 测试）；打 Android 包另外需要 JDK 21 与 Android SDK。

```powershell
powershell -ExecutionPolicy Bypass -File dev.ps1 serve     # 网页版预览 http://127.0.0.1:4173/
powershell -ExecutionPolicy Bypass -File dev.ps1 build     # 构建网页产物到 dist/
powershell -ExecutionPolicy Bypass -File dev.ps1 sync      # 构建并同步到 android/
powershell -ExecutionPolicy Bypass -File dev.ps1 apk       # debug APK
powershell -ExecutionPolicy Bypass -File dev.ps1 release   # 已签名 release APK
```

`dev.ps1` 优先使用环境变量 `DSH_NODE`，否则使用 `PATH` 中的 node；esbuild 的 JS API 被环境拦截时会自动退回 CLI。

## 打 release APK

### 1. 准备签名密钥（只需一次）

```bash
keytool -genkeypair -v -keystore android/study-clock-release.jks \
  -alias study-clock -keyalg RSA -keysize 4096 -validity 10000
```

> 密钥库是 PKCS12 格式，**key 密码必须与 store 密码相同**，否则打包会报
> `Given final block not properly padded`。
>
> 这个 `.jks` 和密码请务必备份：Android 要求同一签名的包才能升级，密钥丢失就无法再发新版。

### 2. 填写密码文件

`android/keystore.properties`（已在 `.gitignore` 中）：

```properties
STOREPASS=你的密码
KEYPASS=同一个密码
STORE_FILE=study-clock-release.jks
KEY_ALIAS=study-clock
```

### 3. 一键构建

```powershell
powershell -ExecutionPolicy Bypass -File dev.ps1 release
```

产物：`release/study-clock-<版本号>.apk`

版本号在 `android/app/build.gradle` 里改：`versionCode` 每次 +1，`versionName` 按语义化版本更新。

### 可选：GitHub Actions

仓库里带了 `.github/workflows/build.yml`：推送 main 会自动构建（APK 作为 Actions artifact 上传），打 `v*` 标签会额外把 APK 附到 Release。
需要在仓库 Secrets 里配置 `KEYSTORE_BASE64`（密钥库的 base64）、`KEYSTORE_PASSWORD`、`KEY_ALIAS` 才能生成已签名 APK。

## 目录结构

```
src/               应用源码
  clock.js         由插件源码生成的时钟组件（请勿手改）
  main.js          入口、宿主能力注入
  dock.js          底部图标栏
  extras.js        农历 / 电量 / 方向 / 状态栏
  notifications.js 后台倒计时通知
  app.css          主题变量与样式
scripts/           生成与构建脚本
docs/screenshots/  README 用截图
android/           Capacitor Android 工程
dist/              构建产物（已忽略）
```

## 隐私

- 不联网、无分析统计、无广告
- 所有设置只存在本地 `localStorage`
- 壁纸仅在本机读取，不会上传

## 更新日志

见 [CHANGELOG.md](CHANGELOG.md)。

## 许可证

[MIT](LICENSE)

字体说明：翻页数字使用 Barlow Condensed（SIL Open Font License，见 `docs/licenses/barlow-condensed-OFL.txt`），其余使用系统字体。
