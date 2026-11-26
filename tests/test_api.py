def test_register_and_login(client):
    created = client.post("/api/v1/auth/register", json={"email": "alex@example.com", "full_name": "Alex", "password": "long-enough-password"})
    assert created.status_code == 201
    assert "hashed_password" not in created.json()
    assert client.post("/api/v1/auth/register", json={"email": "alex@example.com", "full_name": "Alex", "password": "long-enough-password"}).status_code == 409
    login = client.post("/api/v1/auth/login", data={"username": "alex@example.com", "password": "long-enough-password"})
    assert login.status_code == 200
    assert login.json()["token_type"] == "bearer"


def test_tasks_crud_and_filter(client, auth_headers):
    headers = auth_headers
    assert client.get("/api/v1/tasks", headers=headers).status_code == 200
    created = client.post("/api/v1/tasks", headers=headers, json={"title": "Portfolio", "priority": "high"})
    assert created.status_code == 201
    task_id = created.json()["id"]
    assert created.json()["priority"] == "high"
    assert len(client.get("/api/v1/tasks?search=Port", headers=headers).json()) == 1
    updated = client.patch(f"/api/v1/tasks/{task_id}", headers=headers, json={"status": "done"})
    assert updated.json()["status"] == "done"
    assert client.delete(f"/api/v1/tasks/{task_id}", headers=headers).status_code == 204
    assert client.get(f"/api/v1/tasks/{task_id}", headers=headers).status_code == 404


def test_tasks_require_authentication(client):
    assert client.get("/api/v1/tasks").status_code == 401


def test_user_cannot_access_another_users_task(client, auth_headers):
    task_id = client.post("/api/v1/tasks", headers=auth_headers, json={"title": "Private"}).json()["id"]
    client.post("/api/v1/auth/register", json={"email": "other@example.com", "full_name": "Other", "password": "another-long-password"})
    login = client.post("/api/v1/auth/login", data={"username": "other@example.com", "password": "another-long-password"})
    other_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    assert client.get(f"/api/v1/tasks/{task_id}", headers=other_headers).status_code == 404
