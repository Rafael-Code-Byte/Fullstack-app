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

    def test_list_tasks_with_data(self, api_client, sample_task):
        url = reverse("task-list")
        response = api_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data["results"]) == 1
        assert response.data["results"][0]["title"] == sample_task.title

    def test_create_task(self, api_client):
        url = reverse("task-list")
        payload = {"title": "Escrever testes", "description": "pytest", "completed": False}
        response = api_client.post(url, payload, format="json")
        assert response.status_code == status.HTTP_201_CREATED
        assert Task.objects.filter(title="Escrever testes").exists()

    def test_retrieve_task(self, api_client, sample_task):
        url = reverse("task-detail", kwargs={"pk": sample_task.pk})
        response = api_client.get(url)
        assert response.status_code == status.HTTP_200_OK
        assert response.data["title"] == sample_task.title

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
