const API_BASE = import.meta.env.DEV
  ? '/api/v1'
  : import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

export function getToken() {
  return localStorage.getItem('gatekeeper_token') || '';
}

export function setSession(token, user) {
  if (token) localStorage.setItem('gatekeeper_token', token);
  if (user) localStorage.setItem('gatekeeper_user', JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem('gatekeeper_token');
  localStorage.removeItem('gatekeeper_user');
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem('gatekeeper_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function request(method, path, body) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const msg =
      (data && (Array.isArray(data.message) ? data.message.join(', ') : data.message)) ||
      `Request failed (${res.status})`;
    const error = new Error(msg);
    error.status = res.status;
    throw error;
  }

  return data;
}

export const api = {
  baseUrl: API_BASE,
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
  async downloadCsv(path, filename) {
    const token = getToken();
    const res = await fetch(`${API_BASE}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Failed to export report');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  },
  uploadFile(folder, file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await request('POST', '/storage/upload', {
            folder,
            fileName: file.name,
            contentType: file.type || 'application/octet-stream',
            base64Data: String(reader.result || ''),
          });
          resolve(res);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Failed to read selected file'));
      reader.readAsDataURL(file);
    });
  },
  fileUrl(key) {
    if (!key) return '';
    return `${API_BASE}/storage/file?key=${encodeURIComponent(key)}`;
  },
};
