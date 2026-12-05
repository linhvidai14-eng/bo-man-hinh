@echo off
rem TripoSR: anh -> model 3D .glb (mau dinh, Y-up). Dung: image_to_glb.bat "anh.png" "thu_muc_ra"
rem Model AI tai ve nam trong thu muc models\ ben canh file nay.
set HF_HOME=%~dp0models\huggingface
set U2NET_HOME=%~dp0models\rembg
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
"%~dp0venv\Scripts\python.exe" run.py %1 --output-dir %2 --model-save-format glb --mc-resolution 256 || exit /b 1
"%~dp0venv\Scripts\python.exe" fix_glb.py %2
