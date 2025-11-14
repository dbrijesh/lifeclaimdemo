@echo off
echo ==========================================
echo Starting Insurance Claims Application
echo ==========================================
echo.
echo Opening application at http://localhost:3000
echo.
echo Login credentials:
echo   Claimant: claimant@example.com / Password123!
echo   Adjuster: adjuster@example.com / Password123!
echo.
echo Press Ctrl+C to stop the server
echo ==========================================
echo.

cd frontend
start http://localhost:3000
npm start
