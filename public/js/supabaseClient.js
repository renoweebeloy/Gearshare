
export const SUPABASE_URL = 'https://zymifvriwgzsamtmicyz.supabase.co';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp5bWlmdnJpd2d6c2FtdG1pY3l6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczMDYyNjgsImV4cCI6MjExMjg4MjI2OH0.mQGdY6f5_nqD4WqAG9_DnzycXkfoKNtpL5KxxGihqkI';

export async function supabaseRest(table, { method = 'GET', query = '', body = null } = {}) {
  const cleanUrl = SUPABASE_URL.replace(/\/+$/, '');
  const endpoint = `${cleanUrl}/rest/v1/${table}${query ? `?${query}` : ''}`;

  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation'
  };

  let res;
  try {
    res = await fetch(endpoint, {
      method,
      headers,
      body: body ? JSON.stringify(body) : null
    });
  } catch {
    throw new Error('Unable to connect to the database. Please check your internet connection.');
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.message || data?.error || `Database request failed (${res.status})`);
  }

  return data;
}