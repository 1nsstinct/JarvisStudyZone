# Lille lokal webserver, kun til denne computer. Stop med Ctrl+C.
param([int]$Port = 8080, [switch]$NoBrowser)

$root = [IO.Path]::GetFullPath($PSScriptRoot)
$types = @{
  '.html'  = 'text/html; charset=utf-8'
  '.css'   = 'text/css; charset=utf-8'
  '.js'    = 'text/javascript; charset=utf-8'
  '.json'  = 'application/json; charset=utf-8'
  '.woff2' = 'font/woff2'
}
$listener = New-Object Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
try { $listener.Start() } catch {
  Write-Host "Port $Port er optaget. Brug en anden: powershell -ExecutionPolicy Bypass -File server.ps1 -Port 8081"
  exit 1
}
Write-Host "Siden ligger paa http://localhost:$Port/  (stop med Ctrl+C)"
if (-not $NoBrowser) { Start-Process "http://localhost:$Port/" }

try {
  while ($true) {
    $task = $listener.GetContextAsync()
    while (-not $task.Wait(200)) { }
    $ctx = $task.Result
    try {
      $rel = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
      if ($rel -eq '') { $rel = 'index.html' }
      $file = [IO.Path]::GetFullPath([IO.Path]::Combine($root, $rel))
      $type = $types[[IO.Path]::GetExtension($file).ToLower()]
      if ($type -and $file.StartsWith($root + '\') -and [IO.File]::Exists($file)) {
        $bytes = [IO.File]::ReadAllBytes($file)
        $ctx.Response.ContentType = $type
        $ctx.Response.ContentLength64 = $bytes.Length
        $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $ctx.Response.StatusCode = 404
      }
    } catch { } finally { try { $ctx.Response.Close() } catch { } }
  }
} finally { $listener.Stop() }
