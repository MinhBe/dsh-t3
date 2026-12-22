# Run on the OLD machine to collect your current skills and config into this folder.
$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force "$PSScriptRoot\skills" | Out-Null
Copy-Item "$HOME\.agents\skills\*" "$PSScriptRoot\skills" -Recurse -Force
Copy-Item "$HOME\.dsh-b1\cordis.patch.yml" "$PSScriptRoot\config" -Force
Write-Host "Saved."
