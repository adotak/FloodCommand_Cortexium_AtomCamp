import os
import tempfile

os.chdir(tempfile.mkdtemp())  # victims.db is created in the current folder
from fastapi.testclient import TestClient  # noqa: E402

import main  # noqa: E402

client = TestClient(main.app)


def send(message):
    return client.post("/intake", json={"message": message}).json()


def test_urgent_message_reaches_a_nearby_ngo_and_the_dashboard():
    with client.websocket_connect("/ws") as ws:
        result = send("Family chhath pe phanse, pani aa gaya, Hayatabad Peshawar, 3 log")
        assert ws.receive_json()["data"]["victim_id"] == result["victim_id"]
    assert result["status"] == "DISPATCHED"
    assert result["intake"]["count"] == 3
    assert result["dispatch"]["distance_km"] < 50
    assert client.get("/api/victims").json()[0]["dispatch"]["ngo_name"] == result["dispatch"]["ngo_name"]


def test_unknown_place_is_held_not_sent_to_karachi():
    result = send("Help, water rising near the old bridge")
    assert result["status"] == "PENDING"
    assert result["latitude"] is None
    assert "location" in result["notify"]["victim_sms"]


def test_numbers_inside_other_words_are_not_people():
    intake = main.IntakeAgent.process
    assert intake("doctor needed, road 24, Lahore", "")["count"] == 1
    assert intake("6 log, Lahore", "")["count"] == 6
    assert intake("the valid address is Lahore", "")["name"] == "Unknown"


def test_visitors_cannot_broadcast():
    with client.websocket_connect("/ws") as a, client.websocket_connect("/ws") as b:
        a.send_text('{"type":"victim_added"}')
        result = send("Lahore, pani")
        assert b.receive_json()["data"]["victim_id"] == result["victim_id"]
