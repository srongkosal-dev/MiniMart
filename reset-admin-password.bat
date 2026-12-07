@echo off
rem Double-click this file to choose a new password for the MiniMart admin account.
rem To reset another account, run: reset-admin-password.bat USERNAME
rem The password is hidden while you type (that is normal).
cd /d "%~dp0backend"
set "PHP=C:\xampp\php\php.exe"
if exist "%PHP%" (set "PHPRC=") else (set "PHP=php")
set "USERNAME_TO_RESET=%~1"
if "%USERNAME_TO_RESET%"=="" set "USERNAME_TO_RESET=admin"
"%PHP%" artisan minimart:reset-password "%USERNAME_TO_RESET%"
echo.
pause
