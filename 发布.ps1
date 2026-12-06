# 一键发布：同步数据 → 打包 → 更新 cf-pages → 提交并推送
# 用法：双击 发布.ps1 同名 bat，或在 PowerShell 里跑本脚本

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$git  = "C:\Program Files\Git\cmd\git.exe"

if (-not (Test-Path -LiteralPath $git)) {
    $git = "git"
}

# 找一个能用的 Python
$py = $null
$candidates = @(
    "$env:USERPROFILE\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe",
    "C:\Users\Noth\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe"
)
foreach ($c in $candidates) {
    if (Test-Path -LiteralPath $c) { $py = $c; break }
}
if (-not $py) {
    foreach ($name in @("py", "python", "python3")) {
        $cmd = Get-Command $name -ErrorAction SilentlyContinue
        if ($cmd) { $py = $cmd.Source; break }
    }
}
if (-not $py) {
    Write-Host "找不到 Python，无法同步数据" -ForegroundColor Red
    exit 1
}

Write-Host "1/4 同步 events.json -> events.js …" -ForegroundColor Cyan
& $py (Join-Path $root "tools\sync-events.py")

Write-Host "2/4 打包分享版 …" -ForegroundColor Cyan
& "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root "tools\build-standalone.ps1") | Select-Object -Last 2

Write-Host "3/4 更新 cf-pages …" -ForegroundColor Cyan
$dist = Join-Path $root "cf-pages"
if (-not (Test-Path -LiteralPath $dist)) { New-Item -ItemType Directory -Path $dist | Out-Null }
foreach ($f in @("main.html", "future.html", "history.html")) {
    Copy-Item (Join-Path $root "standalone\$f") (Join-Path $dist $f) -Force
}
Copy-Item (Join-Path $root "standalone\main.html") (Join-Path $dist "index.html") -Force
Copy-Item (Join-Path $root "standalone\main.html") (Join-Path $dist "404.html") -Force
Write-Host "    已更新 5 个文件"

Write-Host "4/4 提交并推送 …" -ForegroundColor Cyan
& $git -C $root add -A
$changes = (& $git -C $root status --porcelain 2>&1)
if (-not $changes) {
    Write-Host "    没有内容变化，跳过提交" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "完成（数据已是最新）" -ForegroundColor Green
    exit 0
}

$stamp = Get-Date -Format "yyyy-MM-dd HH:mm"
& $git -C $root commit -m "update $stamp" 2>&1 | Select-Object -First 2

$hasRemote = (& $git -C $root remote 2>&1)
if ($hasRemote) {
    & $git -C $root push 2>&1 | Select-Object -Last 2
    Write-Host ""
    Write-Host "已推送，Cloudflare Pages 会自动部署" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "还没配置远程仓库，改动已提交到本地" -ForegroundColor Yellow
}
