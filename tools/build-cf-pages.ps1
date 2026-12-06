# 生成 Cloudflare Pages 用的部署目录
# 和 standalone 不同：这里图片保持独立文件，HTML 保持轻量

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$root = Split-Path $root -Parent
$dist = Join-Path $root "cf-pages"

Write-Host "清理 cf-pages …"
if (Test-Path -LiteralPath $dist) { Remove-Item $dist -Recurse -Force }
New-Item -ItemType Directory -Path $dist | Out-Null

Write-Host "复制页面 …"
Copy-Item (Join-Path $root "events") (Join-Path $dist "events") -Recurse -Force
Copy-Item (Join-Path $root "js") (Join-Path $dist "js") -Recurse -Force
Copy-Item (Join-Path $root "style.css") (Join-Path $dist "style.css") -Force
New-Item -ItemType Directory -Path (Join-Path $dist "data") | Out-Null
Copy-Item (Join-Path $root "data\events.js") (Join-Path $dist "data\events.js") -Force
Copy-Item (Join-Path $root "pictures") (Join-Path $dist "pictures") -Recurse -Force
Copy-Item (Join-Path $root "pictures\favicon.ico") (Join-Path $dist "favicon.ico") -Force

Write-Host "生成入口页 …"
$index = @'
<!DOCTYPE html>
<html lang="zh">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<meta name="color-scheme" content="only light">
	<meta name="theme-color" content="#7b9ec9">
	<title>中国索尼克线下活动情报</title>
	<link rel="icon" href="/pictures/favicon.ico" sizes="any">
	<meta http-equiv="refresh" content="0; url=/events/main.html">
	<style>html,body{background-color:#7b9ec9;margin:0}</style>
</head>
<body>
	<p style="font:16px/1.6 sans-serif;color:#00103b;text-align:center;margin-top:40vh">
		正在跳转…<a href="/events/main.html">如未跳转请点这里</a>
	</p>
</body>
</html>
'@
[IO.File]::WriteAllText((Join-Path $dist "index.html"), $index, (New-Object System.Text.UTF8Encoding($false)))

# 404 页也走入口
Copy-Item (Join-Path $dist "index.html") (Join-Path $dist "404.html") -Force

$files = Get-ChildItem -LiteralPath $dist -Recurse -File
$size = ($files | Measure-Object -Property Length -Sum).Sum
Write-Host ""
Write-Host ("完成：{0} 个文件，共 {1:N1} MB" -f $files.Count, ($size / 1MB)) -ForegroundColor Green
Write-Host "目录：$dist"
