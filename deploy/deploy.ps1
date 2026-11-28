param([ValidateSet('frontend', 'api', 'mongo')][string]$Service = 'frontend')
$ErrorActionPreference = 'Stop'
$frontendDirectory = Split-Path $PSScriptRoot -Parent
$localFly = Join-Path $frontendDirectory '.hallmark/flyctl/flyctl.exe'
$flyCommand = if (Test-Path -LiteralPath $localFly) { $localFly } else { 'flyctl' }

switch ($Service) {
    'frontend' {
        & $flyCommand deploy $frontendDirectory --config (Join-Path $frontendDirectory 'fly.toml') --ha=false --yes
    }
    'api' {
        $backendDirectory = [IO.Path]::GetFullPath((Join-Path $frontendDirectory '../../bookenstein-backend'))
        & $flyCommand deploy $backendDirectory --config (Join-Path $PSScriptRoot 'api.fly.toml') --ha=false --yes
    }
    'mongo' {
        & $flyCommand deploy $frontendDirectory --config (Join-Path $PSScriptRoot 'mongo.fly.toml') --ha=false --yes
    }
}
if ($LASTEXITCODE -ne 0) { throw "Deployment failed: $Service" }
