"""Basic API and database tests for daiduong-blog."""

from __future__ import annotations

from pathlib import Path

from fastapi.testclient import TestClient

from app import app


def test_health_endpoint(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("DATABASE_PATH", str(tmp_path / "test.db"))
    with TestClient(app) as client:
        response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "app": "daiduong-blog"}
