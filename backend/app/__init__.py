import os
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from app.config import config

db = SQLAlchemy()
jwt = JWTManager()


def create_app(config_name=None):
    if config_name is None:
        config_name = os.getenv("FLASK_ENV", "development")

    app = Flask(__name__, static_folder="../../frontend", static_url_path="")
    app.config.from_object(config.get(config_name, config["default"]))

    # Extensions
    db.init_app(app)
    jwt.init_app(app)
    CORS(app, supports_credentials=True, origins=["http://localhost:5000", "http://127.0.0.1:5000"])

    # Register blueprints
    from app.auth import auth_bp
    from app.tasks import tasks_bp
    from app.categories import categories_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(tasks_bp, url_prefix="/api/tasks")
    app.register_blueprint(categories_bp, url_prefix="/api/categories")

    # Serve frontend
    @app.route("/")
    def index():
        return app.send_static_file("index.html")

    @app.route("/dashboard")
    def dashboard():
        return app.send_static_file("dashboard.html")

    # Create tables and seed default data
    with app.app_context():
        from app import models
        db.create_all()

    return app
