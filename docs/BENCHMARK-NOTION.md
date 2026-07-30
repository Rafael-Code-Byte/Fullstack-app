# Benchmark — fullstack-app

> Documento de referência para salvar no Notion. Contém a stack utilizada, arquitetura, código-fonte principal e explicação de cada trecho.

---

## 1. Visão geral

| Item | Valor |
|------|-------|
| **Projeto** | fullstack-app |
| **Tipo** | Gerenciador de tarefas (CRUD) |
| **Local** | `~/Projects/fullstack-app` |
| **SO** | Linux |
| **Data** | Julho/2026 |

### Stack

| Camada | Tecnologias |
|--------|-------------|
| Backend | Python 3.12, Django 5, Django REST Framework |
| Frontend | React 18, HTML5, CSS3, JavaScript (Vite) |
| Banco | PostgreSQL 16 |
| Infra | Docker, Docker Compose, Git |
| Testes | pytest, pytest-django (9 testes unitários) |

### URLs em execução (Docker)

| Serviço | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| API REST | http://localhost:8000/api/tasks/ |
| Admin Django | http://localhost:8000/admin/ |
| PostgreSQL (host) | localhost:5433 |

---

## 2. Arquitetura

```
┌─────────────┐     HTTP/JSON      ┌─────────────┐     SQL       ┌─────────────┐
│   React     │ ─────────────────► │   Django    │ ────────────► │ PostgreSQL  │
│  (Vite)     │ ◄───────────────── │   REST API  │ ◄──────────── │     16      │
│  :5173      │                    │   :8000     │               │   :5433     │
└─────────────┘                    └─────────────┘               └─────────────┘
```

**Fluxo de uma requisição:**

1. Usuário interage com o React (formulário ou botões).
2. O frontend chama `fetch()` na API Django (`/api/tasks/`).
3. Django valida os dados via Serializer, persiste no PostgreSQL via ORM.
4. A resposta JSON volta ao React, que atualiza a interface.

---

## 3. Estrutura de pastas

```
fullstack-app/
├── backend/
│   ├── config/           # settings, urls, wsgi
│   ├── tasks/            # app Django (model, views, tests)
│   ├── manage.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── pytest.ini
├── frontend/
│   ├── src/
│   │   ├── api/          # chamadas HTTP à API
│   │   ├── components/   # TaskForm, TaskList
│   │   ├── styles/       # CSS3
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

---

## 4. Backend — Django + REST API

### 4.1 Dependências (`requirements.txt`)

```txt
Django>=5.0,<6.0
djangorestframework>=3.15,<4.0
django-cors-headers>=4.3,<5.0
psycopg2-binary>=2.9,<3.0
dj-database-url>=2.1,<3.0
pytest>=8.0,<9.0
pytest-django>=4.8,<5.0
```

**Explicação:**

- **Django** — framework web Python.
- **djangorestframework (DRF)** — cria endpoints REST (JSON) com pouco código.
- **django-cors-headers** — permite que o React (porta 5173) chame a API (porta 8000) sem bloqueio CORS.
- **psycopg2-binary** — driver Python para PostgreSQL.
- **dj-database-url** — lê a URL do banco via variável de ambiente (`DATABASE_URL`).
- **pytest + pytest-django** — framework de testes unitários integrado ao Django.

---

### 4.2 Model — entidade no banco (`tasks/models.py`)

```python
from django.db import models


class Task(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title
```

**Explicação:**

- `models.Model` — herda do ORM do Django; cada instância vira uma linha na tabela `tasks_task`.
- `CharField(max_length=200)` — texto curto (título), máximo 200 caracteres.
- `TextField(blank=True)` — texto longo opcional (descrição).
- `BooleanField(default=False)` — flag de concluída/não concluída.
- `auto_now_add=True` — preenche `created_at` automaticamente na criação.
- `auto_now=True` — atualiza `updated_at` a cada save.
- `ordering = ["-created_at"]` — lista tarefas mais recentes primeiro.
- `__str__` — representação legível (usada no admin e nos testes).

---

### 4.3 Serializer — conversão Model ↔ JSON (`tasks/serializers.py`)

```python
from rest_framework import serializers

from .models import Task


class TaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = Task
        fields = ["id", "title", "description", "completed", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]
```

**Explicação:**

- O Serializer traduz objetos Python (Task) para JSON na resposta da API e JSON de entrada para objetos Python.
- `fields` — quais campos aparecem na API.
- `read_only_fields` — campos que o cliente não pode alterar (gerados pelo servidor).

---

### 4.4 ViewSet — endpoints CRUD automáticos (`tasks/views.py`)

```python
from rest_framework import viewsets

from .models import Task
from .serializers import TaskSerializer


class TaskViewSet(viewsets.ModelViewSet):
    queryset = Task.objects.all()
    serializer_class = TaskSerializer
```

**Explicação:**

- `ModelViewSet` — gera automaticamente 6 endpoints REST:

| Método | URL | Ação |
|--------|-----|------|
| GET | `/api/tasks/` | Listar todas |
| POST | `/api/tasks/` | Criar |
| GET | `/api/tasks/{id}/` | Detalhe |
| PUT | `/api/tasks/{id}/` | Atualizar completo |
| PATCH | `/api/tasks/{id}/` | Atualizar parcial |
| DELETE | `/api/tasks/{id}/` | Remover |

- `queryset` — de onde vêm os dados (todas as Task).
- `serializer_class` — como serializar/deserializar.

---

### 4.5 Rotas da API (`tasks/urls.py`)

```python
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import TaskViewSet

router = DefaultRouter()
router.register("tasks", TaskViewSet, basename="task")

urlpatterns = [
    path("", include(router.urls)),
]
```

**Explicação:**

- `DefaultRouter` — registra automaticamente as URLs do ViewSet.
- `router.register("tasks", ...)` — prefixo `/tasks/` na API.
- `basename="task"` — nome usado nos testes (`reverse("task-list")`, `reverse("task-detail")`).

---

### 4.6 Configurações — PostgreSQL e CORS (`config/settings.py`)

```python
DATABASES = {
    "default": dj_database_url.config(
        default="postgres://postgres:postgres@localhost:5432/fullstack_app",
        conn_max_age=600,
    )
}

REST_FRAMEWORK = {
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.AllowAny"],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 50,
}

CORS_ALLOWED_ORIGINS = os.environ.get(
    "CORS_ALLOWED_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
).split(",")
```

**Explicação:**

- **DATABASES** — conecta ao PostgreSQL via URL. No Docker usa `db:5432`; localmente `localhost:5432`.
- **AllowAny** — API aberta (sem autenticação) — adequado para dev; em produção usar JWT ou Session.
- **PageNumberPagination** — respostas paginadas (`{"count", "next", "previous", "results"}`).
- **CORS_ALLOWED_ORIGINS** — só o frontend React pode fazer requisições cross-origin.

---

## 5. Frontend — React + CSS3 + JS

### 5.1 Cliente HTTP (`src/api/tasks.js`)

```javascript
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || "Erro na requisição");
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export const tasksApi = {
  list: () => request("/tasks/"),
  create: (data) =>
    request("/tasks/", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) =>
    request(`/tasks/${id}/`, { method: "PATCH", body: JSON.stringify(data) }),
  remove: (id) => request(`/tasks/${id}/`, { method: "DELETE" }),
};
```

**Explicação:**

- `import.meta.env.VITE_API_URL` — variável de ambiente do Vite (configurada no Docker).
- `fetch()` — API nativa do browser para HTTP.
- `request()` — função genérica que trata erros e parseia JSON.
- Status `204` — resposta vazia do DELETE (sem corpo).
- `tasksApi` — objeto com métodos CRUD que espelham a REST API do Django.

---

### 5.2 Componente principal (`src/App.jsx`)

```jsx
import { useCallback, useEffect, useState } from "react";
import { tasksApi } from "./api/tasks";
import TaskForm from "./components/TaskForm";
import TaskList from "./components/TaskList";

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadTasks = useCallback(async () => {
    try {
      setError(null);
      const data = await tasksApi.list();
      setTasks(data.results || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleCreate = async (payload) => {
    await tasksApi.create(payload);
    await loadTasks();
  };

  const handleToggle = async (task) => {
    await tasksApi.update(task.id, { completed: !task.completed });
    await loadTasks();
  };

  const handleDelete = async (id) => {
    await tasksApi.remove(id);
    await loadTasks();
  };

  return (
    <div className="app">
      <header className="app__header">
        <h1>Gerenciador de Tarefas</h1>
        <p>Django REST API + React + PostgreSQL</p>
      </header>

      <main className="app__main">
        <TaskForm onSubmit={handleCreate} />

        {loading && <p className="app__status">Carregando tarefas...</p>}
        {error && <p className="app__error">{error}</p>}

        {!loading && !error && (
          <TaskList tasks={tasks} onToggle={handleToggle} onDelete={handleDelete} />
        )}
      </main>
    </div>
  );
}
```

**Explicação:**

- **useState** — gerencia estado local (lista de tarefas, loading, erro).
- **useCallback** — memoriza `loadTasks` para não recriar a função a cada render.
- **useEffect** — carrega tarefas ao montar o componente.
- **data.results** — API retorna paginação; pegamos o array `results`.
- **Handlers** — após cada operação CRUD, recarrega a lista (`loadTasks()`).
- **Renderização condicional** — mostra loading, erro ou lista conforme o estado.

---

### 5.3 Formulário controlado (`src/components/TaskForm.jsx`)

```jsx
import { useState } from "react";

export default function TaskForm({ onSubmit }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    try {
      await onSubmit({ title: title.trim(), description: description.trim(), completed: false });
      setTitle("");
      setDescription("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <h2>Nova tarefa</h2>
      <input
        type="text"
        placeholder="Título"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <textarea
        placeholder="Descrição (opcional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={3}
      />
      <button type="submit" disabled={submitting}>
        {submitting ? "Salvando..." : "Adicionar"}
      </button>
    </form>
  );
}
```

**Explicação:**

- **Controlled components** — `value` + `onChange` ligam input ao state React.
- **event.preventDefault()** — impede reload da página no submit.
- **submitting** — desabilita botão durante a requisição (evita double-click).
- **onSubmit prop** — delega a criação ao componente pai (`App`).

---

## 6. Docker — infraestrutura

### 6.1 Docker Compose (`docker-compose.yml`)

```yaml
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: fullstack_app
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    ports:
      - "5433:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d fullstack_app"]
      interval: 5s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./backend
    command: >
      sh -c "python manage.py migrate &&
             python manage.py runserver 0.0.0.0:8000"
    volumes:
      - ./backend:/app
    ports:
      - "8000:8000"
    environment:
      DATABASE_URL: postgres://postgres:postgres@db:5432/fullstack_app
      CORS_ALLOWED_ORIGINS: http://localhost:5173,http://127.0.0.1:5173
    depends_on:
      db:
        condition: service_healthy

  frontend:
    build:
      context: ./frontend
    command: npm run dev -- --host 0.0.0.0
    volumes:
      - ./frontend:/app
      - /app/node_modules
    ports:
      - "5173:5173"
    environment:
      VITE_API_URL: http://localhost:8000/api
    depends_on:
      - backend

volumes:
  postgres_data:
```

**Explicação:**

| Serviço | Função |
|---------|--------|
| **db** | PostgreSQL 16. Porta `5433` no host (evita conflito com Postgres local na 5432). Volume persiste dados. |
| **backend** | Roda migrations + Django. Conecta ao `db` pela rede interna Docker. Hot-reload via volume. |
| **frontend** | Vite dev server. Volume anônimo em `node_modules` evita sobrescrever deps do container. |
| **healthcheck** | Backend só sobe depois do Postgres estar pronto. |
| **depends_on** | Ordem de inicialização: db → backend → frontend. |

---

### 6.2 Dockerfile do Backend

```dockerfile
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev gcc \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]
```

**Explicação:**

- `python:3.12-slim` — imagem leve com Python 3.12.
- `PYTHONDONTWRITEBYTECODE` — não gera `.pyc` (menos lixo no container).
- `PYTHONUNBUFFERED` — logs aparecem em tempo real.
- `libpq-dev gcc` — necessários para compilar `psycopg2`.
- Camadas separadas (`requirements.txt` antes do código) — cache do Docker acelera rebuilds.

---

## 7. Testes unitários — pytest

### 7.1 Configuração (`pytest.ini`)

```ini
[pytest]
DJANGO_SETTINGS_MODULE = config.settings
python_files = tests.py test_*.py *_tests.py
addopts = -v --tb=short
```

---

### 7.2 Testes (`tasks/tests/test_tasks.py`)

```python
import pytest
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from tasks.models import Task


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def sample_task(db):
    return Task.objects.create(
        title="Estudar Django",
        description="Revisar documentação do DRF",
        completed=False,
    )


@pytest.mark.django_db
class TestTaskModel:
    def test_str_returns_title(self, sample_task):
        assert str(sample_task) == "Estudar Django"

    def test_default_completed_is_false(self, db):
        task = Task.objects.create(title="Nova tarefa")
        assert task.completed is False

    def test_ordering_by_created_at_desc(self, db):
        first = Task.objects.create(title="Primeira")
        second = Task.objects.create(title="Segunda")
        tasks = list(Task.objects.all())
        assert tasks[0] == second
        assert tasks[1] == first


@pytest.mark.django_db
class TestTaskAPI:
    def test_list_tasks_empty(self, api_client):
        url = reverse("task-list")
        response = api_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert response.data["results"] == []

    def test_create_task(self, api_client):
        url = reverse("task-list")
        payload = {"title": "Escrever testes", "description": "pytest", "completed": False}
        response = api_client.post(url, payload, format="json")
        assert response.status_code == status.HTTP_201_CREATED
        assert Task.objects.filter(title="Escrever testes").exists()

    def test_update_task(self, api_client, sample_task):
        url = reverse("task-detail", kwargs={"pk": sample_task.pk})
        response = api_client.patch(url, {"completed": True}, format="json")
        assert response.status_code == status.HTTP_200_OK
        sample_task.refresh_from_db()
        assert sample_task.completed is True

    def test_delete_task(self, api_client, sample_task):
        url = reverse("task-detail", kwargs={"pk": sample_task.pk})
        response = api_client.delete(url)
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert not Task.objects.filter(pk=sample_task.pk).exists()
```

**Explicação:**

| Conceito | O que faz |
|----------|-----------|
| `@pytest.fixture` | Cria dados reutilizáveis (cliente HTTP, tarefa de exemplo). |
| `@pytest.mark.django_db` | Permite acesso ao banco durante o teste. |
| `APIClient` | Cliente HTTP do DRF para simular requisições sem servidor real. |
| `reverse("task-list")` | Gera URL reversa (`/api/tasks/`). |
| `refresh_from_db()` | Recarrega objeto do banco após update. |
| **TestTaskModel** | Testa regras do model (str, defaults, ordering). |
| **TestTaskAPI** | Testa endpoints REST (CRUD completo). |

**Resultado:** 9 testes, todos passando.

```bash
cd backend && pytest
# 9 passed in 0.14s
```

---

## 8. Comandos úteis

### Subir tudo com Docker

```bash
cd ~/Projects/fullstack-app
docker compose up --build
```

### Rodar testes

```bash
# Local
cd backend && source .venv/bin/activate && pytest

# Docker
docker compose run --rm backend pytest
```

### Migrations

```bash
cd backend
python manage.py makemigrations
python manage.py migrate
```

### Build de produção (frontend)

```bash
cd frontend && npm run build
```

---

## 9. Git

Repositório inicializado na branch `main`:

```bash
git init
git branch -m main
```

Arquivos ignorados (`.gitignore`): `.venv/`, `node_modules/`, `.env`, `__pycache__/`, `dist/`.

---

## 10. Decisões técnicas (para referência)

| Decisão | Motivo |
|---------|--------|
| Vite em vez de CRA | Build mais rápido, configuração moderna. |
| ModelViewSet | CRUD completo com ~5 linhas de código. |
| dj-database-url | Configuração do banco via env var (12-factor app). |
| Porta 5433 no host | Evita conflito com PostgreSQL local na 5432. |
| AllowAny na API | Simplicidade para dev; trocar por JWT em produção. |
| Paginação no DRF | Resposta padronizada `{count, results, next, previous}`. |
| CSS puro (sem Tailwind) | Demonstra CSS3 direto, sem dependência extra. |

---

## 11. Próximos passos sugeridos

- [ ] Autenticação JWT (django-rest-framework-simplejwt)
- [ ] CI/CD com GitHub Actions (pytest + build Docker)
- [ ] Deploy (Railway, Render, ou VPS)
- [ ] Testes E2E no frontend (Playwright/Cypress)
- [ ] Swagger/OpenAPI (drf-spectacular)

---

*Gerado em Julho/2026 — projeto fullstack-app*
