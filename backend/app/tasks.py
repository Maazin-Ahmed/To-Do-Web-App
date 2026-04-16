from datetime import date
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models import Task

tasks_bp = Blueprint("tasks", __name__)


@tasks_bp.route("/", methods=["GET"])
@jwt_required()
def get_tasks():
    user_id = int(get_jwt_identity())
    query = Task.query.filter_by(user_id=user_id)

    # Filters
    status = request.args.get("status")
    priority = request.args.get("priority")
    category_id = request.args.get("category_id")
    search = request.args.get("search", "").strip()
    sort = request.args.get("sort", "created_at_desc")

    if status:
        query = query.filter(Task.status == status)
    if priority:
        query = query.filter(Task.priority == priority)
    if category_id:
        query = query.filter(Task.category_id == int(category_id))
    if search:
        query = query.filter(
            Task.title.ilike(f"%{search}%") | Task.description.ilike(f"%{search}%")
        )

    # Sorting
    sort_map = {
        "created_at_desc": Task.created_at.desc(),
        "created_at_asc": Task.created_at.asc(),
        "due_date_asc": Task.due_date.asc(),
        "due_date_desc": Task.due_date.desc(),
        "priority_desc": Task.priority.desc(),
        "title_asc": Task.title.asc(),
    }
    query = query.order_by(sort_map.get(sort, Task.created_at.desc()))

    tasks = query.all()
    return jsonify({"tasks": [t.to_dict() for t in tasks]}), 200


@tasks_bp.route("/stats", methods=["GET"])
@jwt_required()
def get_stats():
    user_id = int(get_jwt_identity())
    today = date.today()

    total = Task.query.filter_by(user_id=user_id).count()
    completed = Task.query.filter_by(user_id=user_id, status="completed").count()
    in_progress = Task.query.filter_by(user_id=user_id, status="in_progress").count()
    pending = Task.query.filter_by(user_id=user_id, status="pending").count()
    overdue = (
        Task.query.filter(
            Task.user_id == user_id,
            Task.due_date < today,
            Task.status != "completed",
        ).count()
    )

    completion_rate = round((completed / total * 100) if total > 0 else 0, 1)

    return jsonify({
        "total": total,
        "completed": completed,
        "in_progress": in_progress,
        "pending": pending,
        "overdue": overdue,
        "completion_rate": completion_rate,
    }), 200


@tasks_bp.route("/", methods=["POST"])
@jwt_required()
def create_task():
    user_id = int(get_jwt_identity())
    data = request.get_json()

    if not data or not data.get("title", "").strip():
        return jsonify({"error": "Title is required"}), 400

    due_date = None
    if data.get("due_date"):
        try:
            from datetime import datetime
            due_date = datetime.strptime(data["due_date"], "%Y-%m-%d").date()
        except ValueError:
            return jsonify({"error": "Invalid date format (use YYYY-MM-DD)"}), 400

    task = Task(
        title=data["title"].strip(),
        description=data.get("description", "").strip(),
        priority=data.get("priority", "medium"),
        status=data.get("status", "pending"),
        due_date=due_date,
        category_id=data.get("category_id"),
        user_id=user_id,
    )
    db.session.add(task)
    db.session.commit()
    return jsonify({"task": task.to_dict(), "message": "Task created"}), 201


@tasks_bp.route("/<int:task_id>", methods=["PUT"])
@jwt_required()
def update_task(task_id):
    user_id = int(get_jwt_identity())
    task = Task.query.filter_by(id=task_id, user_id=user_id).first()

    if not task:
        return jsonify({"error": "Task not found"}), 404

    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    if "title" in data:
        task.title = data["title"].strip()
    if "description" in data:
        task.description = data["description"].strip()
    if "priority" in data:
        task.priority = data["priority"]
    if "status" in data:
        task.status = data["status"]
    if "category_id" in data:
        task.category_id = data["category_id"]
    if "due_date" in data:
        if data["due_date"]:
            from datetime import datetime
            task.due_date = datetime.strptime(data["due_date"], "%Y-%m-%d").date()
        else:
            task.due_date = None

    from datetime import datetime, timezone
    task.updated_at = datetime.now(timezone.utc)
    db.session.commit()
    return jsonify({"task": task.to_dict(), "message": "Task updated"}), 200


@tasks_bp.route("/<int:task_id>", methods=["DELETE"])
@jwt_required()
def delete_task(task_id):
    user_id = int(get_jwt_identity())
    task = Task.query.filter_by(id=task_id, user_id=user_id).first()

    if not task:
        return jsonify({"error": "Task not found"}), 404

    db.session.delete(task)
    db.session.commit()
    return jsonify({"message": "Task deleted"}), 200
