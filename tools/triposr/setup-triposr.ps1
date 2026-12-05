# Cài TripoSR (AI ảnh -> 3D) cho Bọ Màn Hình. Tuỳ chọn — app vẫn chạy được khi không có.
# Cần: Windows x64, Python 3.10, Git, card NVIDIA (CUDA 12.x) với ~6 GB VRAM. Dung lượng tải ~5 GB.
# Dùng:  powershell -ExecutionPolicy Bypass -File setup-triposr.ps1 [-Target "<thư mục>"]
# Mặc định cài vào thư mục "TripoSR" cạnh BoManHinh.exe (app tự nhận).
param([string]$Target = '')
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $Target) {
  $app = Resolve-Path (Join-Path $here '..\..')
  $Target = Join-Path $app 'TripoSR'
}
Write-Output "Cài TripoSR vào: $Target"
if (-not (Test-Path (Join-Path $Target 'run.py'))) {
  git clone --depth 1 https://github.com/VAST-AI-Research/TripoSR.git $Target
}
Set-Location $Target
if (-not (Test-Path 'venv\Scripts\python.exe')) { py -3.10 -m venv venv }
$py = Join-Path $Target 'venv\Scripts\python.exe'
& $py -m pip install --upgrade pip
& $py -m pip install torch==2.5.1 torchvision==0.20.1 --index-url https://download.pytorch.org/whl/cu124
# torchmcubes cần biên dịch CUDA -> thay bằng PyMCubes (bản vá isosurface.py)
(Get-Content requirements.txt) | Where-Object { $_ -notmatch 'torchmcubes|gradio' } | Set-Content req-nomc.txt
& $py -m pip install -r req-nomc.txt PyMCubes onnxruntime
Copy-Item (Join-Path $here 'isosurface.py') 'tsr\models\isosurface.py' -Force
Copy-Item (Join-Path $here 'fix_glb.py') . -Force
Copy-Item (Join-Path $here 'image_to_glb.bat') . -Force
Write-Output 'Xong. Lần chạy đầu sẽ tải model TripoSR (~1.7 GB) vào TripoSR\models.'
