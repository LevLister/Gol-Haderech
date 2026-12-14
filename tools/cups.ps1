# Extracts drawn domestic-cup ties (date, time, teams, stadium) from the 2026/27 Wikipedia cup articles.
# Called by update-fixtures.ps1. Output: data/feeds/CUPS.json
param([string]$OutFile)
$ErrorActionPreference = "Stop"
$pages = [ordered]@{ FAC = "2026-27_FA_Cup"; CDR = "2026-27_Copa_del_Rey"; DFB = "2026-27_DFB-Pokal"; CI = "2026-27_Coppa_Italia"; CDF = "2026-27_Coupe_de_France" }
$months = @{ January=1; February=2; March=3; April=4; May=5; June=6; July=7; August=8; September=9; October=10; November=11; December=12 }
$today = (Get-Date).Date.AddDays(-1)

function Link($v) {
  $v = $v -replace '\{\{[^}]*\}\}', '' -replace '\(\d+\)', ''
  $m = [regex]::Match($v, '\[\[([^\]|]+)(?:\|([^\]]+))?\]\]')
  if ($m.Success) { $d = if ($m.Groups[2].Success) { $m.Groups[2].Value } else { $m.Groups[1].Value }; return @{ name = $d.Trim(); link = $m.Groups[1].Value.Trim() } }
  $t = ($v -replace '<[^>]+>', '').Trim(); return @{ name = $t; link = $t }
}
function Dates($v) {
  $sd = [regex]::Match($v, '\{\{Start date\|(\d{4})\|(\d{1,2})\|(\d{0,2})')
  $rg = [regex]::Match($v, '(\d{1,2})\s*[-–]\s*(\d{1,2})')
  if ($sd.Success) {
    $y = [int]$sd.Groups[1].Value; $mo = [int]$sd.Groups[2].Value
    if ($sd.Groups[3].Value) { $d = Get-Date -Year $y -Month $mo -Day ([int]$sd.Groups[3].Value); return @($d, $d) }
    if ($rg.Success) { return @((Get-Date -Year $y -Month $mo -Day ([int]$rg.Groups[1].Value)), (Get-Date -Year $y -Month $mo -Day ([int]$rg.Groups[2].Value))) }
    return $null
  }
  $m = [regex]::Match($v, '(?:(\d{1,2})\s*[-–]\s*)?(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})')
  if ($m.Success) {
    $y = [int]$m.Groups[4].Value; $mo = $months[$m.Groups[3].Value]
    $to = Get-Date -Year $y -Month $mo -Day ([int]$m.Groups[2].Value)
    $from = if ($m.Groups[1].Success) { Get-Date -Year $y -Month $mo -Day ([int]$m.Groups[1].Value) } else { $to }
    return @($from, $to)
  }
  return $null
}

$rows = New-Object System.Collections.ArrayList
foreach ($comp in $pages.Keys) {
  Start-Sleep -Seconds 2
  $url = "https://en.wikipedia.org/w/api.php?action=parse&prop=wikitext&format=json&formatversion=2&redirects=1&page=" + [uri]::EscapeDataString($pages[$comp])
  $json = Invoke-WebRequest -Uri $url -UseBasicParsing -Headers @{ "User-Agent" = "GoalHaderechStudentProject/1.0 (educational)" }
  $text = ([Text.Encoding]::UTF8.GetString($json.RawContentStream.ToArray()) | ConvertFrom-Json).parse.wikitext
  $text = $text -replace '(?s)<!--.*?-->', '' -replace '(?s)<ref[^>]*/>', '' -replace '(?s)<ref.*?</ref>', ''
  $round = ""
  $tokens = [regex]::Matches($text, '(?m)^(={2,4})\s*([^=\n]+?)\s*\1\s*$|(?s)\{\{(?:Football box collapsible|#invoke:Football box\|main)(.*?)\n\}\}')
  $n = 0
  foreach ($t in $tokens) {
    if ($t.Groups[2].Success -and $t.Groups[2].Value) { $h = $t.Groups[2].Value.Trim(); if ($h -notmatch '^(Matches|Draw|Summary|First leg|Second leg|Group|Bracket|Overseas|Mainland|Upsets|Ties|Final stage|First stage|Second stage)') { $round = $h }; continue }
    $f = @{}
    foreach ($line in ($t.Groups[3].Value -split "`n")) { $m = [regex]::Match($line, '^\s*\|\s*(\w+)\s*=\s*(.*)$'); if ($m.Success) { $f[$m.Groups[1].Value] = $m.Groups[2].Value.Trim() } }
    if (-not $f.date -or -not $f.team1 -or $f.team1 -match 'Winner|Loser' -or $f.team2 -match 'Winner|Loser') { continue }
    $d = Dates $f.date
    if (-not $d -or $d[1] -lt $today) { continue }
    if ($f.score -and $f.score -match '\d') { continue }
    $time = [regex]::Match([string]$f.time, '\d{1,2}:\d{2}').Value
    $a = Link $f.team1; $b = Link $f.team2; $st = Link ([string]$f.stadium); $loc = Link ([string]$f.location)
    [void]$rows.Add([ordered]@{ comp = $comp; round = $round; from = $d[0].ToString("yyyy-MM-dd"); to = $d[1].ToString("yyyy-MM-dd"); time = $time; team1 = $a.name; link1 = $a.link; team2 = $b.name; link2 = $b.link; stadium = $st.name; location = $loc.name })
    $n++
  }
  Write-Host ("{0,-5} {1,4} upcoming ties  <- Wikipedia: {2}" -f $comp, $n, $pages[$comp])
}
ConvertTo-Json -InputObject @($rows) -Depth 4 | Set-Content $OutFile -Encoding UTF8
