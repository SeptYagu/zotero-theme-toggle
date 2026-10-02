$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
$outputDirectory = Join-Path $PSScriptRoot 'dist'
New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null
$manifest = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'manifest.json') -Raw -Encoding utf8 | ConvertFrom-Json
$outputPath = Join-Path $outputDirectory "zotero-theme-toggle-$($manifest.version).xpi"
$stream = [System.IO.File]::Open($outputPath, [System.IO.FileMode]::Create)
$archive = [System.IO.Compression.ZipArchive]::new($stream, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($relativePath in @('manifest.json', 'bootstrap.js', 'icons/sun.svg', 'icons/moon.svg', 'icons/auto.svg', 'LICENSE')) {
        $entry = $archive.CreateEntry($relativePath, [System.IO.Compression.CompressionLevel]::Optimal)
        # Stable timestamps make rebuilds of the same source reproducible.
        $entry.LastWriteTime = [DateTimeOffset]::new(2026, 10, 1, 0, 0, 0, [TimeSpan]::Zero)
        $entryStream = $entry.Open()
        try {
            $bytes = [System.IO.File]::ReadAllBytes((Join-Path $PSScriptRoot $relativePath))
            $entryStream.Write($bytes, 0, $bytes.Length)
        }
        finally { $entryStream.Dispose() }
    }
}
finally { $archive.Dispose(); $stream.Dispose() }
Write-Output $outputPath
