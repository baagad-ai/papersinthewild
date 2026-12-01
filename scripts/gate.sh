#!/usr/bin/env sh
# Calls scripts/gate.ps1 through pwsh or Windows PowerShell. Pass -Fast for the fast gate.
dir="$(cd "$(dirname "$0")" && pwd)"
if command -v pwsh >/dev/null 2>&1; then ps=pwsh
elif command -v powershell >/dev/null 2>&1; then ps=powershell
else echo "gate: neither pwsh nor powershell found" >&2; exit 127; fi
exec "$ps" -NoProfile -ExecutionPolicy Bypass -File "$dir/gate.ps1" "$@"
