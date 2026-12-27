<#
  自习时钟 · 本地任务脚本
  用法：  powershell -ExecutionPolicy Bypass -File dev.ps1 <serve|build|watch|sync|apk|android|doctor>
  或直接双击同目录的 run.cmd / build.cmd / build-apk.cmd
#>
[CmdletBinding()]
param(
    [ValidateSet('serve', 'build', 'watch', 'sync', 'apk', 'release', 'android', 'doctor')]
    [string]$Task = 'serve'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSCommandPath
Set-Location $root

function Find-Node {
    if ($env:DSH_NODE -and (Test-Path $env:DSH_NODE)) { return $env:DSH_NODE }
    $onPath = Get-Command node -ErrorAction SilentlyContinue
    if ($onPath) { return $onPath.Source }
    return $null
}

$node = Find-Node
if (-not $node) {
    Write-Host '找不到 node。' -ForegroundColor Red
    Write-Host '装一个 Node.js LTS（推荐），或者设置环境变量 DSH_NODE 指向 node.exe。'
    Read-Host '按回车退出'
    exit 1
}

$capCli = 'node_modules/@capacitor/cli/bin/capacitor'

function Invoke-Build {
    & $node 'build.mjs'
    if ($LASTEXITCODE -eq 0) {
        # 必须同步到 android/，否则 APK 里打包的是旧资源
        & $node $capCli 'sync' 'android' | Out-Null
        return $true
    }

    # 某些受限环境不允许 esbuild 的 JS API 起子进程，退回 CLI
    Write-Host 'JS API 构建失败，改用 esbuild CLI…' -ForegroundColor Yellow
    $esbuild = 'node_modules/esbuild/bin/esbuild'
    if (-not (Test-Path $esbuild)) { return $false }
    & $node $esbuild 'src/main.js' '--bundle' '--minify' '--format=iife' '--target=es2020' '--loader:.woff2=file' '--define:process.env.NODE_ENV=\"production\"' '--outfile=dist/app.js'
    return ($LASTEXITCODE -eq 0)
}

function Initialize-AndroidEnv {
    if (-not $env:ANDROID_HOME -and $env:ANDROID_SDK_ROOT) { $env:ANDROID_HOME = $env:ANDROID_SDK_ROOT }
    if (-not $env:ANDROID_HOME) {
        $defaultSdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
        if (Test-Path $defaultSdk) { $env:ANDROID_HOME = $defaultSdk }
    }
    if (-not $env:JAVA_HOME) {
        Write-Host '未设置 JAVA_HOME，请先安装 JDK 21 并设置 JAVA_HOME。' -ForegroundColor Red
        exit 1
    }
    if (-not $env:ANDROID_HOME) {
        Write-Host '未找到 Android SDK，请安装并设置 ANDROID_HOME。' -ForegroundColor Red
        exit 1
    }
    $env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
}

switch ($Task) {
    'serve' {
        $port = 4173
        Write-Host ''
        Write-Host ('  自习时钟 → http://127.0.0.1:' + $port + '/') -ForegroundColor Green
        Write-Host '  关掉这个窗口就停止服务' -ForegroundColor DarkGray
        Write-Host ''
        Start-Sleep -Milliseconds 600
        try { Start-Process ('http://127.0.0.1:' + $port + '/') | Out-Null } catch { }
        & $node 'scripts/serve.mjs' $port
    }
    'build' {
        if (Invoke-Build) { Write-Host '构建完成：dist/app.js' -ForegroundColor Green }
        else { Write-Host '构建失败' -ForegroundColor Red }
    }
    'watch' {
        Write-Host '监听 src/ 变更，改完刷新浏览器即可（Ctrl+C 退出）' -ForegroundColor DarkGray
        & $node 'build.mjs' --watch --dev
    }
    'sync' {
        if (Invoke-Build) { & $node $capCli 'sync' } else { Write-Host '构建失败，跳过 sync' -ForegroundColor Red }
    }
    'android' {
        & $node $capCli 'open' 'android'
    }
    'apk' {
        Initialize-AndroidEnv
        if (-not (Invoke-Build)) {
            Write-Host 'Web 构建失败，已中止' -ForegroundColor Red
            exit 1
        }

        Push-Location 'android'
        try {
            & .\gradlew.bat 'assembleDebug' '--no-daemon' '--no-watch-fs' '--console=plain'
            if ($LASTEXITCODE -eq 0) {
                $apk = 'app\build\outputs\apk\debug\app-debug.apk'
                $full = (Resolve-Path $apk).Path
                Write-Host ''
                Write-Host ('APK 已生成：' + $full) -ForegroundColor Green
                Write-Host ('大小：' + [math]::Round((Get-Item $full).Length / 1MB, 1) + ' MB')
                try { Start-Process explorer.exe ('/select,"' + $full + '"') | Out-Null } catch { }
            } else {
                Write-Host 'APK 构建失败' -ForegroundColor Red
            }
        } finally {
            Pop-Location
        }
    }
    'release' {
        Initialize-AndroidEnv
        if (-not (Test-Path 'android\keystore.properties')) {
            Write-Host '缺少 android\keystore.properties，无法签名（见 README 的 release 说明）' -ForegroundColor Red
            exit 1
        }
        if (-not (Invoke-Build)) {
            Write-Host 'Web 构建失败，已中止' -ForegroundColor Red
            exit 1
        }

        Push-Location 'android'
        try {
            & .\gradlew.bat 'assembleRelease' '--no-daemon' '--no-watch-fs' '--console=plain'
            if ($LASTEXITCODE -eq 0) {
                $ver = '1.0.0'
                $m = Select-String -Path 'app\build.gradle' -Pattern 'versionName "([^"]+)"'
                if ($m) { $ver = $m.Matches[0].Groups[1].Value }
                $src = 'app\build\outputs\apk\release\app-release.apk'
                New-Item -ItemType Directory -Force -Path '..\release' | Out-Null
                $dest = Join-Path '..\release' ("study-clock-$ver.apk")
                Copy-Item $src $dest -Force
                $full = (Resolve-Path $dest).Path
                Write-Host ''
                Write-Host ('已签名 APK：' + $full) -ForegroundColor Green
                Write-Host ('大小：' + [math]::Round((Get-Item $full).Length / 1MB, 2) + ' MB')
            } else {
                Write-Host '构建失败' -ForegroundColor Red
                exit 1
            }
        } finally {
            Pop-Location
        }
        exit 0
    }
    'doctor' {
        Write-Host ''
        Write-Host ('  node      : ' + $node)
        & $node --version
        $java = Get-Command java -ErrorAction SilentlyContinue
        if ($java) { Write-Host ('  java      : ' + $java.Source) } else { Write-Host '  java      : 未安装（编译 Android 需要 JDK 21）' -ForegroundColor Yellow }
        if ($env:ANDROID_HOME) { Write-Host ('  ANDROID_HOME : ' + $env:ANDROID_HOME) } else { Write-Host '  ANDROID_HOME : 未设置（需要 Android SDK）' -ForegroundColor Yellow }
        Write-Host ('  dist      : ' + (Test-Path 'dist/app.js'))
        Write-Host ('  android   : ' + (Test-Path 'android/app/build.gradle'))
        foreach ($apk in @('android/app/build/outputs/apk/debug/app-debug.apk', 'android/app/build/outputs/apk/release/app-release-unsigned.apk')) {
            if (Test-Path $apk) { Write-Host ('  apk       : ' + $apk) -ForegroundColor Green }
        }
        Write-Host ''
    }
}
