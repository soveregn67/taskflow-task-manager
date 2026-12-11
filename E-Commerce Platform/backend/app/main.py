"""FastAPI application factory and ASGI entrypoint."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import router as api_router
from app.core.config import Settings, get_settings
from app.database.session import create_database_engine, create_session_factory


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create the API app with isolated configuration and database resources."""
    runtime_settings = settings or get_settings()
    database_engine = create_database_engine(runtime_settings)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        try:
            yield
        finally:
            if database_engine is not None:
                await database_engine.dispose()

    app = FastAPI(
        title=runtime_settings.app_name,
        version="0.1.0",
        openapi_url="/openapi.json" if runtime_settings.environment != "production" else None,
        docs_url="/docs" if runtime_settings.environment != "production" else None,
        redoc_url="/redoc" if runtime_settings.environment != "production" else None,
        lifespan=lifespan,
    )
    app.state.database_engine = database_engine
    app.state.session_factory = create_session_factory(database_engine)

    allowed_origins = [str(origin).rstrip("/") for origin in runtime_settings.cors_origins]
    if allowed_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=allowed_origins,
            allow_credentials=True,
            allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
            allow_headers=["Authorization", "Content-Type", "Idempotency-Key"],
        )

    app.include_router(api_router, prefix=runtime_settings.api_v1_prefix)
    return app


app = create_app()
