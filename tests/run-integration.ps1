param([string]$ZoteroPath = 'C:\Program Files\Zotero\zotero.exe')
$ErrorActionPreference = 'Stop'
$projectPath = Split-Path $PSScriptRoot -Parent
$runDirectory = Join-Path $projectPath ('.test-harness\' + [guid]::NewGuid().ToString('N'))
$profileDirectory = Join-Path $runDirectory 'profile'
$dataDirectory = Join-Path $env:LOCALAPPDATA ('Temp\ZoteroThemeToggleTests\' + (Split-Path $runDirectory -Leaf) + '\data')
New-Item -ItemType Directory -Path $profileDirectory,$dataDirectory -Force | Out-Null
$resultPath = Join-Path $runDirectory 'result.json'
$xpiPath = & (Join-Path $projectPath 'build.ps1')
$prefs = [ordered]@{
    'extensions.zotero.dataDir' = $dataDirectory
    'extensions.zotero.useDataDir' = $true
    'extensions.zotero.firstRun2' = $false
    'extensions.zotero.sync.autoSync' = $false
    'extensions.zotero.repository.autoUpdate' = $false
    'extensions.zotero.reportTranslationFailure' = $false
    'extensions.zotero.firstRunGuidance' = $false
    'app.update.auto' = $false
    'app.update.enabled' = $false
    'extensions.update.enabled' = $false
    'extensions.autoDisableScopes' = 0
    'extensions.startupScanScopes' = 15
    'extensions.logging.enabled' = $true
    'xpinstall.signatures.required' = $false
    'themeToggle.integrationProfile' = $true
    'themeToggle.integrationResult' = $resultPath
    'themeToggle.integrationXPI' = $xpiPath
    'devtools.debugger.remote-enabled' = $true
    'devtools.debugger.chrome-enabled' = $true
    'devtools.debugger.prompt-connection' = $false
    'devtools.debugger.remote-port' = 50231
}
$lines = foreach ($key in $prefs.Keys) {
    $encodedValue = ConvertTo-Json -InputObject $prefs[$key] -Compress
    'user_pref("' + $key + '", ' + $encodedValue + ');'
}
$lines | Set-Content -LiteralPath (Join-Path $profileDirectory 'user.js') -Encoding utf8
$headlessBefore = $env:MOZ_HEADLESS
try {
    $env:MOZ_HEADLESS = '1'
    $process = Start-Process -FilePath $ZoteroPath -ArgumentList @('-no-remote', '-profile', ('"' + $profileDirectory + '"'), '-chrome', 'chrome://zotero/content/zoteroPane.xhtml', '-ZoteroDebugText', '-ZoteroSkipBundledFiles', '-debugger') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $runDirectory 'stdout.log') -RedirectStandardError (Join-Path $runDirectory 'stderr.log')
    Write-Output "Test process: $($process.Id)"
    Write-Output "Test output: $runDirectory"
    $deadline = (Get-Date).AddSeconds(90)
    while ((Get-Date) -lt $deadline -and !(Get-NetTCPConnection -LocalAddress '127.0.0.1' -LocalPort 50231 -State Listen -ErrorAction SilentlyContinue)) {
        Start-Sleep -Milliseconds 500
    }
    & node (Join-Path $PSScriptRoot 'debugger-driver.cjs') 50231 (Join-Path $PSScriptRoot 'integration-bootstrap.js')
    if ($LASTEXITCODE -ne 0) { throw 'Could not start integration test driver.' }
    # Zotero's Windows launcher can exit after handing off to a child process.
    while ((Get-Date) -lt $deadline -and !(Test-Path -LiteralPath $resultPath)) {
        Start-Sleep -Milliseconds 500
    }
    if (!(Test-Path -LiteralPath $resultPath)) {
        throw "Integration test did not produce results. Inspect $runDirectory."
    }
    $result = Get-Content -LiteralPath $resultPath -Raw | ConvertFrom-Json
    $result | ConvertTo-Json -Depth 5
    if (!$result.passed) { throw $result.error }
}
finally {
    $env:MOZ_HEADLESS = $headlessBefore
    Get-CimInstance Win32_Process -Filter "name='zotero.exe'" |
        Where-Object { $_.CommandLine -and $_.CommandLine.Contains($profileDirectory) } |
        ForEach-Object { Stop-Process -Id $_.ProcessId -ErrorAction SilentlyContinue }
}
