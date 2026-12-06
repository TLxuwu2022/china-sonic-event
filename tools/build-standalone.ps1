# ============================================================
# 打包脚本：把 events\ 下的三个页面各自打包成「全内嵌」HTML
#   standalone\main.html     即将开催 · 进行中
#   standalone\future.html   筹备中 · 未来活动
#   standalone\history.html  已结束 · 往期活动
# 三个文件放在同一目录，用侧边按钮互相跳转。
# 用法：powershell -NoProfile -ExecutionPolicy Bypass -File tools\build-standalone.ps1
# 改完 data\events.js 后重跑一次即可。
# ============================================================

$root = Split-Path -Parent $PSScriptRoot

$pages = @('main.html', 'future.html', 'history.html')

function Get-DataUri([string]$path, [string]$mime) {
    if (-not (Test-Path -LiteralPath $path)) { throw "Missing image: $path" }
    $bytes = [IO.File]::ReadAllBytes($path)
    if (-not $mime) { $mime = 'image/png' }
    return "data:$mime;base64," + [Convert]::ToBase64String($bytes)
}

# ---------- 先把所有图片转成 data URI ----------
$arrowUri      = Get-DataUri (Join-Path $root 'pictures\arrow.png')
$posterUri     = Get-DataUri (Join-Path $root 'pictures\event01.png')
$titleUri      = Get-DataUri (Join-Path $root 'pictures\title.png')
$button1Uri    = Get-DataUri (Join-Path $root 'pictures\button1.png')
$button2Uri    = Get-DataUri (Join-Path $root 'pictures\button2.png')
$button3Uri    = Get-DataUri (Join-Path $root 'pictures\button3.png')
$faviconUri    = Get-DataUri (Join-Path $root 'pictures\favicon.ico') 'image/x-icon'

# 往期活动印章图（可能还没放，允许缺失）
$stampPath     = Join-Path $root 'pictures\新建画布1.png'
$stampUri      = if (Test-Path -LiteralPath $stampPath) { Get-DataUri $stampPath } else { '' }

# ---------- 读取源文件 ----------
$cssText    = [IO.File]::ReadAllText((Join-Path $root 'style.css'))
# CSS 里引用的背景图也要内嵌，否则单文件版会 404
$bgUri      = Get-DataUri (Join-Path $root 'pictures\bg-page.jpg') 'image/jpeg'
$cssText    = $cssText.Replace('pictures/bg-page.jpg', $bgUri)
$eventsText = [IO.File]::ReadAllText((Join-Path $root 'data\events.js'))
$appText    = [IO.File]::ReadAllText((Join-Path $root 'js\app.js'))

# 脚本里拼出来的图片路径，也换成内嵌数据
$appText    = $appText.Replace('"pictures/arrow.png"', '"' + $arrowUri + '"')
if ($stampUri) {
    $appText = $appText.Replace('"pictures/新建画布1.png"', '"' + $stampUri + '"')
}
$eventsInline = $eventsText
# 把活动数据里引用的每张海报都换成内嵌数据（支持后台导入的新图）
$imgRefs = [regex]::Matches($eventsText, '"pictures/([^"]+)"')
foreach ($m in $imgRefs) {
    $rel = 'pictures/' + $m.Groups[1].Value
    $abs = Join-Path $root ($rel -replace '/', '\')
    if (Test-Path -LiteralPath $abs) {
        $uri = Get-DataUri $abs
        $eventsInline = $eventsInline.Replace('"' + $rel + '"', '"' + $uri + '"')
    } else {
        Write-Host ("  [warn] poster missing: " + $rel)
    }
}

$outDir = Join-Path $root 'standalone'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$utf8 = New-Object System.Text.UTF8Encoding($false)

Write-Host ("events: {0} -> {1} chars" -f $eventsText.Length, $eventsInline.Length)

foreach ($name in $pages) {

    $html = [IO.File]::ReadAllText((Join-Path $root "events\$name"))

    $html = $html.Replace('<link rel="stylesheet" href="../style.css">', "<style>`n$cssText`n</style>")
    $html = $html.Replace('<script src="../data/events.js"></script>', "<script>`n$eventsInline`n</script>")
    $html = $html.Replace('<script src="../js/app.js"></script>', "<script>`n$appText`n</script>")

    $html = $html.Replace('../pictures/title.png', $titleUri)
    $html = $html.Replace('../pictures/button1.png', $button1Uri)
    $html = $html.Replace('../pictures/button2.png', $button2Uri)
$html = $html.Replace('../pictures/button3.png', $button3Uri)
    $html = $html.Replace('../pictures/favicon.ico', $faviconUri)

    # 单文件版与页面平级，站点根前缀去掉
    $html = $html.Replace('window.SITE_ROOT = "../"', 'window.SITE_ROOT = ""')

    # 分享版没有后台，去掉页脚里的编辑入口
    $html = $html.Replace('<a class="admin-link" href="../manage/menu.html">编辑登录</a>', '')

    $dest = Join-Path $outDir $name
    [IO.File]::WriteAllText($dest, $html, $utf8)
    Write-Host ("built {0}  ({1} KB)" -f $name, [math]::Round((Get-Item -LiteralPath $dest).Length / 1KB, 1))
}

Write-Host "done: $outDir"
