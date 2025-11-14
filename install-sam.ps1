# PowerShell script to download AWS SAM CLI installer
# Run this in PowerShell as Administrator

Write-Host "Downloading AWS SAM CLI installer..." -ForegroundColor Green

$url = "https://github.com/aws/aws-sam-cli/releases/latest/download/AWS_SAM_CLI_64_PY3.msi"
$output = "$env:TEMP\AWS_SAM_CLI_64_PY3.msi"

# Download the installer
Invoke-WebRequest -Uri $url -OutFile $output

Write-Host "Installer downloaded to: $output" -ForegroundColor Green
Write-Host ""
Write-Host "To install, run:" -ForegroundColor Yellow
Write-Host "  msiexec.exe /i $output" -ForegroundColor Cyan
Write-Host ""
Write-Host "Or double-click the file to install with GUI" -ForegroundColor Yellow

# Optionally auto-install (uncomment next line)
# Start-Process msiexec.exe -ArgumentList "/i `"$output`"" -Wait
