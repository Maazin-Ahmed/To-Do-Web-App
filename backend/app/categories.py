from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models import Category, Task

categories_bp = Blueprint("categories", __name__)


@categories_bp.route("/", methods=["GET"])
@jwt_required()
def get_categories():
    user_id = int(get_jwt_identity())
    categories = Category.query.filter_by(user_id=user_id).all()
    result = []
    for cat in categories:
        cat_dict = cat.to_dict()
        cat_dict["task_count"] = Task.query.filter_by(category_id=cat.id, user_id=user_id).count()
        result.append(cat_dict)
    return jsonify({"categories": result}), 200


@categories_bp.route("/", methods=["POST"])
@jwt_required()
def create_category():
    user_id = int(get_jwt_identity())
    data = request.get_json()

    if not data or not data.get("name", "").strip():
        return jsonify({"error": "Name is required"}), 400

    category = Category(
        name=data["name"].strip(),
        color=data.get("color", "#6366f1"),
        icon=data.get("icon", "📋"),
        user_id=user_id,
    )
    db.session.add(category)
    db.session.commit()
    return jsonify({"category": category.to_dict(), "message": "Category created"}), 201


@categories_bp.route("/<int:cat_id>", methods=["DELETE"])
@jwt_required()
def delete_category(cat_id):
    user_id = int(get_jwt_identity())
    category = Category.query.filter_by(id=cat_id, user_id=user_id).first()

    if not category:
        return jsonify({"error": "Category not found"}), 404

    # Unlink tasks from this category
    Task.query.filter_by(category_id=cat_id, user_id=user_id).update({"category_id": None})
    db.session.delete(category)
    db.session.commit()
    return jsonify({"message": "Category deleted"}), 200
