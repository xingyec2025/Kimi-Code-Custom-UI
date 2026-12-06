$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$resources = if ($env:KIMI_CODE_RESOURCES) { $env:KIMI_CODE_RESOURCES } else { Join-Path $env:LOCALAPPDATA 'Programs\Kimi Code\resources' }
$desktopDist = Join-Path $resources 'desktop-dist'
$entry = Join-Path $desktopDist 'boot.js'
$target = Join-Path $desktopDist 'kimi-custom-ui'
$statePath = Join-Path $root 'backups\latest.json'
$begin = '/* KIMI_CUSTOM_UI_BEGIN */'
$pattern = '(?s)\n?/\* KIMI_CUSTOM_UI_BEGIN \*/.*?/\* KIMI_CUSTOM_UI_END \*/\n?'
$utf8 = New-Object Text.UTF8Encoding $false
$sha = [Security.Cryptography.SHA256]::Create()
function Get-TextHash([string]$text) {
  return ([BitConverter]::ToString($sha.ComputeHash($utf8.GetBytes($text)))).Replace('-', '').ToLowerInvariant()
}
if (-not (Test-Path $entry -PathType Leaf)) { throw "Kimi Code entry not found / 找不到加载入口: $entry" }
$current = [IO.File]::ReadAllText($entry)
$restored = [Text.RegularExpressions.Regex]::Replace($current, $pattern, "`n")
if ($restored -ne $current) {
  $temporary = Join-Path $desktopDist ".kimi-custom-ui-restore-$PID.tmp"
  [IO.File]::WriteAllText($temporary, $restored, $utf8)
  [IO.File]::Copy($temporary, $entry, $true)
  Remove-Item $temporary -Force
}
if (Test-Path $target) { Remove-Item $target -Recurse -Force }
if ([IO.File]::ReadAllText($entry).Contains($begin) -or (Test-Path $target)) { throw 'Uninstall verification failed / 卸载校验失败' }
if (Test-Path $statePath -PathType Leaf) {
  $state = Get-Content $statePath -Raw -Encoding UTF8 | ConvertFrom-Json
  if ($state.entry -eq $entry) {
    if ((Get-TextHash ([IO.File]::ReadAllText($entry))) -eq $state.originalSha256) {
      Write-Host 'Original entry restored / 入口已恢复为安装前的原始内容'
    } else {
      Write-Host 'Injection removed; other changes were preserved / 注入已移除，其他改动已保留'
    }
  }
}
Write-Host 'Uninstalled; backups retained / 恢复完成，备份文件仍保留'
Write-Host 'Fully exit and reopen Kimi Code / 请完全退出并重新打开 Kimi Code'
