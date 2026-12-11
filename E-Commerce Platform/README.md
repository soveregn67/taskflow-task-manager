# CommerceCore — E-Commerce Platform

CommerceCore is a full-stack commerce application planned around a FastAPI backend, PostgreSQL, Redis, and a React/TypeScript storefront. This repository is being built in phases so security and order correctness are established before shopping and payment behavior is added.

## Phase 1 status

The foundation includes environment-backed backend settings, async SQLAlchemy PostgreSQL wiring, liveness and database readiness routes, a React/Vite app with a live API status check, and a development Docker Compose stack for PostgreSQL and Redis.

Catalog, accounts, cart, orders, inventory operations, payments, Celery workers, analytics, and the admin interface are future phases. No product, order, or payment data is fabricated in this foundation.

## Architecture

~~~mermaid
flowchart LR
    Browser[React storefront and admin UI] -->|HTTP JSON| API[FastAPI /api/v1]
    API --> Routes[Versioned routers]
    Routes --> Services[Application services]
    Services --> Repositories[SQLAlchemy repositories]
    Repositories --> PG[(PostgreSQL)]
    Services --> PaymentPort[Payment provider interface]
    PaymentPort --> Mock[Mock provider in development]
    Services --> Redis[(Redis cache and broker)]
    Redis --> Worker[Celery workers in a later phase]
    API -. readiness probe .-> PG
~~~

Routes will validate and authorize requests, services will own business rules, and repositories will own database access. Order and payment state machines will be explicit. A payment adapter keeps mock/test mode separate from order logic. Database changes will be made through Alembic migrations; production startup will never call SQLAlchemy create_all.

## Planned directory structure

~~~text
backend/
  app/
    api/v1/             Versioned HTTP routes
    core/               Settings, security, logging, errors
    database/           Async engine, session factory, migrations
    models/             SQLAlchemy entities
    schemas/            Pydantic request and response models
    repositories/       Data access and ownership filters
    services/           Catalog, cart, order, payment, and account rules
    integrations/       Payment providers and external services
    workers/            Celery tasks
    main.py             FastAPI application factory
  alembic/              Database migrations
  tests/
frontend/
  src/
    api/                Typed API client
    components/         Shared UI
    features/           Catalog, cart, accounts, admin
    hooks/
    layouts/
    pages/
    routes/
    types/
infrastructure/
  nginx/
.github/workflows/
docker-compose.yml
.env.example
README.md
~~~

Only files needed for Phase 1 are created now; the planned feature modules will be added with their actual implementations.

## Data model plan

The normalized schema will include users, refresh tokens, categories, products, product images, inventory, carts and cart items, favorites, addresses, orders and order items, order status history, payments, webhook events, idempotency records, reviews, audit logs, and outbox events.

All primary keys will be UUIDs. Money uses PostgreSQL NUMERIC and Python Decimal; product SKU and user email are unique. Orders store immutable line-item and shipping-address snapshots. Foreign keys, check constraints, ownership predicates, and indexes will support correctness and authorization.

~~~mermaid
erDiagram
    USERS ||--o{ ADDRESSES : owns
    USERS ||--o| CARTS : has
    USERS ||--o{ ORDERS : places
    USERS ||--o{ FAVORITES : saves
    USERS ||--o{ REVIEWS : writes
    CATEGORIES ||--o{ PRODUCTS : groups
    PRODUCTS ||--o{ PRODUCT_IMAGES : displays
    PRODUCTS ||--|| INVENTORY : tracks
    CARTS ||--o{ CART_ITEMS : contains
    PRODUCTS ||--o{ CART_ITEMS : selected
    ORDERS ||--|{ ORDER_ITEMS : snapshots
    PRODUCTS ||--o{ ORDER_ITEMS : purchased_as
    ORDERS ||--o{ ORDER_STATUS_HISTORY : changes
    ORDERS ||--o{ PAYMENTS : paid_by
    PAYMENTS ||--o{ PAYMENT_WEBHOOK_EVENTS : receives
    USERS ||--o{ REFRESH_TOKENS : owns
    USERS ||--o{ AUDIT_LOGS : performs
    OUTBOX_EVENTS {
        uuid id PK
        string event_type
        json payload
        timestamp created_at
        timestamp published_at
    }
~~~

## Order and payment lifecycle design

Order state changes will be validated by a backend transition policy. Inventory reservation and order creation must share a transaction; row locks or conditional stock updates will prevent overselling. Repeated create-order requests use idempotency records, and cancellation releases a reservation only once.

~~~mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> CONFIRMED: payment confirmed and stock reserved
    PENDING --> PAYMENT_FAILED: payment declined
    PENDING --> CANCELLED: customer/admin cancels
    PAYMENT_FAILED --> PENDING: safe retry policy
    CONFIRMED --> PROCESSING
    PROCESSING --> SHIPPED
    SHIPPED --> DELIVERED
    CONFIRMED --> CANCELLED: permitted cancellation
    PROCESSING --> CANCELLED: permitted cancellation
~~~

~~~mermaid
stateDiagram-v2
    [*] --> CREATED
    CREATED --> PENDING
    PENDING --> SUCCEEDED: verified provider event
    PENDING --> FAILED: provider decline
    SUCCEEDED --> REFUND_PENDING: refund requested
    REFUND_PENDING --> REFUNDED: verified provider result
    FAILED --> PENDING: new idempotent attempt
~~~

The browser redirect is never proof of payment. Webhook signatures, provider references, event IDs, and idempotent event handling determine payment state. Raw card numbers and CVV are never accepted or stored.

## Main engineering risks

- **Overselling:** reservation must be atomic under concurrent orders; tests need a real isolated PostgreSQL service.
- **Duplicate orders or charges:** idempotency keys and unique constraints must cover retries; payment webhooks can arrive late or more than once.
- **Order/payment drift:** durable outbox events and explicit state transitions reduce the chance of a committed order with a lost notification.
- **Money correctness:** use decimal arithmetic end-to-end and snapshot purchase prices instead of trusting later catalog values.
- **Authorization:** every object read/write must enforce the authenticated user's ownership; admin permissions come from backend claims and database state.
- **Secrets and payments:** production configuration fails fast on missing or placeholder secrets; real payment processing stays disabled unless Stripe Test Mode is explicitly configured.

## Local setup

Requirements: Python 3.13, Node.js 22.12 or newer, npm, and Docker Compose. Vite 8 needs a recent supported Node release; the frontend image uses Node 22.

~~~powershell
Copy-Item .env.example .env
docker compose up --build
~~~

The local services are:

- Storefront: http://localhost:8011
- API docs: http://localhost:8000/docs
- Liveness: http://localhost:8000/api/v1/health/live
- Database readiness: http://localhost:8000/api/v1/health/ready

Readiness returns HTTP 503 if PostgreSQL is not configured or does not answer. Liveness only checks that the API process responds.

### Run the backend without Docker

Start PostgreSQL and Redis separately, then from the repository root:

~~~powershell
Set-Location backend
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
uvicorn app.main:app --reload
~~~

The settings loader reads the root .env when launched from the repository root. Migrations and database models are introduced in Phase 2; no schema auto-creation is used.

### Run the frontend without Docker

~~~powershell
Set-Location frontend
npm ci
npm run dev
~~~

Set VITE_API_BASE_URL to the API base path when it is not running at the local default.

## Configuration and payment mode

The .env.example file contains local-only placeholders for PostgreSQL, Redis, CORS, and the future JWT key. Copy it to .env for development and replace placeholders for any shared environment. Production settings require PostgreSQL, Redis, a non-placeholder 32-character JWT secret, HTTPS CORS origins, and debug mode disabled.

The payment adapter and Stripe Test Mode configuration will be added in Phase 6. Until then, there are no payment endpoints and no real payment operations.

## Development checks

From the repository root after installing backend development dependencies:

~~~powershell
Set-Location backend
ruff check app tests
ruff format --check app tests
mypy app
pytest
~~~

Frontend type checking and production bundling:

~~~powershell
Set-Location frontend
npm ci
npm run build
~~~

## Known limitations

Phase 1 does not yet include migrations, user accounts, catalog records, shopping carts, orders, inventory mutations, payment adapters, worker tasks, analytics, or CI. Docker Compose is prepared for local development; run it with Docker Desktop or another Compose-compatible runtime. No live services or credentials are included in this repository.
