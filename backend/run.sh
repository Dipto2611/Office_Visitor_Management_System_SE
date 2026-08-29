#!/bin/bash

# Navigate to the script's directory (backend)
cd "$(dirname "$0")"

# Activate the virtual environment and run the app
if [ -d "venv" ]; then
    echo "Using virtual environment 'venv'..."
    ./venv/bin/python3 app.py
else
    echo "Virtual environment 'venv' not found! Falling back to global python3."
    python3 app.py
fi
