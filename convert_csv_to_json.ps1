$csvFile = Get-Item "c:\Users\CSE037\Desktop\ai2026_kids\*.csv" | Select-Object -First 1
$jsonPath = "c:\Users\CSE037\Desktop\ai2026_kids\data.json"

Write-Host "Reading CSV file: " $csvFile.FullName
$enc949 = [System.Text.Encoding]::GetEncoding(949)
$lines = [System.IO.File]::ReadAllLines($csvFile.FullName, $enc949)
Write-Host "Total raw lines: " $lines.Length

function Split-CsvLine ($line) {
    $result = New-Object System.Collections.Generic.List[string]
    $inQuotes = $false
    $sb = New-Object System.Text.StringBuilder
    for ($i = 0; $i -lt $line.Length; $i++) {
        $c = $line[$i]
        if ($c -eq '"') {
            $inQuotes = -not $inQuotes
        } elseif ($c -eq ',' -and -not $inQuotes) {
            $null = $result.Add($sb.ToString().Trim())
            $null = $sb.Clear()
        } else {
            $null = $sb.Append($c)
        }
    }
    $null = $result.Add($sb.ToString().Trim())
    return $result
}

function Escape-JsonStr ($s) {
    if ([string]::IsNullOrEmpty($s)) { return "" }
    return $s.Replace('\', '\\').Replace('"', '\"').Replace("`r", "").Replace("`n", " ")
}

$sbJson = New-Object System.Text.StringBuilder
$null = $sbJson.AppendLine("[")

$count = 0
for ($i = 1; $i -lt $lines.Length; $i++) {
    $line = $lines[$i].Trim()
    if ([string]::IsNullOrEmpty($line)) { continue }
    
    $fields = Split-CsvLine $line
    if ($fields.Count -le 5) { continue }
    
    $latVal = 0.0
    $lngVal = 0.0
    if (-not [double]::TryParse($fields[4], [ref]$latVal) -or -not [double]::TryParse($fields[5], [ref]$lngVal)) { continue }
    if ($latVal -lt 30 -or $latVal -gt 45 -or $lngVal -lt 120 -or $lngVal -gt 135) { continue }

    $type = if (-not [string]::IsNullOrWhiteSpace($fields[0])) { $fields[0] } else { "-" }
    $name = if (-not [string]::IsNullOrWhiteSpace($fields[1])) { $fields[1] } else { "-" }
    $roadAddr = $fields[2]
    $jibunAddr = $fields[3]
    $address = if (-not [string]::IsNullOrWhiteSpace($roadAddr)) { $roadAddr } else { $jibunAddr }
    if ([string]::IsNullOrWhiteSpace($address)) { $address = "-" }
    
    $cctvRaw = if ($fields.Count -gt 8) { $fields[8].Trim().ToUpper() } else { "N" }
    $cctv = if ($cctvRaw -eq "Y" -or $cctvRaw -eq "TRUE" -or $cctvRaw -eq "1") { "Y" } else { "N" }
    
    $cctvCount = if ($fields.Count -gt 9 -and -not [string]::IsNullOrWhiteSpace($fields[9])) { $fields[9] } else { "0" }
    $police = if ($fields.Count -gt 7 -and -not [string]::IsNullOrWhiteSpace($fields[7])) { $fields[7] } else { "-" }
    $width = if ($fields.Count -gt 10 -and -not [string]::IsNullOrWhiteSpace($fields[10])) { $fields[10] } else { "-" }
    
    $count++
    if ($count -gt 1) {
        $null = $sbJson.AppendLine(",")
    }
    
    $nameEsc = Escape-JsonStr $name
    $typeEsc = Escape-JsonStr $type
    $addrEsc = Escape-JsonStr $address
    $cctvCntEsc = Escape-JsonStr $cctvCount
    $widthEsc = Escape-JsonStr $width
    $policeEsc = Escape-JsonStr $police
    $latRounded = [Math]::Round($latVal, 6)
    $lngRounded = [Math]::Round($lngVal, 6)
    
    $objStr = "  {`"id`":$count,`"name`":`"$nameEsc`",`"type`":`"$typeEsc`",`"address`":`"$addrEsc`",`"lat`":$latRounded,`"lng`":$lngRounded,`"cctv`":`"$cctv`",`"cctvCount`":`"$cctvCntEsc`",`"width`":`"$widthEsc`",`"police`":`"$policeEsc`"}"
              
    $null = $sbJson.Append($objStr)
}

$null = $sbJson.AppendLine()
$null = $sbJson.AppendLine("]")

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$jsonContent = $sbJson.ToString()
[System.IO.File]::WriteAllText($jsonPath, $jsonContent, $utf8NoBom)

$jsPath = "c:\Users\CSE037\Desktop\ai2026_kids\data.js"
[System.IO.File]::WriteAllText($jsPath, "window.KIDS_DATA = " + $jsonContent + ";", $utf8NoBom)

Write-Host "Successfully generated data.json and data.js with $count records!"
