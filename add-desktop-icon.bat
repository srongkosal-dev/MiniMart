@echo off
rem Adds a "MiniMart POS" icon to the desktop that runs start-minimart.bat.
powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([IO.Path]::Combine([Environment]::GetFolderPath('Desktop'),'MiniMart POS.lnk')); $s.TargetPath='%~dp0start-minimart.bat'; $s.WorkingDirectory='%~dp0'; $s.WindowStyle=7; $s.IconLocation=$env:SystemRoot+'\System32\shell32.dll,12'; $s.Description='Start MiniMart POS'; $s.Save()"
echo Desktop icon "MiniMart POS" added.
timeout /t 2 >nul
