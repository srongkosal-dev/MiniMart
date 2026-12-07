@echo off
rem Stops MiniMart POS started by start-minimart.bat.
taskkill /fi "WINDOWTITLE eq MiniMart Server*" /t /f >nul 2>&1

rem Shut the database down cleanly, but only if start-minimart.bat started it
rem (a MySQL started from the XAMPP Control Panel is left alone).
tasklist /v /fi "WINDOWTITLE eq MiniMart Database*" | find /i "cmd.exe" >nul
if %errorlevel%==0 (
  "C:\xampp\mysql\bin\mysqladmin.exe" -u root shutdown >nul 2>&1
  if errorlevel 1 (
    echo The database is still running ^(it needs a password to stop^). Stop MySQL from the XAMPP Control Panel if needed.
  )
)

echo MiniMart POS stopped.
timeout /t 2 >nul
