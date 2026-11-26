# Taskflow — Task Manager REST API

Полноценный демонстрационный проект: REST API на FastAPI, PostgreSQL, регистрация и JWT, изолированные задачи пользователей, тесты и веб-интерфейс с адаптивным glassmorphism-дизайном.

## Возможности

- Регистрация и вход по email и паролю, токены JWT.
- Создание, просмотр, редактирование, фильтрация и удаление задач.
- Статусы «К выполнению», «В процессе», «Готово» и приоритеты.
- Пользователь имеет доступ только к собственным задачам.
- Автоматическая документация Swagger и ReDoc.
- Docker Compose запускает PostgreSQL, API и веб-интерфейс.
- Тесты API с изолированной SQLite-базой.

## Быстрый запуск через Docker

Установите Docker Desktop, скопируйте `.env.example` в `.env`, задайте свой длинный `SECRET_KEY`, затем в каталоге проекта запустите:

```bash
docker compose up --build
```

Откройте веб-приложение на http://localhost:8080, Swagger на http://localhost:8000/docs. Для остановки нажмите `Ctrl+C`; для остановки контейнеров используйте `docker compose down`. Данные PostgreSQL хранятся в Docker volume.

## Локальный запуск API

Нужны Python 3.11+ и доступный PostgreSQL. Создайте виртуальное окружение, установите зависимости и задайте `DATABASE_URL` и `SECRET_KEY` из `.env.example`:

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

API: http://localhost:8000; документация: http://localhost:8000/docs.

## REST API

| Метод | Путь | Назначение |
|---|---|---|
| `POST` | `/api/v1/auth/register` | Регистрация |
| `POST` | `/api/v1/auth/login` | Вход, выдача JWT |
| `GET` | `/api/v1/auth/me` | Данные текущего пользователя |
| `GET` | `/api/v1/tasks` | Задачи (`status`, `priority`, `search`, `skip`, `limit`) |
| `POST` | `/api/v1/tasks` | Создать задачу |
| `GET` | `/api/v1/tasks/{id}` | Получить задачу |
| `PATCH` | `/api/v1/tasks/{id}` | Изменить задачу |
| `DELETE` | `/api/v1/tasks/{id}` | Удалить задачу |
| `GET` | `/health` | Проверка состояния API и БД |

Для защищённых маршрутов передавайте заголовок `Authorization: Bearer <token>`. Вход принимает OAuth2-форму с полями `username` (email) и `password`; в Swagger можно нажать **Authorize**.

Пример создания аккаунта:

```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"hello@example.com","password":"correct-horse-battery-42","full_name":"Alex"}'
```

## Тесты и проверки

```bash
pip install -r requirements-dev.txt
pytest
ruff check .
```

## Структура

```text
app/                 API, схемы, модели, конфигурация
tests/               тесты регистрации, задач и прав доступа
frontend/            статический веб-интерфейс
Dockerfile           образ FastAPI
docker-compose.yml   PostgreSQL + API + web
```

Схема базы создаётся при старте приложения. Для развёртывания с долгоживущими данными и обновлениями без простоя подключите Alembic-миграции; для первого демонстрационного проекта настройки и запуск остаются компактными.
