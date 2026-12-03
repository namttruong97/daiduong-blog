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
from routers import health

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIST_DIR = BASE_DIR / "frontend" / "dist"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="daiduong-blog",
    description="Personal blog API and web server.",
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

app.include_router(health.router)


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


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("APP_HOST", "127.0.0.1")
    port = int(os.getenv("APP_PORT", "4177"))
    reload = os.getenv("APP_RELOAD", "1") == "1"
    uvicorn.run("app:app", host=host, port=port, reload=reload)
