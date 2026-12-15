@echo off
echo Compiling VM-Sim Java Backend...
if not exist out mkdir out
javac -d out src\*.java
if %errorlevel% neq 0 (
    echo Compilation failed! Make sure JDK 17+ is installed.
    pause
    exit /b 1
)
echo Starting VM-Sim Java Backend on port 8080...
java -cp out Server
pause
