@echo off
setlocal enabledelayedexpansion

echo ============================================
echo   Kiem tra va cai dat Python
echo ============================================

where python >nul 2>nul
if %errorlevel%==0 (
    echo Python da duoc cai dat, bo qua buoc cai dat.
    goto INSTALL_LIBS
)

echo Khong tim thay Python, dang tai installer...
set PY_VERSION=3.11.9
set PY_INSTALLER=python-installer.exe
set PY_URL=https://www.python.org/ftp/python/%PY_VERSION%/python-%PY_VERSION%-amd64.exe

curl -L -o %PY_INSTALLER% %PY_URL%

if not exist %PY_INSTALLER% (
    echo Tai installer that bai. Vui long kiem tra ket noi mang.
    goto END
)

echo Dang cai dat Python (che do im lang)...
start /wait "" %PY_INSTALLER% /quiet InstallAllUsers=0 PrependPath=1 Include_pip=1

del %PY_INSTALLER%

echo Cai dat Python hoan tat.

:INSTALL_LIBS
echo ============================================
echo   Cai dat thu vien huggingface_hub
echo ============================================

set PY_EXE=python
set USER_PY=%LocalAppData%\Programs\Python\Python311\python.exe

if exist "%USER_PY%" (
    set PY_EXE="%USER_PY%"
)

%PY_EXE% -m pip install --upgrade pip
%PY_EXE% -m pip install huggingface_hub

echo ============================================
echo   Hoan tat!
echo ============================================

:END
echo.
echo Nhan phim bat ky de dong cua so nay...
pause