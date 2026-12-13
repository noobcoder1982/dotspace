param(
  [ValidateSet('watch', 'toggle', 'next', 'prev')]
  [string]$Action = 'watch'
)

$ErrorActionPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime] | Out-Null
[Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType=WindowsRuntime] | Out-Null

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

function AwaitOp($op, $t) {
  $asTaskGeneric.MakeGenericMethod($t).Invoke($null, @($op)).GetAwaiter().GetResult()
}

$mgr = AwaitOp ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])

if ($Action -ne 'watch') {
  $s = $mgr.GetCurrentSession()
  if ($s) {
    switch ($Action) {
      'toggle' { AwaitOp ($s.TryTogglePlayPauseAsync()) ([bool]) | Out-Null }
      'next'   { AwaitOp ($s.TrySkipNextAsync()) ([bool]) | Out-Null }
      'prev'   { AwaitOp ($s.TrySkipPreviousAsync()) ([bool]) | Out-Null }
    }
  }
  exit 0
}

$lastTrackKey = ''
$lastImage = $null

while ($true) {
  try {
    $s = $mgr.GetCurrentSession()
    if (-not $s) {
      Write-Output '{"active":false}'
    } else {
      $info = AwaitOp ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
      $pb = $s.GetPlaybackInfo()
      $tl = $s.GetTimelineProperties()
      $title = [string]$info.Title
      $artist = [string]$info.Artist
      $album = [string]$info.AlbumTitle
      $trackKey = "$title|$artist|$album"

      if ($trackKey -ne $lastTrackKey) {
        $lastTrackKey = $trackKey
        $lastImage = $null
        if ($info.Thumbnail) {
          $stream = AwaitOp ($info.Thumbnail.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
          $len = [int]$stream.Size
          if ($len -gt 0 -and $len -lt 2097152) {
            $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
            AwaitOp ($reader.LoadAsync($len)) ([uint32]) | Out-Null
            $bytes = New-Object byte[] $len
            $reader.ReadBytes($bytes)
            $ct = if ($stream.ContentType) { $stream.ContentType } else { 'image/png' }
            $lastImage = "data:$ct;base64," + [Convert]::ToBase64String($bytes)
            if ($reader -is [System.IDisposable]) { $reader.Dispose() }
          }
          if ($stream -is [System.IDisposable]) { $stream.Dispose() }
        }
      }

      $payload = [PSCustomObject]@{
        active   = [bool]($title -or $artist)
        title    = $title
        artist   = $artist
        album    = $album
        playing  = ($pb.PlaybackStatus.ToString() -eq 'Playing')
        position = [math]::Round($tl.Position.TotalSeconds, 2)
        duration = [math]::Round($tl.EndTime.TotalSeconds, 2)
        imageUrl = $lastImage
      } | ConvertTo-Json -Compress
      Write-Output $payload
    }
  } catch {
    Write-Output '{"active":false}'
  }
  Start-Sleep -Milliseconds 1000
}
