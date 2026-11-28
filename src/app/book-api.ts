import { Injectable } from '@angular/core';

export const statuses = { QUERO_LER: 'Quero ler', LENDO: 'Lendo', LIDO: 'Lido', ABANDONADO: 'Abandonado', RELENDO: 'Relendo' } as const;
export interface Book {
  id: string; titulo: string; autor: string; formato: string; posse: string;
  statusLeitura: keyof typeof statuses; favorito: boolean; editora?: string; idioma?: string;
  isbn?: string; descricao?: string; generos: string[]; totalPaginas?: number;
  inicioLeitura?: string; conclusaoLeitura?: string; nota?: number; paginaAtual?: number; progresso?: number;
}
export interface Note { id: string; tipo: string; conteudo: string; pagina?: number }
export interface Profile { nome: string; email: string }
export interface BookPage { itens: Book[]; pagina: number; totalItens: number; totalPaginas: number }

@Injectable({ providedIn: 'root' })
export class BookApi {
  // Development uses the Angular proxy; production serves /api on the app origin.
  readonly baseUrl = '';
  token = sessionStorage.getItem('bookenstein-token') || '';

  async request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api${path}`, {
        method,
        headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new Error('Não foi possível conectar ao Bookenstein. Verifique se a API está disponível e tente novamente.');
    }
    if (!response.ok) {
      if (response.status === 401) {
        this.logout();
        throw new Error('Entre na sua conta para continuar. Sua sessão pode ter expirado.');
      }
      throw new Error(response.status === 409 ? 'Esses dados já estão cadastrados.' : response.status === 403 ? 'Você não tem permissão para realizar esta ação.' : 'Não foi possível concluir a solicitação. Confira os dados e tente novamente.');
    }
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  }

  async login(email: string, senha: string) {
    const result = await this.request<{ token: string }>('/auth/login', 'POST', { email, senha });
    this.token = result.token;
    sessionStorage.setItem('bookenstein-token', result.token);
  }
  logout() { this.token = ''; sessionStorage.removeItem('bookenstein-token'); }
}
