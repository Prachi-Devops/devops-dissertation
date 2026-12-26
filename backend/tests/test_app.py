
import os
import tempfile

# Use a separate SQLite database for automated tests.
db_fd, db_path = tempfile.mkstemp(suffix=".db")
os.close(db_fd)

os.environ["DATABASE_URL"] = f"sqlite:///{db_path.replace(os.sep, '/')}"

import pytest
import backend.app as app_module

app = app_module.app
db = app_module.db


@pytest.fixture
def client():
    app.config["TESTING"] = True

    with app.app_context():
        db.drop_all()
        db.create_all()

    with app.test_client() as test_client:
        yield test_client

    with app.app_context():
        db.session.remove()
        db.drop_all()


def test_health(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.get_json() == {"status": "ok"}


def test_create_and_list_todo(client):
    response = client.post("/todos", json={"title": "Learn Docker"})

    assert response.status_code == 201
    assert response.get_json()["title"] == "Learn Docker"
    assert response.get_json()["done"] is False

    response = client.get("/todos")

    assert response.status_code == 200
    assert len(response.get_json()) == 1


def test_get_single_todo(client):
    created = client.post("/todos", json={"title": "Learn Python"})
    todo_id = created.get_json()["id"]

    response = client.get(f"/todos/{todo_id}")

    assert response.status_code == 200
    assert response.get_json()["title"] == "Learn Python"


def test_update_todo(client):
    created = client.post("/todos", json={"title": "Old title"})
    todo_id = created.get_json()["id"]

    response = client.put(
        f"/todos/{todo_id}",
        json={"title": "Updated title", "done": True}
    )

    assert response.status_code == 200
    assert response.get_json()["title"] == "Updated title"
    assert response.get_json()["done"] is True


def test_delete_todo(client):
    created = client.post("/todos", json={"title": "Delete me"})
    todo_id = created.get_json()["id"]

    response = client.delete(f"/todos/{todo_id}")

    assert response.status_code == 204
    assert client.get(f"/todos/{todo_id}").status_code == 404


def test_create_todo_without_title(client):
    response = client.post("/todos", json={})

    assert response.status_code == 400


@pytest.mark.parametrize(
    "title",
    ["", "   ", 123, None, "x" * 201]
)
def test_create_todo_rejects_invalid_title(client, title):
    response = client.post("/todos", json={"title": title})

    assert response.status_code == 400


def test_update_todo_rejects_non_boolean_done(client):
    created = client.post("/todos", json={"title": "Check types"})
    todo_id = created.get_json()["id"]

    response = client.put(
        f"/todos/{todo_id}",
        json={"done": "yes"}
    )

    assert response.status_code == 400


def test_api_key_enforced_when_configured(client, monkeypatch):
    monkeypatch.setattr(app_module, "API_KEY", "s3cret")

    assert client.get("/todos").status_code == 401

    assert client.get(
        "/todos",
        headers={"X-API-Key": "wrong"}
    ).status_code == 401

    assert client.get(
        "/todos",
        headers={"X-API-Key": "s3cret"}
    ).status_code == 200

    assert client.get("/health").status_code == 200
    assert client.get("/metrics").status_code == 200

    monkeypatch.setattr(app_module, "API_KEY", None)
