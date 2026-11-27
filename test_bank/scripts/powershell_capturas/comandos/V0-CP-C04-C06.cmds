try { "HTTP " + (Invoke-WebRequest -UseBasicParsing -Uri https://localhost:5443/notas).StatusCode } catch { "HTTP $([int]$_.Exception.Response.StatusCode) $($_.Exception.Response.StatusCode)" }
$d = (Invoke-RestMethod -Method Post -Uri https://localhost:5443/sesiones -ContentType 'application/json' -Body '{"usuario":"DuglasUtec","clave":"utec123"}').token
$p = $d.Split('.')
$json = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($p[1].Replace('-','+').Replace('_','/').PadRight([math]::Ceiling($p[1].Length/4)*4,'='))); $json
$falso = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($json -replace 'estudiante','docente'))).TrimEnd('=').Replace('+','-').Replace('/','_')
try { "HTTP " + (Invoke-WebRequest -UseBasicParsing -Uri https://localhost:5443/resumen -Headers @{Authorization="Bearer $($p[0]).$falso.$($p[2])"}).StatusCode } catch { "HTTP $([int]$_.Exception.Response.StatusCode) $($_.Exception.Response.StatusCode)" }
$none = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes('{"alg":"none","typ":"JWT"}')).TrimEnd('=')
try { "HTTP " + (Invoke-WebRequest -UseBasicParsing -Uri https://localhost:5443/notas -Headers @{Authorization="Bearer $none.$($p[1])."}).StatusCode } catch { "HTTP $([int]$_.Exception.Response.StatusCode) $($_.Exception.Response.StatusCode)" }
