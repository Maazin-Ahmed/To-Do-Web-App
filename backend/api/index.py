"""
Vercel serverless entry point for TaskFlow Flask app.
This file is the bridge between Vercel's serverless runtime and Flask.
"""
import sys
import os

# Add the backend directory to Python path so Flask app can be imported
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app import create_app

# Create the Flask app — Vercel calls this `app` object
app = create_app()
