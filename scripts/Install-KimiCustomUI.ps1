$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$payload = Join-Path $root 'payload'
$settingsPath = Join-Path $root 'settings.json'
$resources = if ($env:KIMI_CODE_RESOURCES) { $env:KIMI_CODE_RESOURCES } else { Join-Path $env:LOCALAPPDATA 'Programs\Kimi Code\resources' }
$desktopDist = Join-Path $resources 'desktop-dist'
$entry = Join-Path $desktopDist 'boot.js'
$target = Join-Path $desktopDist 'kimi-custom-ui'
$backupRoot = Join-Path $root 'backups'
$statePath = Join-Path $backupRoot 'latest.json'
$begin = '/* KIMI_CUSTOM_UI_BEGIN */'
$end = '/* KIMI_CUSTOM_UI_END */'
$pattern = '(?s)\n?/\* KIMI_CUSTOM_UI_BEGIN \*/.*?/\* KIMI_CUSTOM_UI_END \*/\n?'
$utf8 = New-Object Text.UTF8Encoding $false
$sha = [Security.Cryptography.SHA256]::Create()
function Get-TextHash([string]$text) {
  return ([BitConverter]::ToString($sha.ComputeHash($utf8.GetBytes($text)))).Replace('-', '').ToLowerInvariant()
}
function Write-Entry([string]$content) {
  $temporary = Join-Path $desktopDist ".kimi-custom-ui-$PID.tmp"
  [IO.File]::WriteAllText($temporary, $content, $utf8)
  [IO.File]::Copy($temporary, $entry, $true)
  Remove-Item $temporary -Force
}
if (-not (Test-Path $entry -PathType Leaf)) { throw "Kimi Code entry not found / 找不到加载入口: $entry" }
if (-not (Test-Path (Join-Path $payload 'custom-boot.js') -PathType Leaf)) { throw 'Payload is incomplete / 补丁文件不完整' }
$settings = Get-Content $settingsPath -Raw -Encoding UTF8 | ConvertFrom-Json
if (-not ($settings.image -is [string]) -or $settings.image -notmatch '^assets/[^?#]+$' -or $settings.image.Contains('..')) {
  throw 'settings.image must be a relative path inside assets/ / image 必须是 assets/ 内的相对路径'
}
$imagePath = Join-Path $payload $settings.image
if (-not (Test-Path $imagePath -PathType Leaf)) { throw "Wallpaper not found / 找不到壁纸: $imagePath" }
New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
$current = [IO.File]::ReadAllText($entry)
$hasInjection = $current.Contains($begin)
if (-not $hasInjection) {
  $stamp = [DateTime]::UtcNow.ToString('yyyy-MM-ddTHH-mm-ss-fffZ')
  $backupName = "boot-$stamp.js"
  [IO.File]::WriteAllText((Join-Path $backupRoot $backupName), $current, $utf8)
  $state = [ordered]@{
    entry = $entry
    backupName = $backupName
    originalSha256 = Get-TextHash $current
    installedAt = [DateTime]::UtcNow.ToString('o')
  }
  [IO.File]::WriteAllText($statePath, ($state | ConvertTo-Json), $utf8)
} elseif (-not (Test-Path $statePath -PathType Leaf)) {
  throw 'Injection exists but backup state is missing; installation stopped / 已有注入但备份缺失，安装已停止'
}
$restored = [Text.RegularExpressions.Regex]::Replace($current, $pattern, '')
$injection = @"

/* KIMI_CUSTOM_UI_BEGIN */
(() => {
  const script = document.createElement('script');
  script.src = '/kimi-custom-ui/custom-boot.js?v=' + Date.now();
  document.head.appendChild(script);
})();
/* KIMI_CUSTOM_UI_END */
"@
Write-Entry ($restored.TrimEnd() + $injection)
if (Test-Path $target) { Remove-Item $target -Recurse -Force }
Copy-Item $payload $target -Recurse
Copy-Item $settingsPath (Join-Path $target 'settings.json')
$installedEntry = [IO.File]::ReadAllText($entry)
if (-not $installedEntry.Contains($begin) -or -not $installedEntry.Contains($end)) { throw 'Entry verification failed / 入口校验失败' }
foreach ($file in @('custom-boot.js', 'custom-ui.css', 'settings.json', $settings.image)) {
  if (-not (Test-Path (Join-Path $target $file) -PathType Leaf)) { throw "Payload verification failed / 文件校验失败: $file" }
}
$latest = Get-Content $statePath -Raw -Encoding UTF8 | ConvertFrom-Json
Write-Host "Installed / 安装完成: $target"
Write-Host "Original backup / 原始入口备份: $(Join-Path $backupRoot $latest.backupName)"
Write-Host 'Fully exit and reopen Kimi Code / 请完全退出并重新打开 Kimi Code'
