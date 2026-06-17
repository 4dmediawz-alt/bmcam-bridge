@echo off
chcp 65001 >nul 2>&1
setlocal enabledelayedexpansion

echo ============================================
echo   BMCam Bridge Build Script
echo ============================================
echo.

REM === MSVC Environment ===
set "MSVC=C:\Program Files (x86)\Microsoft Visual Studio\18\BuildTools\VC\Tools\MSVC\14.51.36231"
set "MSVC_BIN=%MSVC%\bin\Hostx64\x64"
set "WINSDK=C:\Program Files (x86)\Windows Kits\10\bin\10.0.26100.0\x64"
set "LIB=%MSVC%\lib\x64;C:\Program Files (x86)\Windows Kits\10\Lib\10.0.22621.0\ucrt\x64;C:\Program Files (x86)\Windows Kits\10\Lib\10.0.22621.0\um\x64"

set "PATH=%MSVC_BIN%;%WINSDK%;%PATH%"

echo [OK] MSVC environment ready
rustc --version
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Rust not found!
    pause
    exit /b 1
)
echo.
echo [1/3] Cleaning previous build...
rmdir /s /q target 2>nul
echo [2/3] Running cargo build...
echo.
cargo build
set RC=%ERRORLEVEL%
echo.
if %RC% EQU 0 (
    echo ============================================
    echo   BUILD SUCCESSFUL!
    echo ============================================
    dir target\debug\*.exe 2>nul || dir target\debug\*.dll 2>nul
) else (
    echo ============================================
    echo   BUILD FAILED (exit code: %RC%)
    echo ============================================
    echo.
    echo If you see "called Result::unwrap() on an Err value: Os { code: 0 }"
    echo This is a known Rust bug on Chinese Windows systems.
    echo Please restart your computer after changing system locale to English.
)
pause
