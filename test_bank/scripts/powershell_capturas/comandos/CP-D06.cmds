$d = (Invoke-RestMethod -Method Post -Uri https://localhost:5443/sesiones -ContentType 'application/json' -Body '{"usuario":"DuglasUtec","clave":"utec123"}').token
$r = Invoke-WebRequest -UseBasicParsing -Uri https://localhost:5443/notas -Headers @{Authorization="Bearer $d"}
"HTTP $($r.StatusCode)"
$r.Headers
