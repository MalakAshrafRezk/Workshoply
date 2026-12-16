// Shared API helper (used by the landing page and every other page).
// Same-origin when the page is served by Express (http://localhost:3000).
// If you open the files with Live Server (5500/5501) or file://, it talks to http://localhost:3000.
const API = (location.protocol === 'file:' || ['5500', '5501'].includes(location.port)) ? 'http://localhost:3000' : '';

const getToken = () => { try { return localStorage.getItem('token'); } catch (e) { return null; } };
const clearSession = () => { try { localStorage.removeItem('token'); localStorage.removeItem('user'); } catch (e) { /* storage unavailable */ } };

async function api(path, options = {}) {
  const token = getToken();
  let res;
  try {
    res = await fetch(API + '/api' + path, {
      method: options.method || 'GET',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: options.body ? JSON.stringify(options.body) : undefined
    });
  } catch (e) {
    throw new Error('Cannot reach the server. Make sure it is running (npm run dev).');
  }
  let data = null;
  try { data = await res.json(); } catch (e) { /* empty body */ }
  if (res.status === 401 && token && !path.startsWith('/auth/login')) clearSession(); // expired or invalid token
  if (!res.ok) throw new Error((data && data.error) || `Request failed (${res.status})`);
  return data;
}
