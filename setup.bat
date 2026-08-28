@echo off
echo ==========================================
echo  CV Scoreboard Extraction System - Setup
echo ==========================================

:: Set Node.js path if not already in PATH
set "NODEJS_PATH=C:\Program Files\nodejs"
if not exist "%NODEJS_PATH%\node.exe" (
    echo Node.js not found at %NODEJS_PATH%
    echo Please install Node.js from https://nodejs.org
    pause
    exit /b 1
)
set "PATH=%NODEJS_PATH%;%PATH%"

echo Node.js found: %NODEJS_PATH%
node --version
echo.

:: Install backend dependencies
echo Installing backend dependencies...
cd backend
call "%NODEJS_PATH%\npm.cmd" install
if errorlevel 1 (
    echo Backend install failed!
    pause
    exit /b 1
)
cd ..
echo Backend dependencies installed.
echo.

:: Install frontend dependencies
echo Installing frontend dependencies...
cd frontend
call "%NODEJS_PATH%\npm.cmd" install
if errorlevel 1 (
    echo Frontend install failed!
    pause
    exit /b 1
)
cd ..
echo Frontend dependencies installed.
echo.

:: Check for Python
echo Checking Python installation...
python --version 2>nul
if errorlevel 1 (
    echo Python not found in PATH.
    echo Please install Python 3.9+ from https://python.org
    echo Make sure to check "Add Python to PATH" during installation.
    pause
    exit /b 1
)
echo.

:: Install Python dependencies
echo Installing Python dependencies...
cd python
python -m pip install -r requirements.txt
if errorlevel 1 (
    echo Python install failed! Check your internet connection.
    pause
    exit /b 1
)
cd ..
echo Python dependencies installed.
echo.

:: Check for input video
if not exist "input\bowling_scoreboard.mp4" (
    echo WARNING: input\bowling_scoreboard.mp4 not found.
    echo Please copy your video file to: %cd%\input\bowling_scoreboard.mp4
    echo.
)

echo ==========================================
echo  Setup Complete!
echo  
echo  To run the system:
echo    1. Run start-backend.bat
echo    2. Run start-frontend.bat
echo    3. Open http://localhost:5173
echo ==========================================
pause
