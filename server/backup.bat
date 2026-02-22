@echo off
REM Backup database.sqlite to timestamped archive (Windows batch)
REM Usage: backup.bat [backup_dir]

setlocal enabledelayedexpansion
set BACKUP_DIR=%1
if "%BACKUP_DIR%"=="" set BACKUP_DIR=.

for /f "tokens=2-4 delims=/ " %%a in ('date /t') do (set DATE=%%c%%a%%b)
for /f "tokens=1-2 delims=/:" %%a in ('time /t') do (set TIME=%%a%%b)

set TIMESTAMP=!DATE!_!TIME!
set SOURCE=database.sqlite
set DEST=%BACKUP_DIR%\database_!TIMESTAMP!.sqlite

if not exist %SOURCE% (
  echo Database file not found: %SOURCE%
  exit /b 1
)

copy %SOURCE% %DEST%
echo Backup created: %DEST%
