$t = Invoke-RestMethod -Method Post -Uri https://localhost:5443/sesiones -ContentType 'application/json' -Body '{"usuario":"DuglasUtec","clave":"utec123"}'
$t.vence
(Invoke-RestMethod -Uri https://localhost:5443/notas -Headers @{Authorization="Bearer $($t.token)"}).Count
Start-Sleep -Seconds 31
try { Invoke-RestMethod -Uri https://localhost:5443/notas -Headers @{Authorization="Bearer $($t.token)"} } catch { "HTTP $([int]$_.Exception.Response.StatusCode) $($_.Exception.Response.StatusCode)" }
