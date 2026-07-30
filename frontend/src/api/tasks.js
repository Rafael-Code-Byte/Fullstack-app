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
