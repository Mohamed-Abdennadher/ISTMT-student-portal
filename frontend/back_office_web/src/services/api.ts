const BASE_URL = 'http://localhost:5000';

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('token');
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Inject /admin into standard API routes if not already present.
  let mappedEndpoint = endpoint;
  if (mappedEndpoint.startsWith('/api/') && !mappedEndpoint.startsWith('/api/admin/') && !mappedEndpoint.startsWith('/api/auth/')) {
    mappedEndpoint = mappedEndpoint.replace('/api/', '/api/admin/');
  }

  const response = await fetch(`${BASE_URL}${mappedEndpoint}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    throw new Error(`API Error: ${response.status}`);
  }

  const text = await response.text();
  if (!text) return null;
  
  try {
    return JSON.parse(text);
  } catch (e) {
    return text;
  }
}
