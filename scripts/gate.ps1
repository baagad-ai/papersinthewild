param([switch]$Fast)
# Papers in the Wild quality gate (Next.js app in site/).
# -Fast: content checks, install, typecheck, lint (if an ESLint config exists).
# Full: fast plus production static build, a lychee link check and the 390/1440 px layout check.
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

# Content gates, mirroring .github/workflows/deploy.yml: dash ban and episode registry.
Invoke-Step 'content' {
  $bad = @()
  $files = @(Get-ChildItem -Path 'content/episodes' -Filter '*.mdx' -File -ErrorAction SilentlyContinue) +
           @(Get-ChildItem -Path '../episodes/*/blog-post.md' -File -ErrorAction SilentlyContinue)
  foreach ($f in $files) {
    $hits = Select-String -Path $f.FullName -Pattern ([string][char]0x2014), ([string][char]0x2013) -SimpleMatch -Encoding utf8
    foreach ($h in $hits) { $bad += ('{0}:{1}' -f $f.FullName, $h.LineNumber) }
  }
  if ($bad.Count -gt 0) { Write-Host 'FAIL: banned dash characters in shipped prose:'; $bad | ForEach-Object { Write-Host "  $_" }; $global:LASTEXITCODE = 1; return }
  $slugs = Select-String -Path 'content/episodes.ts' -Pattern 'slug: "([^"]*)"' | ForEach-Object { $_.Matches[0].Groups[1].Value }
  $missing = @($slugs | Where-Object { -not (Test-Path ("content/episodes/{0}.mdx" -f $_)) })
  if ($missing.Count -gt 0) { Write-Host ('FAIL: registered but missing mdx: ' + ($missing -join ', ')); $global:LASTEXITCODE = 1; return }
  $global:LASTEXITCODE = 0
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
    Invoke-Step 'links (lychee)' { & $lychee --offline --no-progress --root-dir (Resolve-Path out).Path --fallback-extensions html --remap '/out/papersinthewild(/|$) /out/' 'out/**/*.html' }
  } else { Skip-Step 'links (lychee)' 'no out/ or lychee missing' }

  # Playwright is never downloaded. check-layout exits 2 when it cannot find it.
  Write-Host '== layout (390/1440)'
  node scripts/check-layout.mjs
  if ($LASTEXITCODE -eq 2) { Skip-Step 'layout (390/1440)' 'playwright not found' }
  else { $results.Add([pscustomobject]@{ Step = 'layout (390/1440)'; Status = $(if ($LASTEXITCODE -eq 0) { 'PASS' } else { 'FAIL' }) }) }
}

Write-Host ''
Write-Host ('Gate summary (' + $(if ($Fast) { 'fast' } else { 'full' }) + ')')
$results | ForEach-Object { Write-Host ('  {0,-20} {1}' -f $_.Step, $_.Status) }
$failed = @($results | Where-Object { $_.Status -eq 'FAIL' }).Count
if ($failed -gt 0) { Write-Host "GATE FAILED: $failed step(s)"; exit 1 }
Write-Host 'GATE PASSED'
exit 0
