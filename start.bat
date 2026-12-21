@echo off
cd /d "%~dp0"
echo Starting RAG Chat UI on http://127.0.0.1:3000
node server.js
pause
