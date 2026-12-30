@echo off
rem Shares the site from this laptop. Close this window to stop sharing.
cd /d "%~dp0"
start "Portfolio server" /min node serve.mjs
echo Look for the https://....trycloudflare.com address below.
cloudflared tunnel --url http://localhost:4400
