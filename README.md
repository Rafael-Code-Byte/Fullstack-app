# fullstack-app

Gerenciador de tarefas full stack com Django REST API, React, PostgreSQL, Docker e pytest.

## Stack

- **Backend:** Python, Django, Django REST Framework
- **Frontend:** React, HTML, CSS3, JavaScript (Vite)
- **Banco:** PostgreSQL
- **Infra:** Docker, Docker Compose, Git
- **Testes:** pytest, pytest-django

## Pré-requisitos

- Docker e Docker Compose
- (Opcional) Python 3.12+ e Node.js 20+ para desenvolvimento local

## Início rápido com Docker

```bash
docker compose up --build
```

- Frontend: http://localhost:5173
- API: http://localhost:8000/api/tasks/
- Admin Django: http://localhost:8000/admin/
- PostgreSQL (Docker): `localhost:5433` — mapeado para evitar conflito com PostgreSQL local na porta 5432

## Desenvolvimento local

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export DATABASE_URL=postgres://postgres:postgres@localhost:5432/fullstack_app
python manage.py migrate
python manage.py runserver
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Testes

```bash
cd backend
source .venv/bin/activate
pytest
```

Com Docker:

```bash
docker compose run --rm backend pytest
```

## API REST

| Método | Endpoint        | Descrição              |
|--------|-----------------|------------------------|
| GET    | `/api/tasks/`   | Listar tarefas         |
| POST   | `/api/tasks/`   | Criar tarefa           |
| GET    | `/api/tasks/:id/`| Detalhe da tarefa     |
| PUT    | `/api/tasks/:id/`| Atualizar tarefa      |
| PATCH  | `/api/tasks/:id/`| Atualizar parcial     |
| DELETE | `/api/tasks/:id/`| Remover tarefa        |
