Write-Host "Building offline static web bundle (out/)..." -ForegroundColor Green
npm run build

if (-not (Test-Path "node_modules/@capacitor/core")) {
  Write-Host "Installing Capacitor packages..." -ForegroundColor Green
  npm install @capacitor/core @capacitor/cli @capacitor/android
}

if (-not (Test-Path "android")) {
  npx cap add android
} else {
  npx cap sync android
}

Write-Host "Opening Android Studio (Build -> Build Bundle(s) / APK(s) -> Build APK(s))..." -ForegroundColor Yellow
npx cap open android
