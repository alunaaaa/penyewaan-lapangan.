
const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api";

export async function request(endpoint, options = {}) {
  const token = localStorage.getItem("token");

  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  // Hapus Content-Type jika menggunakan FormData
  // agar browser otomatis mengatur multipart boundary.
  if (isFormData) {
    delete headers["Content-Type"];
    delete headers["content-type"];
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    headers,
  });

  const data =
    response.status === 204
      ? null
      : await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message || "Terjadi kesalahan pada server"
    );
  }

  return data;
}

export const api = {
  login: (data) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  register: (data) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  me: () => request("/auth/me"),

  logout: () =>
    request("/auth/logout", {
      method: "POST",
    }),

  get: (url, config = {}) => {
    const query = new URLSearchParams(config.params || {}).toString();

    return request(query ? `${url}?${query}` : url);
  },

  post: (url, data) =>
    request(url, {
      method: "POST",
      body:
        data instanceof FormData
          ? data
          : JSON.stringify(data),
    }),

  put: (url, data) =>
    request(url, {
      method: "PUT",
      body:
        data instanceof FormData
          ? data
          : JSON.stringify(data),
    }),

  delete: (url) =>
    request(url, {
      method: "DELETE",
    }),
};
