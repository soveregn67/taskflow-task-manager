"""Phase-one health and configuration checks."""

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.config import Settings
from app.main import create_app


def test_development_docs_are_available_without_debug() -> None:
    app = create_app(Settings(_env_file=None, debug=False))

    with TestClient(app) as client:
        assert client.get("/docs").status_code == 200
        assert client.get("/redoc").status_code == 200


def test_liveness_does_not_depend_on_database() -> None:
    app = create_app(Settings(_env_file=None))
    with TestClient(app) as client:
        response = client.get("/api/v1/health/live")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_readiness_is_unavailable_without_database_configuration() -> None:
    app = create_app(Settings(_env_file=None))
    with TestClient(app) as client:
        response = client.get("/api/v1/health/ready")

    assert response.status_code == 503
    assert response.json()["detail"] == "Database is not configured"


def test_production_settings_reject_missing_secrets() -> None:
    with pytest.raises(ValidationError, match="Production configuration is missing"):
        Settings(_env_file=None, environment="production")


def test_development_settings_allow_local_frontend_ports() -> None:
    settings = Settings(_env_file=None)

    assert [str(origin).rstrip("/") for origin in settings.cors_origins] == [
        "http://localhost:5173",
        "http://localhost:8011",
    ]


def test_cors_rejects_origins_with_paths() -> None:
    with pytest.raises(ValidationError, match="origins without paths"):
        Settings(
            _env_file=None,
            cors_origins=["https://shop.example/account"],
        )
