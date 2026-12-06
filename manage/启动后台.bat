@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0.."

set "PY="

if defined SONIC_PYTHON if exist "%SONIC_PYTHON%" set "PY=%SONIC_PYTHON%"

if not defined PY if exist "%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe" set "PY=%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe"

if not defined PY (
    for %%C in (py python python3) do (
        if not defined PY (
            %%C -c "import sys" >nul 2>nul && set "PY=%%C"
        )
    )
)

if not defined PY (
    echo.
    echo   [ERROR] Python not found.
    echo   Please install Python 3.8 or newer, then run this file again.
    echo.
    pause
    exit /b 1
)

echo.
echo   Starting admin server with: %PY%
echo.
echo   Front page : http://127.0.0.1:8765/events/main.html
echo   Admin page : http://127.0.0.1:8765/manage/menu.html
echo   Account    : admin
echo.
echo   Keep this window open. Close it to stop the server.
echo.

"%PY%" "manage\server.py"
echo.
echo   Server stopped.
pause
