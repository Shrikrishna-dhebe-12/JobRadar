from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_required_key_fails_closed(monkeypatch):
    monkeypatch.setenv("REQUIRE_API_KEY", "true")
    monkeypatch.delenv("JOBRADAR_API_KEY", raising=False)
    assert client.get("/api/v1/health").status_code == 200
    assert client.get("/api/v1/jobs").status_code == 503


def test_key_required_for_api(monkeypatch):
    key = "a" * 32
    monkeypatch.setenv("REQUIRE_API_KEY", "true")
    monkeypatch.setenv("JOBRADAR_API_KEY", key)
    assert client.get("/api/v1/jobs").status_code == 401
    assert client.post("/api/v1/jobs/ingest", json={},
                       headers={"X-API-Key": "wrong"}).status_code == 401
    assert client.post("/api/v1/jobs/ingest", json={},
                       headers={"X-API-Key": key}).status_code == 422
    response = client.options("/api/v1/jobs", headers={
        "Origin": "http://localhost:5500",
        "Access-Control-Request-Method": "GET",
        "Access-Control-Request-Headers": "X-API-Key",
    })
    assert response.status_code == 200
