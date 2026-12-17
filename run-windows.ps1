$ErrorActionPreference = "Stop"
Write-Host "Quran Learning - Next.js Static Edition" -ForegroundColor Green
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "Node.js is not installed. Install Node.js 20.9+ from https://nodejs.org/" -ForegroundColor Red
  exit 1
}
npm install
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run dev
