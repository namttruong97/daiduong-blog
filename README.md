# daiduong-blog

Personal blog web application built with **FastAPI + SQLite** on the backend and **React + TypeScript + Vite + Tailwind CSS** on the frontend. One Python process serves both the API and the built frontend.

## Tech Stack

- **Backend:** Python 3, FastAPI, Uvicorn, SQLite, httpx
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, oxlint
- **Tests:** pytest

## Project Structure

```text
app.py                  FastAPI app: API routes, SPA static serving
database.py             SQLite schema & helpers (data/daiduong_blog.db)
routers/                API routers
frontend/               React + TypeScript + Vite + Tailwind app
tests/                  pytest suite
```

## Getting Started

Requirements: **Python 3.10+** and **Node.js 22.12+**.

```bash
# 1. Create and activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate

# 2. Install Python dependencies
pip install -r requirements.txt

# 3. Install frontend dependencies & build
npm --prefix frontend install
npm --prefix frontend run build

# 4. Run the app (UI + API on the same port)
python app.py
```

For frontend development with hot reload:

```bash
# Terminal 1: FastAPI backend
python app.py

# Terminal 2: Vite dev server (proxies /api to http://127.0.0.1:4177)
npm --prefix frontend run dev
```

## Testing & Linting

```bash
pytest
npm --prefix frontend run lint
npm --prefix frontend run build
```
