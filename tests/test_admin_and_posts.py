"""Tests for admin captcha auth, post CRUD with interleaved blocks, and image upload."""

from __future__ import annotations

import hashlib
import re
from pathlib import Path

from fastapi.testclient import TestClient

from app import app


def _hash_passcode(nonce: str, passcode: str) -> str:
    return hashlib.sha256(f"{nonce}:{passcode}".encode("utf-8")).hexdigest()


def _solve_question(question: str) -> str:
    match = re.match(r"^\s*(\d+)\s*([+-])\s*(\d+)\s*=\s*\?\s*$", question)
    assert match, f"Unexpected captcha question: {question}"
    a, op, b = int(match.group(1)), match.group(2), int(match.group(3))
    return str(a + b if op == "+" else a - b)


def test_admin_auth_and_post_blocks(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("DATABASE_PATH", str(tmp_path / "blog.db"))
    monkeypatch.setenv("ADMIN_PASSCODE", "041226")

    with TestClient(app) as client:
        # 1. Seeded posts exist
        res = client.get("/api/posts")
        assert res.status_code == 200
        assert len(res.json()) >= 10

        # 2. Captcha & failed passcode
        cap = client.get("/api/admin/captcha").json()
        bad_login = client.post(
            "/api/admin/login",
            json={
                "passcode_hash": _hash_passcode(cap["nonce"], "wrong"),
                "captcha_id": cap["captcha_id"],
                "captcha_answer": _solve_question(cap["question"]),
            },
        )
        assert bad_login.status_code == 401

        # 3. Valid login with 041226
        cap2 = client.get("/api/admin/captcha").json()
        ok_login = client.post(
            "/api/admin/login",
            json={
                "passcode_hash": _hash_passcode(cap2["nonce"], "041226"),
                "captcha_id": cap2["captcha_id"],
                "captcha_answer": _solve_question(cap2["question"]),
            },
        )
        assert ok_login.status_code == 200
        token = ok_login.json()["token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 4. Upload image
        up = client.post(
            "/api/admin/upload",
            headers=headers,
            files={"file": ("test.png", b"\x89PNG\r\n\x1a\nfake", "image/png")},
        )
        assert up.status_code == 200
        img_url = up.json()["url"]
        assert img_url.startswith("/uploads/")

        # 5. Create post with image between paragraphs
        created = client.post(
            "/api/admin/posts",
            headers=headers,
            json={
                "game": "Dune: Imperium",
                "title": "Dune Imperium: worker placement kết hợp deck-building cực cháy",
                "excerpt": "Tóm tắt ngắn gọn.",
                "image": img_url,
                "score": 9.1,
                "players": "1–4 người",
                "duration": "120p",
                "tags": ["Strategy", "Eurogame"],
                "blocks": [
                    {"id": "b1", "type": "paragraph", "text": "Đoạn mở đầu trước ảnh."},
                    {"id": "b2", "type": "image", "url": img_url, "caption": "Ảnh giữa 2 đoạn văn"},
                    {"id": "b3", "type": "paragraph", "text": "Đoạn tiếp theo sau ảnh."},
                ],
                "published": True,
            },
        )
        assert created.status_code == 200
        slug = created.json()["slug"]

        fetched = client.get(f"/api/posts/{slug}")
        assert fetched.status_code == 200
        blocks = fetched.json()["blocks"]
        assert [b["type"] for b in blocks] == ["paragraph", "image", "paragraph"]
        assert blocks[1]["url"] == img_url

        # Newly created post is automatically first in /api/posts (for Hero + Feed)
        all_posts = client.get("/api/posts").json()
        assert all_posts[0]["slug"] == slug

        # 6. Site content read & update
        sc_get = client.get("/api/site-content")
        assert sc_get.status_code == 200
        sc_data = sc_get.json()
        sc_data["hero_intro"] = "Lời chào mới từ Admin!"
        sc_data["footer_bio"] = "Mô tả footer mới từ Admin!"
        sc_data["social_facebook"] = "https://facebook.com/daiduong"
        sc_put = client.put("/api/admin/site-content", headers=headers, json=sc_data)
        assert sc_put.status_code == 200
        assert sc_put.json()["hero_intro"] == "Lời chào mới từ Admin!"
        assert sc_put.json()["footer_bio"] == "Mô tả footer mới từ Admin!"
        assert sc_put.json()["social_facebook"] == "https://facebook.com/daiduong"
        assert sc_put.json()["social_youtube"] == ""

        # 7. Soft delete -> trash -> restore
        post_id = created.json()["id"]
        soft_del = client.delete(f"/api/admin/posts/{post_id}", headers=headers)
        assert soft_del.status_code == 200

        # No longer visible publicly
        assert client.get(f"/api/posts/{slug}").status_code == 404

        # Present in trash with ~60 days remaining
        trash_list = client.get("/api/admin/trash", headers=headers).json()
        assert any(t["id"] == post_id and t["daysRemaining"] == 60 for t in trash_list)

        # Restore back to published
        restored = client.post(f"/api/admin/trash/{post_id}/restore", headers=headers)
        assert restored.status_code == 200
        assert client.get(f"/api/posts/{slug}").status_code == 200
