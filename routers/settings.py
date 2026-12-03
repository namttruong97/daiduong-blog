"""Public and admin site content settings router."""

from __future__ import annotations

import json
from typing import Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from database import get_connection
from routers.admin import require_admin

router = APIRouter(tags=["site-content"])

DEFAULT_ABOUT_BLOCKS = [
    {
        "id": "ab-1",
        "type": "heading",
        "text": "Từ một hộp game đầu tiên đến căn phòng nhỏ này",
    },
    {
        "id": "ab-2",
        "type": "paragraph",
        "text": (
            "Mình bắt đầu chơi boardgame từ những buổi tối cuối tuần tụ tập cùng vài người bạn thân. "
            "Ban đầu chỉ là những ván bài nhẹ nhàng, rồi dần dần bị cuốn vào thế giới của những tấm bản đồ, "
            "những quân gỗ và hàng trăm cơ chế thông minh đến bất ngờ."
        ),
    },
    {
        "id": "ab-3",
        "type": "paragraph",
        "text": (
            "Đại Dương Boardgame ra đời không phải để bán hàng hay chạy theo điểm số, mà chỉ đơn giản là một cuốn "
            "nhật ký lưu lại cảm xúc thật sau mỗi ván chơi — kèm những bức ảnh mình tự chụp bên bàn."
        ),
    },
]

SITE_CONTENT_DEFAULTS: dict[str, Any] = {
    "hero_intro": "Giữa một đại dương board game bao la, đây là căn phòng nhỏ để mình lưu giữ lại những ván chơi trong ký ức.",
    "footer_bio": (
        "Chào bạn, mình là Đại Dương. Blog này là nơi mình ghi lại cảm nhận thật sau mỗi ván chơi — "
        "không quảng cáo, không bán hàng, chỉ có xúc xắc, ảnh chụp và rất nhiều chuyện kể bên bàn."
    ),
    "footer_signoff": "— Hẹn gặp bạn ở ván tiếp theo ▸",
    "contact_email": "hello@daiduong.blog",
    "social_facebook": "",
    "social_instagram": "",
    "social_youtube": "",
    "social_rss": "",
    "about_title": "Về Đại Dương — Người giữ nhật ký bên bàn cờ",
    "about_subtitle": "Chút chuyện về mình, tủ game nhỏ và lý do căn phòng này ra đời.",
    "about_favorites": "Wingspan · Spirit Island · Brass: Birmingham · Cascadia",
    "about_blocks": DEFAULT_ABOUT_BLOCKS,
}


def read_site_content() -> dict[str, Any]:
    result = dict(SITE_CONTENT_DEFAULTS)
    with get_connection() as conn:
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
    stored = {row["key"]: row["value"] for row in rows}

    for key, default_val in SITE_CONTENT_DEFAULTS.items():
        if key not in stored:
            continue
        if key == "about_blocks":
            try:
                parsed = json.loads(stored[key])
                if isinstance(parsed, list):
                    result[key] = parsed
            except json.JSONDecodeError:
                pass
        else:
            result[key] = stored[key]
    return result


class AboutBlock(BaseModel):
    id: str
    type: str
    text: str = ""
    url: str = ""
    caption: str = ""


class SiteContentPayload(BaseModel):
    hero_intro: str = ""
    footer_bio: str = ""
    footer_signoff: str = ""
    contact_email: str = ""
    social_facebook: str = ""
    social_instagram: str = ""
    social_youtube: str = ""
    social_rss: str = ""
    about_title: str = ""
    about_subtitle: str = ""
    about_favorites: str = ""
    about_blocks: list[AboutBlock] = Field(default_factory=list)


@router.get("/api/site-content")
async def get_site_content() -> dict[str, Any]:
    return read_site_content()


@router.put("/api/admin/site-content", dependencies=[Depends(require_admin)])
async def update_site_content(payload: SiteContentPayload) -> dict[str, Any]:
    data = payload.model_dump()
    with get_connection() as conn:
        for key, val in data.items():
            serialized = json.dumps(val, ensure_ascii=False) if key == "about_blocks" else str(val)
            conn.execute(
                "INSERT INTO settings (key, value) VALUES (?, ?) "
                "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                (key, serialized),
            )
    return read_site_content()
