param([string]$Caso, [string]$Sync, [string]$Out)
Add-Type @"
using System; using System.Runtime.InteropServices; using System.Text;
public class W {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc f, IntPtr l);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int hh, bool r);
  [DllImport("user32.dll")] public static extern IntPtr PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int a, out RECT r, int s);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint f);
  public struct RECT { public int L, T, R, B; }
  public static IntPtr Find(string t) { IntPtr res = IntPtr.Zero;
    EnumWindows((h, l) => { var sb = new StringBuilder(256); GetWindowText(h, sb, 256);
      if (IsWindowVisible(h) && sb.ToString().Contains(t)) { res = h; return false; } return true; }, IntPtr.Zero); return res; }
}
"@
Add-Type -AssemblyName System.Drawing
[W]::SetProcessDPIAware() | Out-Null
Start-Process wt.exe -ArgumentList @('-w','new','powershell.exe','-NoExit','-ExecutionPolicy','Bypass','-File',"`"$Sync\runner.ps1`"",'-Caso',$Caso,'-Sync',"`"$Sync`"")
$h = [IntPtr]::Zero; $t = 0
while ($h -eq [IntPtr]::Zero -and $t -lt 150) { Start-Sleep -Milliseconds 200; $h = [W]::Find("QA-$Caso"); $t++ }
if ($h -eq [IntPtr]::Zero) { throw "Ventana no encontrada" }
[W]::ShowWindow($h, 9) | Out-Null
[W]::MoveWindow($h, 80, 40, 1500, 1000, $true) | Out-Null
New-Item -ItemType File "$Sync\$Caso.found" -Force | Out-Null
$t = 0; while (-not (Test-Path "$Sync\$Caso.done") -and $t -lt 900) { Start-Sleep -Milliseconds 200; $t++ }
Start-Sleep -Milliseconds 900
[W]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 600
$r = New-Object W+RECT
[W]::DwmGetWindowAttribute($h, 9, [ref]$r, 16) | Out-Null
$wr = New-Object W+RECT
[W]::GetWindowRect($h, [ref]$wr) | Out-Null
$full = New-Object System.Drawing.Bitmap ($wr.R - $wr.L), ($wr.B - $wr.T)
$g = [System.Drawing.Graphics]::FromImage($full)
$hdc = $g.GetHdc(); [W]::PrintWindow($h, $hdc, 2) | Out-Null; $g.ReleaseHdc($hdc); $g.Dispose()
$crop = New-Object System.Drawing.Rectangle ($r.L - $wr.L), ($r.T - $wr.T), ($r.R - $r.L), ($r.B - $r.T)
$bmp = $full.Clone($crop, $full.PixelFormat)
$bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose(); $full.Dispose()
[W]::PostMessage($h, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero) | Out-Null
"found","done" | % { Remove-Item "$Sync\$Caso.$_" -ErrorAction SilentlyContinue }
"ok $Out"
