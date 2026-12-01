param([switch]$Fast)
# Papers in the Wild quality gate (Next.js app in site/).
# -Fast: install, typecheck, lint (if an ESLint config exists).
# Full: fast plus production static build and a lychee link check of the built output.
# Exit code is non-zero if any step fails.
$ErrorActionPreference = 'Continue'
$root = Split-Path $PSScriptRoot -Parent
Set-Location (Join-Path $root 'site')
$results = New-Object System.Collections.Generic.List[object]

function Invoke-Step([string]$Name, [scriptblock]$Run) {
  Write-Host "== $Name"
  $global:LASTEXITCODE = 0
  & $Run
  $ok = ($LASTEXITCODE -eq 0)
  $results.Add([pscustomobject]@{ Step = $Name; Status = $(if ($ok) { 'PASS' } else { 'FAIL' }) })
}
function Skip-Step([string]$Name, [string]$Why) {
  Write-Host "== $Name (skipped: $Why)"
  $results.Add([pscustomobject]@{ Step = $Name; Status = "SKIP ($Why)" })
}

if (Test-Path package-lock.json) { Invoke-Step 'install (npm ci)' { npm ci --no-audit --no-fund } }
else { Invoke-Step 'install' { npm install --no-audit --no-fund } }

Invoke-Step 'typecheck' { npx tsc --noEmit }

# `next lint` prompts interactively when no ESLint config exists, so only run it when one does.
$eslintConfig = Get-ChildItem -Force -File | Where-Object { $_.Name -match '^(\.eslintrc(\..+)?|eslint\.config\..+)$' }
if ($eslintConfig) { Invoke-Step 'lint' { npm run lint } } else { Skip-Step 'lint' 'no ESLint config in site/' }

if (-not $Fast) {
  Invoke-Step 'build' { npm run build }
  $lychee = Join-Path $env:USERPROFILE '.local\bin\lychee.exe'
  if (-not (Test-Path $lychee)) { $cmd = Get-Command lychee -ErrorAction SilentlyContinue; if ($cmd) { $lychee = $cmd.Source } }
  if ((Test-Path out) -and (Test-Path $lychee)) {
    # Offline: checks internal links and assets in the built output only. basePath is stripped via --remap.
    Invoke-Step 'links (lychee)' { & $lychee --offline --no-progress --root-dir (Resolve-Path out).Path --remap '^/papersinthewild/ /' 'out/**/*.html' }
  } else { Skip-Step 'links (lychee)' 'no out/ or lychee missing' }
}

Write-Host ''
Write-Host ('Gate summary (' + $(if ($Fast) { 'fast' } else { 'full' }) + ')')
$results | ForEach-Object { Write-Host ('  {0,-20} {1}' -f $_.Step, $_.Status) }
$failed = @($results | Where-Object { $_.Status -eq 'FAIL' }).Count
if ($failed -gt 0) { Write-Host "GATE FAILED: $failed step(s)"; exit 1 }
Write-Host 'GATE PASSED'
exit 0
