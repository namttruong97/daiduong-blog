"""Tests for BoardGameGeek URL extraction and XML parsing."""

from __future__ import annotations

from routers.bgg import extract_bgg_id, parse_bgg_thing_xml


def test_extract_bgg_id() -> None:
    assert extract_bgg_id("https://boardgamegeek.com/boardgame/224517/brass-birmingham") == 224517
    assert extract_bgg_id("https://boardgamegeek.com/boardgame/266192") == 266192
    assert extract_bgg_id("167791") == 167791


def test_parse_bgg_thing_xml() -> None:
    sample_xml = """
    <items>
      <item type="boardgame" id="224517">
        <name type="primary" value="Brass: Birmingham"/>
        <image>https://cf.geekdo-images.com/brass.jpg</image>
        <description>Build networks and grow industries.&lt;br/&gt;Classic economic Eurogame.</description>
        <minplayers value="2"/>
        <maxplayers value="4"/>
        <minplaytime value="60"/>
        <maxplaytime value="120"/>
        <link type="boardgamecategory" value="Economic"/>
        <link type="boardgamemechanic" value="Hand Management"/>
        <statistics>
          <ratings>
            <average value="8.59"/>
            <averageweight value="3.87"/>
            <ranks>
              <rank name="strategygames" value="1"/>
            </ranks>
          </ratings>
        </statistics>
      </item>
    </items>
    """
    parsed = parse_bgg_thing_xml(sample_xml)
    assert parsed["bgg_id"] == 224517
    assert parsed["name"] == "Brass: Birmingham"
    assert parsed["players"] == "2–4 người"
    assert parsed["duration"] == "60–120p"
    assert parsed["score"] == 8.6
    assert "3.9 / 5" in parsed["complexity"]
    assert "Strategy" in parsed["tags"]
    assert "Eurogame" in parsed["tags"]
