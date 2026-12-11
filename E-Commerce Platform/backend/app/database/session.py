"""Async SQLAlchemy engine and session factory creation."""

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.config import Settings


def create_database_engine(settings: Settings) -> AsyncEngine | None:
    """Create a lazy PostgreSQL engine when a database URL is configured."""
    if settings.database_url is None:
        return None
    return create_async_engine(
        settings.database_url.get_secret_value(),
        pool_pre_ping=True,
    )


def create_session_factory(
    engine: AsyncEngine | None,
) -> async_sessionmaker[AsyncSession] | None:
    """Create an async session factory for request-scoped database work."""
    if engine is None:
        return None
    return async_sessionmaker(engine, expire_on_commit=False)
