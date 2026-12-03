"""SQLite database helpers, schema initialization, and seed data for Đại Dương Boardgame."""

from __future__ import annotations

import json
import os
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DEFAULT_DB_PATH = BASE_DIR / "data" / "daiduong_blog.db"

_IMG = "https://storage.googleapis.com/uxpilot-auth.appspot.com"


def get_db_path() -> Path:
    env_path = os.getenv("DATABASE_PATH", "").strip()
    return Path(env_path) if env_path else DEFAULT_DB_PATH


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_connection() -> sqlite3.Connection:
    db_path = get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


_REQUIRED_POST_COLUMNS: dict[str, str] = {
    "game": "TEXT NOT NULL DEFAULT ''",
    "excerpt": "TEXT NOT NULL DEFAULT ''",
    "cover_image": "TEXT NOT NULL DEFAULT ''",
    "cover_alt": "TEXT NOT NULL DEFAULT ''",
    "score": "REAL NOT NULL DEFAULT 8.0",
    "players": "TEXT NOT NULL DEFAULT ''",
    "duration": "TEXT NOT NULL DEFAULT ''",
    "complexity": "TEXT NOT NULL DEFAULT '2.5 / 5 · Trung bình'",
    "plays_count": "TEXT NOT NULL DEFAULT '5 ván'",
    "read_minutes": "INTEGER NOT NULL DEFAULT 6",
    "tags_json": "TEXT NOT NULL DEFAULT '[]'",
    "blocks_json": "TEXT NOT NULL DEFAULT '[]'",
    "pros_json": "TEXT NOT NULL DEFAULT '[]'",
    "cons_json": "TEXT NOT NULL DEFAULT '[]'",
    "verdict": "TEXT NOT NULL DEFAULT ''",
    "featured": "INTEGER NOT NULL DEFAULT 0",
    "date": "TEXT NOT NULL DEFAULT ''",
    "deleted_at": "TEXT DEFAULT NULL",
}


def _ensure_post_columns(conn: sqlite3.Connection) -> None:
    existing = {row["name"] for row in conn.execute("PRAGMA table_info(posts)").fetchall()}
    for col_name, col_def in _REQUIRED_POST_COLUMNS.items():
        if col_name not in existing:
            conn.execute(f"ALTER TABLE posts ADD COLUMN {col_name} {col_def}")


def _default_blocks(game: str, excerpt: str, image: str, players: str, duration: str, tags: list[str]) -> list[dict]:
    return [
        {"id": "b1", "type": "heading", "text": f"Ấn tượng đầu tiên với {game}"},
        {"id": "b2", "type": "paragraph", "text": excerpt},
        {
            "id": "b3",
            "type": "image",
            "url": image,
            "caption": f"{game} — Toàn cảnh bàn chơi sau khi setup ({players}, {duration})",
        },
        {
            "id": "b4",
            "type": "paragraph",
            "text": (
                f"Sau khi mang {game} ra bàn cùng nhóm bạn ({players}, thời lượng khoảng {duration}), "
                f"điều khiến mình nhớ nhất là nhịp độ của từng lượt đi. Với chất {', '.join(tags)} đặc trưng, "
                "game cân bằng tốt giữa thời gian giải thích luật và chiều sâu chiến thuật để ai cũng nhập cuộc nhanh."
            ),
        },
    ]


def _seed_initial_posts(conn: sqlite3.Connection) -> None:
    count = conn.execute("SELECT COUNT(*) AS n FROM posts").fetchone()["n"]
    if count > 0:
        return

    now = utc_now_iso()
    seeds = [
        {
            "slug": "wingspan",
            "game": "Wingspan",
            "title": "Wingspan: khi đàn chim chiếm trọn bàn chơi nhà mình suốt cả tháng",
            "excerpt": (
                "Engine-building nhẹ nhàng mà gây nghiện: mỗi lá chim là một tấm tranh màu nước, "
                "mỗi lượt là một lần “à há” khi combo bắt đầu chạy. Bài này mình kể lại 12 ván chơi 2–4 người, "
                "kèm 14 ảnh từ lúc mở hộp tới bàn chơi cuối ván."
            ),
            "cover_image": f"{_IMG}/gen_8e10e5707c_15d2e3eb9e6a3b36.png",
            "cover_alt": "Ảnh setup bàn chơi Wingspan",
            "score": 9.0,
            "players": "1–5 người",
            "duration": "40–70p",
            "complexity": "2.5 / 5 · Trung bình nhẹ",
            "plays_count": "12 ván",
            "read_minutes": 8,
            "tags": ["Eurogame", "Strategy", "Solo"],
            "featured": 1,
            "date": "2025-06-18",
            "blocks": [
                {"id": "w1", "type": "heading", "text": "Cảm nhận đầu tiên khi mở hộp"},
                {
                    "id": "w2",
                    "type": "paragraph",
                    "text": (
                        "Wingspan là kiểu game khiến người chưa từng chơi boardgame cũng phải dừng lại nhìn. "
                        "Hơn 170 lá chim với tranh màu nước vẽ tay tỉ mỉ, khay nhựa đựng trứng màu pastel và tháp đổ xúc xắc "
                        "hình chuồng chim bằng bìa cứng — mọi thứ đều toát lên sự chăm chút."
                    ),
                },
                {
                    "id": "w3",
                    "type": "image",
                    "url": f"{_IMG}/gen_8e10e5707c_15d2e3eb9e6a3b36.png",
                    "caption": "Toàn cảnh bàn chơi Wingspan với tháp xúc xắc và bảng sinh cảnh",
                },
                {
                    "id": "w4",
                    "type": "paragraph",
                    "text": (
                        "Điều mình thích nhất là bộ luật rất gọn: chỉ có đúng 4 hành động cơ bản (chơi chim, lấy thức ăn, "
                        "đẻ trứng, rút thêm bài). Chỉ sau 10 phút giải thích, cả bàn 4 người đã có thể tự chơi mượt mà."
                    ),
                },
                {"id": "w5", "type": "heading", "text": "Nhịp chơi & Cảm giác “đã” khi combo chạy"},
                {
                    "id": "w6",
                    "type": "paragraph",
                    "text": (
                        "Vòng 1 thường khá chậm vì bạn đang gom tài nguyên và đặt những chú chim đầu tiên vào 3 môi trường: "
                        "rừng, đồng cỏ và đầm lầy. Nhưng từ vòng 3 trở đi, mỗi lần kích hoạt một hàng, 3–4 năng lực chim nối "
                        "đuôi nhau chạy tạo thành chuỗi combo cực kỳ thỏa mãn."
                    ),
                },
            ],
            "pros": [
                "Hình ảnh màu nước và component trứng/xúc xắc cực kỳ bắt mắt.",
                "Luật dễ tiếp cận, người mới chỉ cần 10 phút là hiểu.",
                "Chơi solo (Automa) hoặc 2–5 người đều mượt mà.",
            ],
            "cons": [
                "Ít tương tác cạnh tranh trực tiếp — ai thích “đấu đá” sẽ thấy hơi hiền.",
                "Cuối ván đếm điểm trứng nhiều khi áp đảo chiến thuật rút bài.",
            ],
            "verdict": "Một tựa engine-building xứng đáng có mặt trên mọi kệ game gia đình: đẹp, thư giãn nhưng vẫn đủ chiều sâu để chơi lại hàng chục lần.",
        },
        {
            "slug": "spirit-island",
            "game": "Spirit Island",
            "title": "Spirit Island: làm thần linh bảo vệ hòn đảo, khó mà đã",
            "excerpt": "Co-op nặng đô nhất kệ nhà mình. Mỗi lượt là một bài toán đẹp, thua cũng thấy vui vì biết mình sai ở đâu — nhưng setup thì hơi cực.",
            "cover_image": f"{_IMG}/gen_104b7f28f0_e5fd9a3679e3c11a.png",
            "cover_alt": "Bàn chơi Spirit Island",
            "score": 9.2,
            "players": "1–4 người",
            "duration": "90–120p",
            "complexity": "4.1 / 5 · Nặng đô",
            "plays_count": "9 ván",
            "read_minutes": 7,
            "tags": ["Strategy", "Co-op", "Solo"],
            "featured": 0,
            "date": "2025-06-08",
            "pros": [
                "Chiều sâu chiến thuật đỉnh cao, mỗi vị thần là một trải nghiệm hoàn toàn mới.",
                "Chống “alpha player” rất tốt, cả bàn phải bàn bạc thực sự.",
                "Chơi solo 1–2 thần cũng cực kỳ cuốn.",
            ],
            "cons": [
                "Setup và dọn bàn mất thời gian, nhiều token nhỏ.",
                "Khá kén người mới, cần ít nhất 1 người nắm vững luật để dẫn ván.",
            ],
            "verdict": "Nếu nhóm bạn thích co-op thử thách trí tuệ và không ngại đọc chữ, Spirit Island là đỉnh cao khó có đối thủ.",
        },
        {
            "slug": "cascadia",
            "game": "Cascadia",
            "title": "Cascadia: xếp hệ sinh thái “chill” nhất mình từng chơi",
            "excerpt": "Ghép ô lục giác, thả gấu, cá hồi và đại bàng vào đúng môi trường. Luật 10 phút, chơi cả buổi chiều không chán, rất hợp rủ người mới.",
            "cover_image": f"{_IMG}/gen_1332608994_e47294efa2863799.png",
            "cover_alt": "Bàn chơi Cascadia",
            "score": 8.5,
            "players": "1–4 người",
            "duration": "30–45p",
            "complexity": "1.9 / 5 · Nhẹ nhàng",
            "plays_count": "14 ván",
            "read_minutes": 5,
            "tags": ["Eurogame", "Family", "Solo"],
            "featured": 0,
            "date": "2025-05-27",
        },
        {
            "slug": "codenames",
            "game": "Codenames",
            "title": "Codenames: một từ khóa, ba tiếng cãi nhau và rất nhiều tiếng cười",
            "excerpt": "Game party “quốc dân” cho những buổi tụ tập 6–8 người. Điểm trừ duy nhất: bản tiếng Anh làm khó hội bạn không quen từ vựng.",
            "cover_image": f"{_IMG}/gen_5c60211c8d_51d36d23216f4a2c.png",
            "cover_alt": "Ván chơi Codenames",
            "score": 7.5,
            "players": "2–8 người",
            "duration": "15p",
            "complexity": "1.3 / 5 · Party",
            "plays_count": "20+ ván",
            "read_minutes": 4,
            "tags": ["Party", "Family"],
            "featured": 0,
            "date": "2025-05-14",
        },
        {
            "slug": "terraforming-mars",
            "game": "Terraforming Mars",
            "title": "Terraforming Mars: 3 tiếng biến sao Hỏa thành nhà, đáng từng phút",
            "excerpt": "Hơn 200 lá bài, mỗi ván một chiến lược khác nhau. Component hơi “nghèo” so với giá trị gameplay, nên mình kèm ảnh nâng cấp khay nhựa.",
            "cover_image": f"{_IMG}/gen_225033f08e_e0958c819ac5698b.png",
            "cover_alt": "Bàn chơi Terraforming Mars",
            "score": 8.8,
            "players": "1–5 người",
            "duration": "120p",
            "complexity": "3.3 / 5 · Trung bình nặng",
            "plays_count": "8 ván",
            "read_minutes": 8,
            "tags": ["Strategy", "Eurogame", "Solo"],
            "featured": 0,
            "date": "2025-04-30",
        },
        {
            "slug": "patchwork",
            "game": "Patchwork",
            "title": "Patchwork: khâu chăn cùng người thương, ai ngờ cũng gắt",
            "excerpt": "Game 2 người gọn nhẹ, mang đi cà phê được. Nhìn dễ thương nhưng tính toán thời gian và nút áo thì không hề dễ chút nào.",
            "cover_image": f"{_IMG}/gen_1cc7d55da6_785c967e91bf2c98.png",
            "cover_alt": "Ván chơi Patchwork",
            "score": 8.0,
            "players": "2 người",
            "duration": "30p",
            "complexity": "1.6 / 5 · Nhẹ nhàng",
            "plays_count": "11 ván",
            "read_minutes": 4,
            "tags": ["2-Player", "Family"],
            "featured": 0,
            "date": "2025-04-16",
        },
        {
            "slug": "azul",
            "game": "Azul",
            "title": "Azul: những viên gạch đẹp đến mức không nỡ cất vào hộp",
            "excerpt": "Cảm giác cầm gạch trên tay là lý do đủ để mua. Gameplay ăn thua ở việc “ép” đối thủ nhận gạch thừa — nhẹ nhàng mà thâm thúy.",
            "cover_image": f"{_IMG}/gen_c457bf2afd_e9184a5c08371ef5.png",
            "cover_alt": "Gạch màu trong Azul",
            "score": 8.2,
            "players": "2–4 người",
            "duration": "30–45p",
            "complexity": "1.8 / 5 · Nhẹ nhàng",
            "plays_count": "15 ván",
            "read_minutes": 5,
            "tags": ["Eurogame", "Family"],
            "featured": 0,
            "date": "2025-04-02",
        },
        {
            "slug": "pandemic",
            "game": "Pandemic",
            "title": "Pandemic: cả nhóm cùng cứu thế giới, rồi cùng thua đau đớn",
            "excerpt": "Cánh cửa bước vào thế giới co-op. Mình chia sẻ mẹo chống “alpha player” — khi một người cứ ra lệnh cho cả bàn.",
            "cover_image": f"{_IMG}/gen_fbe43cb0fa_71fd9f85fa827697.png",
            "cover_alt": "Bàn chơi Pandemic",
            "score": 8.0,
            "players": "2–4 người",
            "duration": "45p",
            "complexity": "2.4 / 5 · Trung bình",
            "plays_count": "10 ván",
            "read_minutes": 6,
            "tags": ["Co-op", "Strategy"],
            "featured": 0,
            "date": "2025-03-19",
        },
        {
            "slug": "jaipur",
            "game": "Jaipur",
            "title": "Jaipur: buôn lạc đà, bán gia vị — game 2 người hay nhất tầm giá",
            "excerpt": "20 phút mỗi ván, đủ căng thẳng để chơi “thêm ván nữa” liên tục. Rất hợp làm món quà đầu tiên cho cặp đôi mới chơi boardgame.",
            "cover_image": f"{_IMG}/gen_1cc7d55da6_31353890eac32c7d.png",
            "cover_alt": "Lá bài Jaipur",
            "score": 8.3,
            "players": "2 người",
            "duration": "20–30p",
            "complexity": "1.5 / 5 · Nhẹ nhàng",
            "plays_count": "18 ván",
            "read_minutes": 4,
            "tags": ["2-Player"],
            "featured": 0,
            "date": "2025-03-05",
        },
        {
            "slug": "the-crew",
            "game": "The Crew",
            "title": "The Crew: ăn bài co-op ngoài vũ trụ, im lặng mà hiểu nhau",
            "excerpt": "50 nhiệm vụ trong một hộp bài nhỏ xíu. Không được nói chuyện về bài trên tay, nên mọi ánh mắt đều trở thành tín hiệu.",
            "cover_image": f"{_IMG}/gen_3f7980c3c6_085cd9d6c27c0ec9.png",
            "cover_alt": "Lá bài The Crew",
            "score": 7.8,
            "players": "2–5 người",
            "duration": "20p",
            "complexity": "2.0 / 5 · Trung bình nhẹ",
            "plays_count": "25+ ván",
            "read_minutes": 5,
            "tags": ["Co-op", "Party"],
            "featured": 0,
            "date": "2025-02-20",
        },
    ]

    for s in seeds:
        blocks = s.get("blocks") or _default_blocks(
            s["game"], s["excerpt"], s["cover_image"], s["players"], s["duration"], s["tags"]
        )
        pros = s.get("pros") or [
            f"Nhịp chơi {s['duration']} vừa vặn, dễ rủ bạn bè chơi lại nhiều ván liền.",
            f"Thể hiện rõ chất {s['tags'][0]} đặc trưng, tạo nhiều khoảnh khắc đáng nhớ.",
        ]
        cons = s.get("cons") or [
            "Cần vài lượt đầu làm quen biểu tượng nếu trong nhóm có người lần đầu chơi.",
        ]
        verdict = s.get("verdict") or (
            f"{s['game']} đạt {s['score']:.1f}/10 trên kệ nhà mình — lựa chọn rất đáng thử cho {s['players']}."
        )
        conn.execute(
            """
            INSERT INTO posts (
                slug, game, title, excerpt, summary, content,
                cover_image, cover_alt, score, players, duration,
                complexity, plays_count, read_minutes,
                tags_json, blocks_json, pros_json, cons_json, verdict,
                featured, published, date, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
            """,
            (
                s["slug"],
                s["game"],
                s["title"],
                s["excerpt"],
                s["excerpt"],
                s["cover_image"],
                s["cover_alt"],
                s["score"],
                s["players"],
                s["duration"],
                s["complexity"],
                s["plays_count"],
                s["read_minutes"],
                json.dumps(s["tags"], ensure_ascii=False),
                json.dumps(blocks, ensure_ascii=False),
                json.dumps(pros, ensure_ascii=False),
                json.dumps(cons, ensure_ascii=False),
                verdict,
                s["featured"],
                s["date"],
                now,
                now,
            ),
        )


def purge_expired_trash(conn: sqlite3.Connection, retention_days: int = 60) -> int:
    cutoff = (datetime.now(timezone.utc) - timedelta(days=retention_days)).isoformat()
    cursor = conn.execute(
        "DELETE FROM posts WHERE deleted_at IS NOT NULL AND deleted_at <= ?",
        (cutoff,),
    )
    return cursor.rowcount


def init_db() -> None:
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS posts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                slug TEXT NOT NULL UNIQUE,
                title TEXT NOT NULL,
                summary TEXT NOT NULL DEFAULT '',
                content TEXT NOT NULL DEFAULT '',
                published INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS admin_sessions (
                token TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL
            );
            """
        )
        _ensure_post_columns(conn)
        purge_expired_trash(conn)
        _seed_initial_posts(conn)
