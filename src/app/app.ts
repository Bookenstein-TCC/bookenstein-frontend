import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterOutlet } from '@angular/router';
import { Book, BookApi, BookPage, Note, Profile, statuses } from './book-api';

@Component({
  imports: [RouterOutlet, FormsModule],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly api = inject(BookApi);
  protected readonly title = signal('bookenstein-frontend');
  readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  readonly statuses = statuses;
  readonly statusKeys = Object.keys(statuses) as (keyof typeof statuses)[];
  readonly books = signal<Book[]>([]);
  readonly total = signal(0);
  readonly pages = signal(0);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly formError = signal('');
  readonly profile = signal<Profile | null>(null);
  readonly selected = signal<Book | null>(null);
  readonly notes = signal<Note[]>([]);
  readonly notesError = signal('');
  readonly notesLoading = signal(false);
  mode: 'login' | 'register' | 'book' | 'detail' | 'profile' = 'login';
  search = ''; status = ''; format = ''; ownership = ''; genre = ''; favorites = false; order = 'RECENTES'; page = 0;
  email = ''; password = ''; name = ''; currentPassword = ''; newPassword = '';
  draft = this.emptyBook(); genres = ''; progress = 0;
  noteContent = ''; notePage: number | null = null; noteType = 'ANOTACAO'; editingNote = '';
  private generation = 0;
  private opener: HTMLElement | null = null;

  constructor() {
    const query = new URLSearchParams(location.search);
    this.search = query.get('busca') || '';
    this.status = query.get('statusLeitura') || '';
    this.format = query.get('formato') || '';
    this.ownership = query.get('posse') || '';
    this.genre = query.get('genero') || '';
    this.order = query.get('ordenacao') || 'RECENTES';
    this.favorites = query.get('favorito') === 'true';
    this.page = Math.max(0, Number(query.get('pagina')) || 0);
    if (this.api.token) void this.initialize();
  }
  emptyBook(): Book { return { id: '', titulo: '', autor: '', formato: 'FISICO', posse: 'TENHO', statusLeitura: 'QUERO_LER', favorito: false, generos: [] }; }
  async initialize() {
    try { this.profile.set(await this.api.request<Profile>('/usuarios/me')); await this.load(); }
    catch (e) { this.error.set(this.message(e)); }
  }
  message(e: unknown) { return e instanceof Error ? e.message : 'Ocorreu um erro. Tente novamente.'; }
  query() {
    const query = new URLSearchParams({ pagina: String(this.page), tamanho: '12', ordenacao: this.order });
    for (const [key, value] of Object.entries({ busca: this.search, statusLeitura: this.status, formato: this.format, posse: this.ownership, genero: this.genre })) if (value) query.set(key, value);
    if (this.favorites) query.set('favorito', 'true');
    return query;
  }
  async load(reset = false) {
    if (reset) this.page = 0;
    history.replaceState(null, '', `${location.pathname}?${this.query()}`);
    if (!this.api.token) return;
    const generation = ++this.generation;
    this.loading.set(true); this.error.set('');
    try {
      const result = await this.api.request<BookPage>(`/livros?${this.query()}`);
      if (generation !== this.generation) return;
      this.books.set(result.itens || []); this.total.set(result.totalItens); this.pages.set(result.totalPaginas);
    } catch (e) { if (generation === this.generation) this.error.set(this.message(e)); }
    finally { if (generation === this.generation) this.loading.set(false); }
  }
  filter(status: string, favorites = false) { this.status = status; this.favorites = favorites; void this.load(true); }
  clearFilters() { this.search = ''; this.status = ''; this.format = ''; this.ownership = ''; this.genre = ''; this.favorites = false; void this.load(true); }
  turnPage(delta: number) { this.page += delta; void this.load(); }
  open(mode: typeof this.mode) {
    this.mode = mode; this.formError.set(''); this.password = ''; this.newPassword = ''; this.currentPassword = '';
    if (mode === 'book') { this.selected.set(null); this.draft = this.emptyBook(); this.genres = ''; }
    if (mode === 'profile') { this.name = this.profile()?.nome || ''; this.email = this.profile()?.email || ''; }
    this.opener = document.activeElement as HTMLElement;
    this.dialog()?.nativeElement.showModal();
  }
  close() { this.dialog()?.nativeElement.close(); this.opener?.focus(); }
  async authenticate() {
    this.busy.set(true); this.formError.set('');
    try {
      if (this.mode === 'register') await this.api.request('/auth/cadastro', 'POST', { nome: this.name, email: this.email, senha: this.password });
      await this.api.login(this.email, this.password);
      this.password = ''; this.close(); await this.initialize();
    } catch (e) { this.formError.set(this.message(e)); }
    finally { this.busy.set(false); }
  }
  logout() { this.generation++; this.api.logout(); this.profile.set(null); this.books.set([]); this.total.set(0); this.pages.set(0); this.loading.set(false); this.error.set(''); }
  async detail(book: Book) {
    this.selected.set(book); this.progress = book.paginaAtual || 0; this.notes.set([]); this.notesError.set('');
    this.noteContent = ''; this.notePage = null; this.editingNote = ''; this.open('detail');
    this.notesLoading.set(true);
    try { this.notes.set(await this.api.request<Note[]>(`/livros/${encodeURIComponent(book.id)}/anotacoes`)); }
    catch (e) { this.notesError.set(this.message(e)); }
    finally { this.notesLoading.set(false); }
  }
  edit() { const book = this.selected(); if (!book) return; this.draft = { ...book }; this.genres = (book.generos || []).join(', '); this.mode = 'book'; }
  async action(fn: () => Promise<void>) {
    this.busy.set(true); this.formError.set('');
    try { await fn(); } catch (e) { this.formError.set(this.message(e)); }
    finally { this.busy.set(false); }
  }
  async saveBook() {
    await this.action(async () => {
      const { id, titulo, autor, formato, posse, statusLeitura, favorito, editora, idioma, isbn, descricao, totalPaginas, inicioLeitura, conclusaoLeitura, nota } = this.draft;
      const payload = { titulo, autor, formato, posse, statusLeitura, favorito, editora, idioma, isbn, descricao, totalPaginas, inicioLeitura, conclusaoLeitura, nota, generos: this.genres.split(',').map(g => g.trim()).filter(Boolean) };
      await this.api.request(`/livros${id ? '/' + encodeURIComponent(id) : ''}`, id ? 'PUT' : 'POST', payload);
      this.close(); await this.load();
    });
  }
  async saveProgress() {
    const book = this.selected(); if (!book) return;
    await this.action(async () => {
      this.selected.set(await this.api.request<Book>(`/livros/${encodeURIComponent(book.id)}/progresso`, 'PATCH', { paginaAtual: this.progress }));
      await this.load();
    });
  }
  async removeBook() {
    const book = this.selected(); if (!book || !confirm(`Excluir “${book.titulo}” e suas anotações?`)) return;
    await this.action(async () => { await this.api.request(`/livros/${encodeURIComponent(book.id)}`, 'DELETE'); this.close(); await this.load(true); });
  }
  editNote(note: Note) { this.editingNote = note.id; this.noteContent = note.conteudo; this.noteType = note.tipo; this.notePage = note.pagina || null; }
  async saveNote() {
    const book = this.selected(); if (!book) return;
    await this.action(async () => {
      const path = `/livros/${encodeURIComponent(book.id)}/anotacoes`;
      await this.api.request(path + (this.editingNote ? '/' + encodeURIComponent(this.editingNote) : ''), this.editingNote ? 'PUT' : 'POST', { tipo: this.noteType, conteudo: this.noteContent, ...(this.notePage ? { pagina: this.notePage } : {}) });
      this.notes.set(await this.api.request<Note[]>(path)); this.noteContent = ''; this.editingNote = ''; this.notePage = null;
    });
  }
  async removeNote(note: Note) {
    const book = this.selected(); if (!book || !confirm('Excluir esta anotação?')) return;
    await this.action(async () => { await this.api.request(`/livros/${encodeURIComponent(book.id)}/anotacoes/${encodeURIComponent(note.id)}`, 'DELETE'); this.notes.update(notes => notes.filter(n => n.id !== note.id)); });
  }
  async saveProfile() { await this.action(async () => { this.profile.set(await this.api.request<Profile>('/usuarios/me', 'PUT', { nome: this.name, email: this.email })); this.close(); }); }
  async savePassword() { await this.action(async () => { await this.api.request('/usuarios/me/senha', 'PATCH', { senhaAtual: this.currentPassword, novaSenha: this.newPassword }); this.close(); }); }
}
