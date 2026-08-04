$file = Get-Item "c:\Users\CSE037\Desktop\ai2026_kids\*.csv" | Select-Object -First 1
$enc = [System.Text.Encoding]::GetEncoding(51949) # EUC-KR or 949
if (-not $enc) { $enc = [System.Text.Encoding]::GetEncoding(949) }

$lines = [System.IO.File]::ReadAllLines($file.FullName, [System.Text.Encoding]::GetEncoding(949))
Write-Host "Total lines:" $lines.Length

$out = @()
$out += "HEADER: " + $lines[0]
$out += "ROW 1: " + $lines[1]
$out += "ROW 2: " + $lines[2]

[System.IO.File]::WriteAllLines("c:\Users\CSE037\Desktop\ai2026_kids\header_utf8.txt", $out, [System.Text.Encoding]::UTF8)
Write-Host "Wrote header_utf8.txt"
