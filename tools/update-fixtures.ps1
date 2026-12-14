# Downloads the current 2026/27 fixture lists (with TV-moved dates/times and results)
# from fixturedownload.com and stores them in data/feeds/. The site reads these files.
# Run:  powershell -ExecutionPolicy Bypass -File tools/update-fixtures.ps1
# In production the same feeds are pulled daily by the Supabase Edge Function `sync-fixtures`.
param([string]$Season = "2026")
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root "data\feeds"
New-Item -ItemType Directory -Force $out | Out-Null

$feeds = [ordered]@{
  PL   = "epl-$Season"
  LL   = "la-liga-$Season"
  BL   = "bundesliga-$Season"
  SA   = "serie-a-$Season"
  L1   = "ligue-1-$Season"
  UCL  = "champions-league-$Season"
  UEL  = "europa-league-$Season"
  UECL = "conference-league-$Season"
}
$counts = [ordered]@{}
foreach ($k in $feeds.Keys) {
  $url = "https://fixturedownload.com/feed/json/$($feeds[$k])"
  $file = Join-Path $out "$k.json"
  Invoke-WebRequest -Uri $url -OutFile $file -UseBasicParsing
  $n = (Get-Content $file -Raw -Encoding UTF8 | ConvertFrom-Json).Count
  $counts[$k] = $n
  Write-Host ("{0,-5} {1,4} matches  <- {2}" -f $k, $n, $url)
}
$meta = [ordered]@{ updated = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ"); source = "fixturedownload.com"; season = "$Season/$([int]$Season + 1 - 2000)"; counts = $counts }
$meta | ConvertTo-Json | Set-Content (Join-Path $out "meta.json") -Encoding UTF8
Write-Host "Saved to $out"

# Domestic cups: drawn ties from Wikipedia (rounds not drawn yet are shown on the site as "stage windows").
# If Wikipedia is unavailable, keep the previous CUPS.json instead of failing the whole update.
try { & (Join-Path $PSScriptRoot "cups.ps1") -OutFile (Join-Path $out "CUPS.json") } catch { Write-Warning "Cup ties not updated: $_" }
