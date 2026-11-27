try { Invoke-WebRequest -UseBasicParsing -Uri http://localhost:5080/sesiones -Method Post -ContentType 'application/json' -Body '{"usuario":"DuglasUtec","clave":"utec123"}' } catch { $_.Exception.Message }
try { (Invoke-WebRequest -UseBasicParsing -Uri https://localhost:5443/sesiones -Method Post -ContentType 'application/json' -Body '{"usuario":"DuglasUtec","clave":"utec123"}').StatusCode } catch { "HTTP $([int]$_.Exception.Response.StatusCode) $($_.Exception.Response.StatusCode)" }

