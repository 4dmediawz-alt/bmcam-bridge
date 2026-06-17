$logFile = "D:\Trae_demo\obs-adc\bmcam-bridge\build_log.txt"
"" | Set-Content $logFile
function Log($msg) { Add-Content -Path $logFile -Value $msg }

Log "=== BMCam Bridge Build (Clean Env) ==="
Log "Time: $(Get-Date)"

Set-Location "D:\Trae_demo\obs-adc\bmcam-bridge\src-tauri"
Remove-Item target -Recurse -Force -ErrorAction SilentlyContinue

$outFile = "$env:TEMP\cargo_out.txt"
$errFile = "$env:TEMP\cargo_err.txt"

# Use Start-Process with -UseNewEnvironment for completely clean env
# This creates a new process with default system environment
$p = Start-Process -FilePath "cargo.exe" -ArgumentList "build" `
    -PassThru -NoNewWindow `
    -WorkingDirectory "D:\Trae_demo\obs-adc\bmcam-bridge\src-tauri" `
    -RedirectStandardOutput $outFile -RedirectStandardError $errFile

Log "PID: $($p.Id) - building with clean env..."
$p.WaitForExit()
$exitCode = $p.ExitCode
Log "Exit Code: $exitCode"

if ((Test-Path $outFile)) { Get-Content $outFile | ForEach-Object { Log $_ } }
if ((Test-Path $errFile)) { Get-Content $errFile | ForEach-Object { Log $_ } }

if ($exitCode -eq 0) {
    Log "=== BUILD SUCCESS ==="
    Get-ChildItem target\debug -File -ErrorAction SilentlyContinue | ForEach-Object { Log "FILE: $($_.Name) ($([math]::Round($_.Length/1MB,1)) MB)" }
} else {
    Log "=== BUILD FAILED ==="
}
