"""Admin authentication (passcode + pixel SVG captcha + rate limiting)."""

from __future__ import annotations

import hashlib
import hmac
import os
import secrets
import threading
import time
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Header, HTTPException, Request
from pydantic import BaseModel

from database import get_connection, utc_now_iso

router = APIRouter(prefix="/api/admin", tags=["admin-auth"])

_CAPTCHA_TTL_SECONDS = 300
_SESSION_TTL_HOURS = 24
_MAX_FAILURES = 5
_LOCKOUT_SECONDS = 300

_lock = threading.Lock()
_captchas: dict[str, tuple[str, str, float]] = {}
_failures: dict[str, list[float]] = {}
_lockouts: dict[str, float] = {}


def _admin_passcode() -> str:
    return os.getenv("ADMIN_PASSCODE", "041226").strip() or "041226"


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    if forwarded:
        return forwarded
    return request.client.host if request.client else "unknown"


def _prune_captchas(now: float) -> None:
    expired = [cid for cid, (_ans, _nonce, exp) in _captchas.items() if exp <= now]
    for cid in expired:
        _captchas.pop(cid, None)


def _render_pixel_captcha_svg(question: str) -> str:
    # Retro 8-bit ocean-themed SVG captcha with subtle pixel noise lines
    noise_x1 = secrets.randbelow(40) + 10
    noise_y1 = secrets.randbelow(20) + 12
    noise_x2 = secrets.randbelow(40) + 130
    noise_y2 = secrets.randbelow(20) + 28
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 48" width="180" height="48">'
        '<rect width="180" height="48" fill="#0b2239"/>'
        f'<line x1="{noise_x1}" y1="{noise_y1}" x2="{noise_x2}" y2="{noise_y2}" stroke="#22d3ee" stroke-width="2" stroke-dasharray="4 4" opacity="0.45"/>'
        f'<line x1="12" y1="{48 - noise_y1}" x2="168" y2="{noise_y2}" stroke="#f06543" stroke-width="2" stroke-dasharray="3 5" opacity="0.4"/>'
        f'<text x="90" y="31" text-anchor="middle" fill="#f5b841" font-family="monospace" font-size="22" font-weight="bold" letter-spacing="2">{question}</text>'
        "</svg>"
    )


@router.get("/captcha")
async def get_captcha() -> dict[str, str]:
    a = secrets.randbelow(18) + 2
    b = secrets.randbelow(12) + 1
    op = secrets.choice(["+", "-"])
    if op == "-" and b > a:
        a, b = b, a
    answer = str(a + b if op == "+" else a - b)
    question = f"{a} {op} {b} = ?"
    captcha_id = secrets.token_urlsafe(16)
    nonce = secrets.token_urlsafe(16)
    now = time.time()

    with _lock:
        _prune_captchas(now)
        _captchas[captcha_id] = (answer, nonce, now + _CAPTCHA_TTL_SECONDS)

    return {
        "captcha_id": captcha_id,
        "nonce": nonce,
        "question": question,
        "svg": _render_pixel_captcha_svg(question),
    }


class LoginPayload(BaseModel):
    passcode_hash: str
    captcha_id: str
    captcha_answer: str


def _record_failure(ip: str, now: float) -> None:
    recent = [t for t in _failures.get(ip, []) if now - t < _LOCKOUT_SECONDS]
    recent.append(now)
    _failures[ip] = recent
    if len(recent) >= _MAX_FAILURES:
        _lockouts[ip] = now + _LOCKOUT_SECONDS
        _failures.pop(ip, None)


@router.post("/login")
async def admin_login(payload: LoginPayload, request: Request) -> dict[str, str]:
    ip = client_ip(request)
    now = time.time()

    with _lock:
        lock_until = _lockouts.get(ip, 0.0)
        if lock_until > now:
            wait_sec = int(lock_until - now) + 1
            raise HTTPException(
                status_code=429,
                detail=f"Nhập sai quá nhiều lần. Vui lòng thử lại sau {wait_sec} giây.",
            )

        _prune_captchas(now)
        entry = _captchas.pop(payload.captcha_id, None)

    if not entry:
        with _lock:
            _record_failure(ip, now)
        raise HTTPException(status_code=400, detail="Mã captcha đã hết hạn hoặc không hợp lệ. Vui lòng tải lại captcha.")

    expected_answer, nonce, exp = entry
    if exp <= now or payload.captcha_answer.strip() != expected_answer:
        with _lock:
            _record_failure(ip, now)
        raise HTTPException(status_code=400, detail="Kết quả captcha chưa đúng.")

    expected_hash = hashlib.sha256(f"{nonce}:{_admin_passcode()}".encode("utf-8")).hexdigest()
    if not hmac.compare_digest(payload.passcode_hash.strip().lower(), expected_hash):
        with _lock:
            _record_failure(ip, now)
        raise HTTPException(status_code=401, detail="Passcode quản trị không đúng.")

    with _lock:
        _failures.pop(ip, None)
        _lockouts.pop(ip, None)

    token = secrets.token_urlsafe(32)
    created = utc_now_iso()
    expires = (datetime.now(timezone.utc) + timedelta(hours=_SESSION_TTL_HOURS)).isoformat()

    with get_connection() as conn:
        conn.execute(
            "INSERT INTO admin_sessions (token, created_at, expires_at) VALUES (?, ?, ?)",
            (token, created, expires),
        )

    return {"token": token, "expires_at": expires}


def require_admin(authorization: str | None = Header(default=None)) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Vui lòng đăng nhập trang quản trị.")
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Token không hợp lệ.")

    now_iso = utc_now_iso()
    with get_connection() as conn:
        row = conn.execute(
            "SELECT token, expires_at FROM admin_sessions WHERE token = ?",
            (token,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=401, detail="Phiên đăng nhập không tồn tại.")
        if row["expires_at"] <= now_iso:
            conn.execute("DELETE FROM admin_sessions WHERE token = ?", (token,))
            raise HTTPException(status_code=401, detail="Phiên đăng nhập đã hết hạn.")
    return token


@router.get("/me")
async def admin_me(authorization: str | None = Header(default=None)) -> dict[str, bool]:
    require_admin(authorization)
    return {"authenticated": True}


@router.post("/logout")
async def admin_logout(authorization: str | None = Header(default=None)) -> dict[str, bool]:
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        if token:
            with get_connection() as conn:
                conn.execute("DELETE FROM admin_sessions WHERE token = ?", (token,))
    return {"ok": True}
