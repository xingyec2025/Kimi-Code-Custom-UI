@echo off
setlocal
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\Uninstall-KimiCustomUI.ps1"
if errorlevel 1 (
  echo Uninstall failed. Please read the message above.
  pause
  exit /b 1
)
pause
