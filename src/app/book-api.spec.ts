import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BookApi } from './book-api';

describe('BookApi', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => { vi.unstubAllGlobals(); sessionStorage.clear(); });

  it('stores the login token and sends it on authenticated requests', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ token: 'test-token' })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ nome: 'Leitor', email: 'leitor@example.test' })));
    vi.stubGlobal('fetch', fetchMock);
    const api = new BookApi();
    await api.login('leitor@example.test', 'test-password');
    await api.request('/usuarios/me');
    expect(sessionStorage.getItem('bookenstein-token')).toBe('test-token');
    expect(fetchMock).toHaveBeenLastCalledWith('/api/usuarios/me', expect.objectContaining({ headers: { Authorization: 'Bearer test-token' } }));
  });

  it('clears an expired session when the server returns 401', async () => {
    sessionStorage.setItem('bookenstein-token', 'expired-token');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
    const api = new BookApi();
    await expect(api.request('/livros')).rejects.toThrow('Entre na sua conta');
    expect(api.token).toBe('');
    expect(sessionStorage.getItem('bookenstein-token')).toBeNull();
  });

  it('handles successful deletion without trying to parse JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(new BookApi().request('/livros/test-id', 'DELETE')).resolves.toBeUndefined();
  });

  it('reports connection failure instead of returning a fake success', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(new BookApi().request('/livros')).rejects.toThrow('Não foi possível conectar');
  });
});
