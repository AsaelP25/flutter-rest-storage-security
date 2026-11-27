$codigos = 1..62 | ForEach-Object { try { Invoke-RestMethod -Method Post -Uri https://localhost:5443/sesiones -ContentType 'application/json' -Body '{"usuario":"DuglasUtec","clave":"mala"}' } catch { [int]$_.Exception.Response.StatusCode } }
$codigos | Group-Object | Format-Table Count, @{n='HTTP';e={$_.Name}} -AutoSize
"Primer 429 en el intento #$([array]::IndexOf($codigos, 429) + 1)"
