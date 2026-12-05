# Tạo lối tắt cho Bọ Màn Hình:
#  - Start Menu (kèm phím tắt Ctrl+Alt+Shift+B để MỞ app khi app đang tắt)
#  - Desktop
#  - Lối tắt "Tắt Bọ Màn Hình"
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
# Bản đóng gói: BoManHinh.exe nằm cùng thư mục. Bản mã nguồn: chạy electron.exe với thư mục dự án.
$packed = Join-Path $root 'BoManHinh.exe'
if (Test-Path $packed) { $exe = $packed; $appArg = '' } else { $exe = Join-Path $root 'node_modules\electron\dist\electron.exe'; $appArg = "`"$root`" " }
$icon = Join-Path $root 'icon.ico'
$sh = New-Object -ComObject WScript.Shell
$startMenu = [Environment]::GetFolderPath('Programs')
$desktop = [Environment]::GetFolderPath('Desktop')

function New-Link($path, $argsLine, $hotkey, $desc) {
  $l = $sh.CreateShortcut($path)
  $l.TargetPath = $exe
  $l.Arguments = $argsLine
  $l.WorkingDirectory = $root
  $l.Description = $desc
  if (Test-Path $icon) { $l.IconLocation = $icon }
  if ($hotkey) { $l.Hotkey = $hotkey }
  $l.Save()
  Write-Output "Đã tạo: $path"
}

New-Link (Join-Path $startMenu 'Bo Man Hinh.lnk') ($appArg.Trim()) 'CTRL+ALT+SHIFT+B' 'Bọ Màn Hình - côn trùng bò trên màn hình'
New-Link (Join-Path $startMenu 'Tat Bo Man Hinh.lnk') "$appArg--quit" '' 'Tắt Bọ Màn Hình'
New-Link (Join-Path $desktop 'Bo Man Hinh.lnk') ($appArg.Trim()) '' 'Bọ Màn Hình - côn trùng bò trên màn hình'
