#!/bin/bash
cd "$GITHUB_WORKSPACE" 2>/dev/null; export PYTHONPATH=.github/devices PYTHONDONTWRITEBYTECODE=1; sw_vers | tail -2; xcodebuild -version | head -1
python3 .github/devices/apple.py "$1" "$2"
