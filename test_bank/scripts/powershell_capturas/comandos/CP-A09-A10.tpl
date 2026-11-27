$d = (Invoke-RestMethod -Method Post -Uri https://localhost:5443/sesiones -ContentType 'application/json' -Body '{"usuario":"DuglasUtec","clave":"utec123"}').token
$a = (Invoke-RestMethod -Method Post -Uri https://localhost:5443/sesiones -ContentType 'application/json' -Body '{"usuario":"AsaelUtec","clave":"utec123"}').token
try { Invoke-RestMethod -Uri https://localhost:5443/notas/3 -Headers @{Authorization="Bearer $d"} } catch { "HTTP $([int]$_.Exception.Response.StatusCode) $($_.Exception.Response.StatusCode)" }
try { Invoke-RestMethod -Method Put -Uri https://localhost:5443/notas/3 -Headers @{Authorization="Bearer $d"} -ContentType 'application/json' -Body '{"titulo":"hack","texto":"hack"}' } catch { "HTTP $([int]$_.Exception.Response.StatusCode) $($_.Exception.Response.StatusCode)" }
Invoke-RestMethod -Uri https://localhost:5443/notas/3 -Headers @{Authorization="Bearer $a"} | Format-List
