"""FastAPI web server for daiduong-blog."""

from __future__ import annotations

import os
from contextlib import asynccontextmanager
from pathlib import Path

try:
    from dotenv import load_dotenv

    load_dotenv(Path(__file__).resolve().parent / ".env")
except ImportError:
    pass

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles

from database import init_db
from routers import admin, bgg, health, posts, settings

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIST_DIR = BASE_DIR / "frontend" / "dist"
UPLOADS_DIR = BASE_DIR / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="Đại Dương Boardgame",
    description="Blog review boardgame cá nhân — Đại Dương Boardgame.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount(
    "/assets",
    StaticFiles(directory=str(FRONTEND_DIST_DIR / "assets"), check_dir=False),
    name="frontend-assets",
)
app.mount(
    "/images",
    StaticFiles(directory=str(FRONTEND_DIST_DIR / "images"), check_dir=False),
    name="frontend-images",
)
app.mount(
    "/uploads",
    StaticFiles(directory=str(UPLOADS_DIR), check_dir=False),
    name="uploads",
)

app.include_router(health.router)
app.include_router(admin.router)
app.include_router(bgg.router)
app.include_router(posts.router)
app.include_router(settings.router)


def _serve_spa_or_placeholder() -> HTMLResponse:
    dist_index = FRONTEND_DIST_DIR / "index.html"
    if dist_index.exists():
        return HTMLResponse(
            content=dist_index.read_text(encoding="utf-8"),
            headers={"Cache-Control": "no-cache"},
        )
    return HTMLResponse(
        content="<!doctype html><html><body><h1>daiduong-blog</h1><p>Run <code>npm --prefix frontend run build</code> to build the frontend.</p></body></html>",
        status_code=200,
    )


@app.get("/", response_class=HTMLResponse)
async def index() -> HTMLResponse:
    return _serve_spa_or_placeholder()


@app.get("/admin", response_class=HTMLResponse)
async def admin_page() -> HTMLResponse:
    return _serve_spa_or_placeholder()


@app.get("/gioi-thieu", response_class=HTMLResponse)
async def about_page() -> HTMLResponse:
    return _serve_spa_or_placeholder()


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("APP_HOST", "127.0.0.1")
    port = int(os.getenv("APP_PORT", "4177"))
    reload = os.getenv("APP_RELOAD", "1") == "1"
    uvicorn.run("app:app", host=host, port=port, reload=reload)
