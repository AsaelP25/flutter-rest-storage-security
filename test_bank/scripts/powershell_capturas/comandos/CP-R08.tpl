Get-ChildItem Cert:\CurrentUser\My | Where-Object Subject -eq 'CN=localhost-no-confiable' | Format-List Subject, Issuer, Thumbprint, NotAfter
try { Invoke-WebRequest -UseBasicParsing -Uri https://localhost:5443/notas } catch { $_.Exception.Message }
