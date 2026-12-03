"""FastAPI web server for daiduong-blog."""

from __future__ import annotations

import html
import os
import re
from contextlib import asynccontextmanager
from pathlib import Path

try:
    from dotenv import load_dotenv

    load_dotenv(Path(__file__).resolve().parent / ".env")
except ImportError:
    pass

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles

from database import get_connection, init_db
from routers import admin, bgg, health, posts, settings
from routers.settings import read_site_content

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


def _strip_rich_markup(text: str) -> str:
    cleaned = re.sub(r"\[color=#[0-9a-fA-F]{3,8}\](.*?)\[/color\]", r"\1", text)
    cleaned = re.sub(r"\[icon:[a-z0-9-]+\]", "", cleaned)
    cleaned = re.sub(r"(\*\*|__|\*)", "", cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def _external_origin(request: Request) -> str:
    proto = request.headers.get("x-forwarded-proto", "").split(",")[0].strip() or request.url.scheme
    host = request.headers.get("x-forwarded-host", "").split(",")[0].strip() or request.headers.get("host", "")
    if host:
        return f"{proto}://{host}"
    return str(request.base_url).rstrip("/")


def _abs_url(origin: str, path_or_url: str) -> str:
    if path_or_url.startswith(("http://", "https://")):
        return path_or_url
    return f"{origin}/{path_or_url.lstrip('/')}"


def _inject_meta(
    raw_html: str,
    request: Request,
    *,
    title: str,
    description: str,
    image: str,
    og_type: str = "website",
) -> str:
    origin = _external_origin(request)
    abs_url = f"{origin}{request.url.path}"
    abs_img = _abs_url(origin, image or "/images/logo-pixel.jpg")
    safe_title = html.escape(title, quote=True)
    safe_desc = html.escape(description[:240], quote=True)
    safe_url = html.escape(abs_url, quote=True)
    safe_img = html.escape(abs_img, quote=True)
    safe_type = html.escape(og_type, quote=True)

    replacements = [
        (r"<title>.*?</title>", f"<title>{safe_title}</title>"),
        (r'(<meta\s+name="description"\s+content=")[^"]*(")', rf"\g<1>{safe_desc}\g<2>"),
        (r'(<meta\s+property="og:type"\s+content=")[^"]*(")', rf"\g<1>{safe_type}\g<2>"),
        (r'(<meta\s+property="og:url"\s+content=")[^"]*(")', rf"\g<1>{safe_url}\g<2>"),
        (r'(<meta\s+property="og:title"\s+content=")[^"]*(")', rf"\g<1>{safe_title}\g<2>"),
        (r'(<meta\s+property="og:description"\s+content=")[^"]*(")', rf"\g<1>{safe_desc}\g<2>"),
        (r'(<meta\s+property="og:image"\s+content=")[^"]*(")', rf"\g<1>{safe_img}\g<2>"),
        (r'(<meta\s+name="twitter:title"\s+content=")[^"]*(")', rf"\g<1>{safe_title}\g<2>"),
        (r'(<meta\s+name="twitter:description"\s+content=")[^"]*(")', rf"\g<1>{safe_desc}\g<2>"),
        (r'(<meta\s+name="twitter:image"\s+content=")[^"]*(")', rf"\g<1>{safe_img}\g<2>"),
    ]
    out = raw_html
    for pattern, repl in replacements:
        out = re.sub(pattern, repl, out, flags=re.DOTALL)
    return out


def _serve_spa_or_placeholder(
    request: Request,
    *,
    title: str | None = None,
    description: str | None = None,
    image: str | None = None,
    og_type: str = "website",
) -> HTMLResponse:
    dist_index = FRONTEND_DIST_DIR / "index.html"
    if dist_index.exists():
        site = read_site_content()
        resolved_title = title or "Đại Dương Boardgame"
        resolved_desc = description or _strip_rich_markup(str(site.get("hero_intro", "")))
        resolved_img = image or "/images/logo-pixel.jpg"
        content = _inject_meta(
            dist_index.read_text(encoding="utf-8"),
            request,
            title=resolved_title,
            description=resolved_desc,
            image=resolved_img,
            og_type=og_type,
        )
        return HTMLResponse(content=content, headers={"Cache-Control": "no-cache"})
    return HTMLResponse(
        content="<!doctype html><html><body><h1>Đại Dương Boardgame</h1><p>Run <code>npm --prefix frontend run build</code> to build the frontend.</p></body></html>",
        status_code=200,
    )


@app.get("/", response_class=HTMLResponse)
async def index(request: Request) -> HTMLResponse:
    return _serve_spa_or_placeholder(request)


@app.get("/admin", response_class=HTMLResponse)
async def admin_page(request: Request) -> HTMLResponse:
    return _serve_spa_or_placeholder(request, title="Quản trị — Đại Dương Boardgame")


@app.get("/gioi-thieu", response_class=HTMLResponse)
async def about_page(request: Request) -> HTMLResponse:
    site = read_site_content()
    return _serve_spa_or_placeholder(
        request,
        title="Giới thiệu — Đại Dương Boardgame",
        description=_strip_rich_markup(str(site.get("about_subtitle", "") or site.get("footer_bio", ""))),
    )


@app.get("/post/{slug}", response_class=HTMLResponse)
async def post_page(slug: str, request: Request) -> HTMLResponse:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT title, excerpt, cover_image FROM posts WHERE slug = ? AND published = 1 AND deleted_at IS NULL",
            (slug,),
        ).fetchone()
    if row:
        return _serve_spa_or_placeholder(
            request,
            title=f"{row['title']} — Đại Dương Boardgame",
            description=_strip_rich_markup(row["excerpt"] or ""),
            image=row["cover_image"] or "/images/logo-pixel.jpg",
            og_type="article",
        )
    return _serve_spa_or_placeholder(request)


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("APP_HOST", "127.0.0.1")
    port = int(os.getenv("APP_PORT", "4177"))
    reload = os.getenv("APP_RELOAD", "1") == "1"
    uvicorn.run("app:app", host=host, port=port, reload=reload)
