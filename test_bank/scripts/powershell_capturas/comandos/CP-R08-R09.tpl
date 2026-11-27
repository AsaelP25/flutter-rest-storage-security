try { Invoke-WebRequest -UseBasicParsing -Uri https://127.0.0.1:5443/notas } catch { $_.Exception.Message; $_.Exception.InnerException.Message }
try { Invoke-WebRequest -UseBasicParsing -Uri https://localhost:5443/notas } catch { "HTTP $([int]$_.Exception.Response.StatusCode) $($_.Exception.Response.StatusCode)" }
try { Invoke-WebRequest -UseBasicParsing -Uri http://localhost:5443/notas } catch { $_.Exception.Message }
