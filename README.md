# TaskFlow 📋

A **premium full-stack To-Do web application** built for post-graduation coursework.

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Python 3 + Flask |
| **Database** | PostgreSQL + SQLAlchemy ORM |
| **Auth** | JWT via Flask-JWT-Extended (httpOnly cookies) |
| **Frontend** | Vanilla HTML, CSS, JavaScript |

## Features

- 🔐 User registration & login (JWT auth)
- ✅ Create, edit, delete, and complete tasks
- 🏷️ Custom categories with emoji + color
- 🎯 Priority levels: Low / Medium / High / Urgent
- 📅 Due dates with overdue detection
- ⚡ Task status: Pending → In Progress → Completed
- 🔍 Real-time search + filter by status/priority/category/sort
- 📊 Dashboard with animated stats (total, completed, in-progress, overdue)
- 🎉 Confetti animation on task completion
- ⌨️ Keyboard shortcuts (N = new task, Esc = close modal)

## Project Structure

```
codels/
├── backend/
│   ├── app/
│   │   ├── __init__.py       # Flask app factory
│   │   ├── config.py         # Config classes
│   │   ├── models.py         # SQLAlchemy models
│   │   ├── auth.py           # Auth blueprint
│   │   ├── tasks.py          # Tasks blueprint
│   │   └── categories.py     # Categories blueprint
│   ├── run.py                # Entry point
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── index.html            # Login/Register page
│   ├── dashboard.html        # Main app
│   ├── css/style.css
│   └── js/
│       ├── api.js
│       ├── auth.js
│       └── app.js
└── README.md
```

## Setup & Run

### 1. Install PostgreSQL & create the database

```bash
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo -u postgres psql -c "CREATE USER postgres WITH PASSWORD 'postgres';"
sudo -u postgres createdb taskflow
```

### 2. Install Python dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 3. Configure environment

Edit `backend/.env` if your PostgreSQL credentials differ:
```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/taskflow
```

### 4. Run the app

```bash
cd backend
python run.py
```

Open: **http://localhost:5000**

## API Endpoints

### Auth (`/api/auth`)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/register` | Create account |
| POST | `/login` | Sign in |
| POST | `/logout` | Sign out |
| GET | `/me` | Current user info |

### Tasks (`/api/tasks`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | List tasks (with filters) |
| POST | `/` | Create task |
| PUT | `/<id>` | Update task |
| DELETE | `/<id>` | Delete task |
| GET | `/stats` | Dashboard statistics |

### Categories (`/api/categories`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | List categories |
| POST | `/` | Create category |
| DELETE | `/<id>` | Delete category |
