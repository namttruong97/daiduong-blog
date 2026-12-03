"""BoardGameGeek XML API2 integration for auto-filling boardgame review metadata."""

from __future__ import annotations

import html
import os
import re
import xml.etree.ElementTree as ET

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

from database import get_connection
from routers.admin import require_admin

router = APIRouter(prefix="/api/admin/bgg", tags=["bgg"], dependencies=[Depends(require_admin)])

BGG_API_BASE = "https://boardgamegeek.com/xmlapi2"
BGG_USER_AGENT = "DaiDuongBoardgame/1.0 (https://boardgamegeek.com)"


def _get_bgg_token() -> str:
    with get_connection() as conn:
        row = conn.execute("SELECT value FROM settings WHERE key = 'bgg_api_token'").fetchone()
        token = (row["value"] if row else "").strip()
    if not token:
        token = os.getenv("BGG_API_TOKEN", "").strip()
    if not token:
        raise HTTPException(
            status_code=400,
            detail=(
                "Chưa cấu hình BoardGameGeek API Token. "
                "Vui lòng tạo token tại boardgamegeek.com/applications và nhập vào ô BGG Token."
            ),
        )
    return token


def _bgg_headers(token: str) -> dict[str, str]:
    return {
        "Authorization": f"Bearer {token}",
        "User-Agent": BGG_USER_AGENT,
        "Accept": "application/xml",
    }


def extract_bgg_id(url_or_id: str) -> int:
    raw = url_or_id.strip()
    if raw.isdigit():
        return int(raw)
    match = re.search(r"boardgame(?:expansion)?/(\d+)", raw, flags=re.IGNORECASE)
    if match:
        return int(match.group(1))
    raise HTTPException(
        status_code=400,
        detail="URL BoardGameGeek không hợp lệ. Ví dụ đúng: https://boardgamegeek.com/boardgame/224517/brass-birmingham",
    )


def _clean_description(raw: str) -> str:
    if not raw:
        return ""
    text = html.unescape(raw)
    text = re.sub(r"<br\s*/?>", "\n", text, flags=re.IGNORECASE)
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) > 320:
        text = text[:317].rstrip() + "..."
    return text


def _format_players(min_p: str | None, max_p: str | None) -> str:
    if min_p and max_p:
        return f"{min_p} người" if min_p == max_p else f"{min_p}–{max_p} người"
    if min_p:
        return f"{min_p}+ người"
    if max_p:
        return f"1–{max_p} người"
    return "2–4 người"


def _format_playtime(min_t: str | None, max_t: str | None, playing_t: str | None) -> str:
    if min_t and max_t and min_t != "0" and max_t != "0":
        return f"{min_t}p" if min_t == max_t else f"{min_t}–{max_t}p"
    if playing_t and playing_t != "0":
        return f"{playing_t}p"
    return "30–60p"


def _format_complexity(weight: float | None) -> str:
    if weight is None:
        return "2.5 / 5 · Trung bình"
    if weight < 1.8:
        label = "Nhẹ nhàng"
    elif weight < 2.6:
        label = "Trung bình nhẹ"
    elif weight < 3.4:
        label = "Trung bình"
    elif weight < 4.0:
        label = "Khá nặng"
    else:
        label = "Nặng đô"
    return f"{weight:.1f} / 5 · {label}"


def _attr_val(item: ET.Element, tag: str) -> str | None:
    el = item.find(tag)
    return el.attrib.get("value") if el is not None else None


def parse_bgg_thing_xml(xml_text: str) -> dict:
    root = ET.fromstring(xml_text)
    item = root.find("item")
    if item is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy tựa game này trên BoardGameGeek.")

    bgg_id = int(item.attrib["id"])
    name_el = item.find("name[@type='primary']") or item.find("name")
    name = (name_el.attrib.get("value") if name_el is not None else "") or ""

    image_url = (item.findtext("image") or item.findtext("thumbnail") or "").strip()
    description = _clean_description(item.findtext("description") or "")

    min_p = _attr_val(item, "minplayers")
    max_p = _attr_val(item, "maxplayers")
    players = _format_players(min_p, max_p)

    min_t = _attr_val(item, "minplaytime")
    max_t = _attr_val(item, "maxplaytime")
    playing_t = _attr_val(item, "playingtime")
    duration = _format_playtime(min_t, max_t, playing_t)

    mechanics = {
        el.attrib.get("value", "").strip()
        for el in item.findall("link[@type='boardgamemechanic']")
        if el.attrib.get("value")
    }
    rank_names = {
        el.attrib.get("name", "").strip()
        for el in item.findall("statistics/ratings/ranks/rank")
        if el.attrib.get("name")
    }

    tags: list[str] = []
    if "strategygames" in rank_names:
        tags.append("Strategy")
    if "familygames" in rank_names:
        tags.append("Family")
    if "partygames" in rank_names:
        tags.append("Party")
    if "Cooperative Game" in mechanics:
        tags.append("Co-op")
    if min_p == "1":
        tags.append("Solo")
    if max_p == "2":
        tags.append("2-Player")
    if not tags or "Economic" in {
        el.attrib.get("value", "").strip() for el in item.findall("link[@type='boardgamecategory']")
    }:
        if "Eurogame" not in tags:
            tags.append("Eurogame")

    avg_el = item.find("statistics/ratings/average")
    weight_el = item.find("statistics/ratings/averageweight")

    bgg_rating = 8.0
    if avg_el is not None:
        try:
            val = float(avg_el.attrib.get("value", "0"))
            if val > 0:
                bgg_rating = round(val, 1)
        except ValueError:
            pass

    bgg_weight: float | None = None
    if weight_el is not None:
        try:
            val = float(weight_el.attrib.get("value", "0"))
            if val > 0:
                bgg_weight = round(val, 2)
        except ValueError:
            pass

    return {
        "bgg_id": bgg_id,
        "name": name,
        "players": players,
        "duration": duration,
        "complexity": _format_complexity(bgg_weight),
        "score": bgg_rating,
        "image_url": image_url,
        "description": description,
        "tags": tags[:4],
    }


def _fetch_bgg_xml(url: str, params: dict[str, str], token: str) -> str:
    try:
        resp = httpx.get(url, params=params, headers=_bgg_headers(token), timeout=15.0)
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=502, detail=f"Không thể kết nối tới BoardGameGeek: {exc}"
        ) from exc

    if resp.status_code == 401:
        raise HTTPException(
            status_code=401,
            detail="BoardGameGeek API Token không hợp lệ hoặc đã hết hạn.",
        )
    if resp.status_code == 429:
        raise HTTPException(
            status_code=429,
            detail="BoardGameGeek đang giới hạn tốc độ truy vấn, vui lòng đợi vài giây rồi thử lại.",
        )
    if resp.status_code >= 400:
        raise HTTPException(
            status_code=502,
            detail=f"BoardGameGeek trả về lỗi HTTP {resp.status_code}.",
        )
    return resp.text


@router.get("/token")
async def get_bgg_token_status() -> dict[str, bool]:
    with get_connection() as conn:
        row = conn.execute("SELECT value FROM settings WHERE key = 'bgg_api_token'").fetchone()
        db_token = (row["value"] if row else "").strip()
    env_token = os.getenv("BGG_API_TOKEN", "").strip()
    return {"has_token": bool(db_token or env_token)}


class TokenPayload(BaseModel):
    token: str


@router.put("/token")
async def save_bgg_token(payload: TokenPayload) -> dict[str, bool]:
    clean = payload.token.strip()
    with get_connection() as conn:
        conn.execute(
            "INSERT INTO settings (key, value) VALUES ('bgg_api_token', ?) "
            "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            (clean,),
        )
    return {"has_token": bool(clean)}


@router.get("/lookup")
async def lookup_bgg_by_url(url: str = Query(..., min_length=1)) -> dict:
    bgg_id = extract_bgg_id(url)
    token = _get_bgg_token()
    xml_text = _fetch_bgg_xml(
        f"{BGG_API_BASE}/thing",
        {"id": str(bgg_id), "stats": "1"},
        token,
    )
    return parse_bgg_thing_xml(xml_text)
