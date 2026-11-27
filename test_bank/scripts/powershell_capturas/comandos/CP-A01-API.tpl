$login = Invoke-RestMethod -Method Post -Uri https://localhost:5443/sesiones -ContentType 'application/json' -Body '{"usuario":"DuglasUtec","clave":"utec123"}'
$login | Format-List
Invoke-RestMethod -Uri https://localhost:5443/notas -Headers @{Authorization="Bearer $($login.token)"} | Format-Table -AutoSize
