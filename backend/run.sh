#!/usr/bin/env bash
set -e
echo "Compiling VM-Sim Java Backend..."
mkdir -p out
javac -d out src/*.java
echo "Starting VM-Sim Java Backend on port 8080..."
java -cp out Server
