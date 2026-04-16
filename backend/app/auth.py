from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from flask_jwt_extended import (
    create_access_token,
    jwt_required,
    get_jwt_identity,
    set_access_cookies,
    unset_jwt_cookies,
)
from app import db
from app.models import User, Category

auth_bp = Blueprint("auth", __name__)

DEFAULT_CATEGORIES = [
    {"name": "Work", "color": "#6366f1", "icon": "💼"},
    {"name": "Personal", "color": "#ec4899", "icon": "🏠"},
    {"name": "Study", "color": "#f59e0b", "icon": "📚"},
    {"name": "Ideas", "color": "#10b981", "icon": "💡"},
]


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json()

    if not data:
        return jsonify({"error": "No data provided"}), 400

    username = data.get("username", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not username or not email or not password:
        return jsonify({"error": "Username, email and password are required"}), 400

    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400

    if User.query.filter_by(username=username).first():
        return jsonify({"error": "Username already taken"}), 409

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email already registered"}), 409

    user = User(
        username=username,
        email=email,
        password_hash=generate_password_hash(password),
    )
    db.session.add(user)
    db.session.flush()

    # Seed default categories for new user
    for cat in DEFAULT_CATEGORIES:
        category = Category(
            name=cat["name"],
            color=cat["color"],
            icon=cat["icon"],
            user_id=user.id,
        )
        db.session.add(category)

    db.session.commit()

    access_token = create_access_token(identity=str(user.id))
    response = jsonify({"message": "Account created successfully", "user": user.to_dict()})
    set_access_cookies(response, access_token)
    return response, 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json()

    if not data:
        return jsonify({"error": "No data provided"}), 400

    identifier = data.get("identifier", "").strip()  # email or username
    password = data.get("password", "")

    if not identifier or not password:
        return jsonify({"error": "Identifier and password are required"}), 400

    user = User.query.filter(
        (User.email == identifier.lower()) | (User.username == identifier)
    ).first()

    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({"error": "Invalid credentials"}), 401

    access_token = create_access_token(identity=str(user.id))
    response = jsonify({"message": "Login successful", "user": user.to_dict()})
    set_access_cookies(response, access_token)
    return response, 200


@auth_bp.route("/logout", methods=["POST"])
def logout():
    response = jsonify({"message": "Logged out successfully"})
    unset_jwt_cookies(response)
    return response, 200


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user:
        return jsonify({"error": "User not found"}), 404
    return jsonify({"user": user.to_dict()}), 200
