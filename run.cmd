@echo off
rem Builds AI Under the Hood and serves it at http://localhost:5280 (Ctrl+C stops the server).
cd /d "%~dp0"
if not exist node_modules (
    call npm ci
    if errorlevel 1 goto :fail
)
call npm run build
if errorlevel 1 goto :fail
start "" http://localhost:5280
call npx vite preview --strictPort
exit /b 0

:fail
echo Build failed. Fix the errors above and run again.
pause
exit /b 1
