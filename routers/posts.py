"""Blog posts CRUD and image upload router."""

from __future__ import annotations

import json
import re
import secrets
import unicodedata
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, Field

from database import BASE_DIR, get_connection, purge_expired_trash, utc_now_iso
from routers.admin import require_admin

router = APIRouter(tags=["posts"])

UPLOADS_DIR = BASE_DIR / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
MAX_UPLOAD_BYTES = 15 * 1024 * 1024  # 15 MB


def _slugify(text: str) -> str:
    normalized = unicodedata.normalize("NFKD", text)
    ascii_text = normalized.replace("đ", "d").replace("Đ", "D").encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_text.lower()).strip("-")
    return slug or f"post-{secrets.token_hex(3)}"


def _unique_slug(conn, desired: str, exclude_id: int | None = None) -> str:
    base = _slugify(desired)
    candidate = base
    counter = 2
    while True:
        row = conn.execute("SELECT id FROM posts WHERE slug = ?", (candidate,)).fetchone()
        if not row or (exclude_id is not None and int(row["id"]) == exclude_id):
            return candidate
        candidate = f"{base}-{counter}"
        counter += 1


def _row_to_post(row) -> dict:
    tags = json.loads(row["tags_json"] or "[]")
    blocks = json.loads(row["blocks_json"] or "[]")
    pros = json.loads(row["pros_json"] or "[]")
    cons = json.loads(row["cons_json"] or "[]")
    image_blocks = [b for b in blocks if b.get("type") == "image" and b.get("url")]
    photos_count = len(image_blocks) + (1 if row["cover_image"] else 0)

    deleted_at = row["deleted_at"] if "deleted_at" in row.keys() else None
    days_remaining: int | None = None
    if deleted_at:
        try:
            dt = datetime.fromisoformat(deleted_at)
            elapsed = (datetime.now(timezone.utc) - dt).days
            days_remaining = max(0, 60 - elapsed)
        except ValueError:
            days_remaining = 60

    return {
        "id": int(row["id"]),
        "slug": row["slug"],
        "game": row["game"],
        "title": row["title"],
        "excerpt": row["excerpt"],
        "image": row["cover_image"],
        "imageAlt": row["cover_alt"] or row["title"],
        "photos": max(1, photos_count),
        "score": float(row["score"]),
        "players": row["players"],
        "duration": row["duration"],
        "complexity": row["complexity"],
        "playsCount": row["plays_count"],
        "readMinutes": int(row["read_minutes"]),
        "date": row["date"] or row["created_at"][:10],
        "tags": tags,
        "blocks": blocks,
        "pros": pros,
        "cons": cons,
        "verdict": row["verdict"],
        "featured": bool(row["featured"]),
        "published": bool(row["published"]),
        "deletedAt": deleted_at,
        "daysRemaining": days_remaining,
    }


class ContentBlock(BaseModel):
    id: str
    type: Literal["heading", "paragraph", "image"]
    text: str = ""
    url: str = ""
    caption: str = ""


class PostPayload(BaseModel):
    slug: str = ""
    game: str = Field(min_length=1)
    title: str = Field(min_length=1)
    excerpt: str = ""
    image: str = ""
    imageAlt: str = ""
    score: float = Field(default=8.0, ge=0.0, le=10.0)
    players: str = "2–4 người"
    duration: str = "30–60p"
    complexity: str = "2.5 / 5 · Trung bình"
    playsCount: str = "1 ván"
    readMinutes: int = Field(default=5, ge=1, le=60)
    date: str = ""
    tags: list[str] = Field(default_factory=list)
    blocks: list[ContentBlock] = Field(default_factory=list)
    pros: list[str] = Field(default_factory=list)
    cons: list[str] = Field(default_factory=list)
    verdict: str = ""
    featured: bool = False
    published: bool = True


@router.get("/api/posts")
async def list_published_posts() -> list[dict]:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM posts WHERE published = 1 AND deleted_at IS NULL ORDER BY featured DESC, date DESC, id DESC"
        ).fetchall()
    return [_row_to_post(r) for r in rows]


@router.get("/api/posts/{slug}")
async def get_post_by_slug(slug: str) -> dict:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM posts WHERE slug = ? AND published = 1 AND deleted_at IS NULL",
            (slug,),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Không tìm thấy bài viết.")
    return _row_to_post(row)


@router.get("/api/admin/posts", dependencies=[Depends(require_admin)])
async def admin_list_posts() -> list[dict]:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM posts WHERE deleted_at IS NULL ORDER BY featured DESC, date DESC, id DESC"
        ).fetchall()
    return [_row_to_post(r) for r in rows]


@router.post("/api/admin/posts", dependencies=[Depends(require_admin)])
async def admin_create_post(payload: PostPayload) -> dict:
    now = utc_now_iso()
    post_date = payload.date.strip() or date.today().isoformat()
    blocks_data = [b.model_dump() for b in payload.blocks]

    with get_connection() as conn:
        slug = _unique_slug(conn, payload.slug.strip() or payload.game or payload.title)
        if payload.featured:
            conn.execute("UPDATE posts SET featured = 0")
        cursor = conn.execute(
            """
            INSERT INTO posts (
                slug, game, title, excerpt, summary, content,
                cover_image, cover_alt, score, players, duration,
                complexity, plays_count, read_minutes,
                tags_json, blocks_json, pros_json, cons_json, verdict,
                featured, published, date, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                slug,
                payload.game.strip(),
                payload.title.strip(),
                payload.excerpt.strip(),
                payload.excerpt.strip(),
                payload.image.strip(),
                payload.imageAlt.strip() or payload.title.strip(),
                payload.score,
                payload.players.strip(),
                payload.duration.strip(),
                payload.complexity.strip(),
                payload.playsCount.strip(),
                payload.readMinutes,
                json.dumps(payload.tags, ensure_ascii=False),
                json.dumps(blocks_data, ensure_ascii=False),
                json.dumps([p for p in payload.pros if p.strip()], ensure_ascii=False),
                json.dumps([c for c in payload.cons if c.strip()], ensure_ascii=False),
                payload.verdict.strip(),
                1 if payload.featured else 0,
                1 if payload.published else 0,
                post_date,
                now,
                now,
            ),
        )
        new_id = int(cursor.lastrowid)
        row = conn.execute("SELECT * FROM posts WHERE id = ?", (new_id,)).fetchone()
    return _row_to_post(row)


@router.put("/api/admin/posts/{post_id}", dependencies=[Depends(require_admin)])
async def admin_update_post(post_id: int, payload: PostPayload) -> dict:
    now = utc_now_iso()
    post_date = payload.date.strip() or date.today().isoformat()
    blocks_data = [b.model_dump() for b in payload.blocks]

    with get_connection() as conn:
        existing = conn.execute("SELECT id FROM posts WHERE id = ?", (post_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Không tìm thấy bài viết.")

        slug = _unique_slug(conn, payload.slug.strip() or payload.game or payload.title, exclude_id=post_id)
        if payload.featured:
            conn.execute("UPDATE posts SET featured = 0 WHERE id != ?", (post_id,))

        conn.execute(
            """
            UPDATE posts SET
                slug = ?, game = ?, title = ?, excerpt = ?, summary = ?,
                cover_image = ?, cover_alt = ?, score = ?, players = ?, duration = ?,
                complexity = ?, plays_count = ?, read_minutes = ?,
                tags_json = ?, blocks_json = ?, pros_json = ?, cons_json = ?, verdict = ?,
                featured = ?, published = ?, date = ?, updated_at = ?
            WHERE id = ?
            """,
            (
                slug,
                payload.game.strip(),
                payload.title.strip(),
                payload.excerpt.strip(),
                payload.excerpt.strip(),
                payload.image.strip(),
                payload.imageAlt.strip() or payload.title.strip(),
                payload.score,
                payload.players.strip(),
                payload.duration.strip(),
                payload.complexity.strip(),
                payload.playsCount.strip(),
                payload.readMinutes,
                json.dumps(payload.tags, ensure_ascii=False),
                json.dumps(blocks_data, ensure_ascii=False),
                json.dumps([p for p in payload.pros if p.strip()], ensure_ascii=False),
                json.dumps([c for c in payload.cons if c.strip()], ensure_ascii=False),
                payload.verdict.strip(),
                1 if payload.featured else 0,
                1 if payload.published else 0,
                post_date,
                now,
                post_id,
            ),
        )
        row = conn.execute("SELECT * FROM posts WHERE id = ?", (post_id,)).fetchone()
    return _row_to_post(row)


@router.delete("/api/admin/posts/{post_id}", dependencies=[Depends(require_admin)])
async def admin_soft_delete_post(post_id: int) -> dict[str, bool]:
    now = utc_now_iso()
    with get_connection() as conn:
        cursor = conn.execute(
            "UPDATE posts SET deleted_at = ?, featured = 0, updated_at = ? WHERE id = ? AND deleted_at IS NULL",
            (now, now, post_id),
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Không tìm thấy bài viết.")
    return {"ok": True}


@router.get("/api/admin/trash", dependencies=[Depends(require_admin)])
async def admin_list_trash() -> list[dict]:
    with get_connection() as conn:
        purge_expired_trash(conn)
        rows = conn.execute(
            "SELECT * FROM posts WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC, id DESC"
        ).fetchall()
    return [_row_to_post(r) for r in rows]


@router.post("/api/admin/trash/{post_id}/restore", dependencies=[Depends(require_admin)])
async def admin_restore_post(post_id: int) -> dict:
    now = utc_now_iso()
    with get_connection() as conn:
        cursor = conn.execute(
            "UPDATE posts SET deleted_at = NULL, updated_at = ? WHERE id = ? AND deleted_at IS NOT NULL",
            (now, post_id),
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Không tìm thấy bài viết trong thùng rác.")
        row = conn.execute("SELECT * FROM posts WHERE id = ?", (post_id,)).fetchone()
    return _row_to_post(row)


@router.delete("/api/admin/trash/{post_id}", dependencies=[Depends(require_admin)])
async def admin_permanent_delete_post(post_id: int) -> dict[str, bool]:
    with get_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM posts WHERE id = ? AND deleted_at IS NOT NULL",
            (post_id,),
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Không tìm thấy bài viết trong thùng rác.")
    return {"ok": True}


@router.post("/api/admin/upload", dependencies=[Depends(require_admin)])
async def admin_upload_image(file: UploadFile = File(...)) -> dict[str, str]:
    filename = file.filename or "image.jpg"
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTS:
        raise HTTPException(status_code=400, detail="Chỉ hỗ trợ file ảnh (.jpg, .jpeg, .png, .webp, .gif).")

    raw = await file.read()
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="Ảnh vượt quá dung lượng tối đa 15 MB.")
    if not raw:
        raise HTTPException(status_code=400, detail="File ảnh rỗng.")

    safe_name = f"{secrets.token_hex(12)}{ext}"
    target_path = UPLOADS_DIR / safe_name
    target_path.write_bytes(raw)

    return {"url": f"/uploads/{safe_name}"}
