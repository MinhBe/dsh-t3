# Run: powershell -ExecutionPolicy Bypass -File .\setup.ps1
$ErrorActionPreference = "Stop"
$profiles = "b1","b2","b3","b4","b5","p1"
$app = "$HOME\dsh-acp-interactive"
function Check($what) { if ($LASTEXITCODE -ne 0) { throw "$what failed" } }

$missing = @()
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { $missing += "Git.Git" }
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { $missing += "OpenJS.NodeJS.LTS" }
if ($missing) {
  foreach ($id in $missing) { winget install $id; Check "winget $id" }
  Write-Host "Close this window, open a new PowerShell, and run setup.ps1 again."
  exit
}
winget list --id T3Tools.T3Code -e | Out-Null
if ($LASTEXITCODE -ne 0) { winget install T3Tools.T3Code; Check "T3 Code install" }
Read-Host "Quit T3 Code completely (also from the system tray), then press Enter"

if (-not (Test-Path "$app\lib\bin.js")) {
  if (-not (Test-Path $app)) {
    git clone --branch v2.0.2 https://github.com/ClickPM/dsh-acp-interactive $app; Check "git clone"
  }
  Push-Location $app; npm ci; Check "npm ci"; Pop-Location
}
Copy-Item "$PSScriptRoot\scripts\*" $app -Force

if (Test-Path "$PSScriptRoot\skills") {
  New-Item -ItemType Directory -Force "$HOME\.agents\skills" | Out-Null
  Copy-Item "$PSScriptRoot\skills\*" "$HOME\.agents\skills" -Recurse -Force
}

New-Item -ItemType Directory -Force "$HOME\.t3\userdata" | Out-Null
foreach ($n in $profiles) {
  $dir = "$HOME\.dsh-$n"
  New-Item -ItemType Directory -Force $dir | Out-Null
  Copy-Item "$PSScriptRoot\config\cordis.patch.yml" $dir -Force
  node "$app\lib\bin.js" install-t3 --instance-id "dsh-$n" --name "DSH $n"; Check "install-t3 $n"
}
node "$app\set-t3-env.js" $profiles; Check "set DSH_HOME"

foreach ($n in $profiles) {
  if (Test-Path "$HOME\.dsh-$n\.credentials.yaml") { continue }
  Read-Host "Sign in account '$n' (use a new private window). Press Enter"
  $env:DSH_HOME = "$HOME\.dsh-$n"
  node "$app\login-chatgpt.mjs"
  Remove-Item Env:DSH_HOME
}
Write-Host "Done. Open T3 Code."
