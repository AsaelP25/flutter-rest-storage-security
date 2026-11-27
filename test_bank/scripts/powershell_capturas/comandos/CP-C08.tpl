$d = (Invoke-RestMethod -Method Post -Uri https://localhost:5443/sesiones -ContentType 'application/json' -Body '{"usuario":"DuglasUtec","clave":"utec123"}').token
# La app solo borra el token localmente al pulsar Cerrar sesion; la API no tiene endpoint de cierre
Start-Sleep -Seconds 60
Invoke-RestMethod -Uri https://localhost:5443/notas -Headers @{Authorization="Bearer $d"} | Format-Table -AutoSize
