@echo off
rem ================================================================
rem  MiniMart POS - one click start.
rem  Starts the database (if XAMPP MySQL is not already running) and
rem  the Laravel app in minimized windows, then opens it in your browser.
rem  To stop: double-click stop-minimart.bat.
rem ================================================================
cd /d "%~dp0backend"
title MiniMart POS

set "PORT=8010"
set "URL=http://localhost:%PORT%"
set "DB_PORT=3306"

rem Use XAMPP's PHP with its own php.ini (it has the MySQL driver and mbstring).
rem PHPRC is cleared because other projects (e.g. the coffee shop POS) set it
rem to a different PHP's settings. Falls back to php on PATH.
set "PHP=C:\xampp\php\php.exe"
if exist "%PHP%" (set "PHPRC=") else (set "PHP=php")

rem Already running? Just open the browser.
powershell -NoProfile -Command "try { (Invoke-WebRequest http://127.0.0.1:%PORT% -UseBasicParsing -TimeoutSec 2) | Out-Null; exit 0 } catch { exit 1 }"
if %errorlevel%==0 (
  start "" %URL%
  exit /b 0
)

echo Starting MiniMart POS, please wait...

rem 1. The database. Start XAMPP MySQL only if nothing is listening on its port.
call :port_open %DB_PORT%
if errorlevel 1 (
  if exist "C:\xampp\mysql_start.bat" (
    echo Starting the database...
    start "MiniMart Database" /min cmd /c "C:\xampp\mysql_start.bat"
    powershell -NoProfile -Command "for ($i=0; $i -lt 40; $i++) { try { $c=New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1',%DB_PORT%); $c.Close(); exit 0 } catch { Start-Sleep -Milliseconds 500 } }; exit 1"
    if errorlevel 1 (
      echo The database did not start. Open the XAMPP Control Panel and start MySQL, then try again.
      pause
      exit /b 1
    )
  ) else (
    echo The database is not running and XAMPP was not found in C:\xampp.
    echo Start MySQL/MariaDB, then try again.
    pause
    exit /b 1
  )
)

rem 2. Build the latest screens (a few seconds). Keep the last build if this fails.
echo Building the website...
call npm run build >nul 2>&1
if errorlevel 1 (
  if not exist "public\build\manifest.json" (
    echo The website could not be built. Run "npm install" in the backend folder, then try again.
    pause
    exit /b 1
  )
  echo Build failed - using the last working build.
)

rem 3. The Laravel app.
start "MiniMart Server" /min cmd /c ""%PHP%" artisan serve --host=127.0.0.1 --port=%PORT%"

rem 4. Wait until the app answers, then open it.
powershell -NoProfile -Command "for ($i=0; $i -lt 40; $i++) { try { (Invoke-WebRequest http://127.0.0.1:%PORT% -UseBasicParsing -TimeoutSec 2) | Out-Null; break } catch { Start-Sleep -Milliseconds 500 } }"
start "" %URL%
exit /b 0

:port_open
powershell -NoProfile -Command "try { $c=New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1',%1); $c.Close(); exit 0 } catch { exit 1 }"
exit /b %errorlevel%
