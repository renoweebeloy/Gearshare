export const SUPABASE_URL = 'https://YOUR_PROJECT_REF.supabase.co';
export const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_PUBLIC_KEY';

export async function supabaseRest(table, { method = 'GET', query = '', body = null } = {}) {
  const cleanUrl = SUPABASE_URL.replace(/\/+$/, '');
  const endpoint = `${cleanUrl}/rest/v1/${table}${query ? `?${query}` : ''}`;

  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation'
  };

  const res = await fetch(endpoint, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null
  });

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.message || data?.error || `Supabase error (${res.status})`);
  }

  return data;
}