"""Environment-backed application settings."""

from typing import Literal

from pydantic import AnyHttpUrl, Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Settings shared by the API and its infrastructure adapters."""

    app_name: str = "CommerceCore"
    environment: Literal["development", "test", "production"] = "development"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"
    database_url: SecretStr | None = None
    redis_url: SecretStr | None = None
    jwt_secret_key: SecretStr | None = None
    cors_origins: list[AnyHttpUrl] = Field(
        default_factory=lambda: [
            AnyHttpUrl("http://localhost:5173"),
            AnyHttpUrl("http://localhost:8011"),
        ]
    )

    model_config = SettingsConfigDict(
        env_file=("../.env", ".env"),
        env_prefix="COMMERCECORE_",
        extra="ignore",
        case_sensitive=False,
    )

    @field_validator("api_v1_prefix")
    @classmethod
    def validate_api_v1_prefix(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized.startswith("/") or normalized.endswith("/"):
            raise ValueError("API prefix must start with '/' and must not end with '/'")
        return normalized

    @field_validator("database_url")
    @classmethod
    def validate_database_url(cls, value: SecretStr | None) -> SecretStr | None:
        if value is not None and not value.get_secret_value().startswith("postgresql+asyncpg://"):
            raise ValueError("Database URL must use the postgresql+asyncpg driver")
        return value

    @field_validator("cors_origins")
    @classmethod
    def validate_cors_origins(cls, values: list[AnyHttpUrl]) -> list[AnyHttpUrl]:
        for origin in values:
            if origin.path not in ("", "/") or origin.query or origin.fragment:
                raise ValueError("CORS entries must be origins without paths or query strings")
        return values

    @model_validator(mode="after")
    def validate_production_settings(self) -> "Settings":
        if self.environment != "production":
            return self

        missing = [
            name
            for name, value in (
                ("COMMERCECORE_DATABASE_URL", self.database_url),
                ("COMMERCECORE_REDIS_URL", self.redis_url),
                ("COMMERCECORE_JWT_SECRET_KEY", self.jwt_secret_key),
            )
            if value is None or not value.get_secret_value().strip()
        ]
        if missing:
            raise ValueError(f"Production configuration is missing: {', '.join(missing)}")
        if self.debug:
            raise ValueError("Debug mode must be disabled in production")
        if not self.cors_origins:
            raise ValueError("At least one CORS origin must be configured in production")

        if self.jwt_secret_key is None:
            raise ValueError("Production JWT secret must be configured")
        secret = self.jwt_secret_key.get_secret_value()
        if len(secret) < 32 or any(
            marker in secret.lower() for marker in ("replace", "placeholder", "change-me")
        ):
            raise ValueError("Production JWT secret must be a non-placeholder value of 32+ chars")
        if any(origin.scheme != "https" for origin in self.cors_origins):
            raise ValueError("Production CORS origins must use HTTPS")
        return self


def get_settings() -> Settings:
    """Load settings for the current process."""
    return Settings()
