# BookensteinFrontend

Interface de biblioteca pessoal com autenticação, busca e filtros, cadastro e edição de livros, progresso de leitura, anotações, citações e perfil.

## Integração com a API

### Fly.io

Organização: `personal`. Aplicação pública: **https://bookenstein-leticia-176.fly.dev**. Os três serviços usam a região `gru` (São Paulo).

- Frontend: [fly.toml](./fly.toml), HTTPS público com Nginx.
- API: [deploy/api.fly.toml](./deploy/api.fly.toml), acessível pela rede privada do Fly.
- MongoDB: [deploy/mongo.fly.toml](./deploy/mongo.fly.toml), autenticado, privado, com volume persistente `mongo_data`.

As credenciais de MongoDB e a chave JWT ficam em Fly Secrets. O banco remoto começa vazio; os dados do Docker local não são enviados automaticamente.

Para publicar novas versões, após autenticar com `flyctl auth login`:

```powershell
.\deploy\deploy.ps1 frontend
.\deploy\deploy.ps1 api
```

O frontend pode parar quando ocioso e iniciar ao receber uma visita. API e Mongo permanecem ligados para a comunicação pela rede privada. O Mongo tem uma única instância; para produção com alta disponibilidade, planeje replicação e restauração de backups.

### Executar tudo com Docker

Com Docker Desktop em execução e `BOOKENSTEIN_JWT_SECRET` configurado no backend, execute nesta pasta:

```sh
npm run docker:up
```

O Compose do backend inicia Mongo, API e frontend juntos. Abra **http://localhost:8081**. O Nginx serve o Angular compilado e encaminha `/api` ao serviço `api:8080`. Para acompanhar os logs use `npm run docker:logs`; para parar os três serviços use `npm run docker:stop`. O volume existente do Mongo é preservado.

Para aplicar mudanças no frontend, execute novamente `npm run docker:up`. A porta do site pode ser alterada pela variável `BOOKENSTEIN_FRONTEND_PORT` no ambiente do Compose, cujo padrão é `8081`.

### Executar em desenvolvimento

Inicie a API em `http://localhost:8080` e execute `npm start` nesta pasta. Abra `http://localhost:4200` ou use a configuração **ng serve** do VS Code.

As chamadas usam `/api` na mesma origem. Em desenvolvimento, [proxy.conf.json](./proxy.conf.json) encaminha as requisições ao backend, evitando o bloqueio de CORS. Em produção, configure o servidor para encaminhar `/api` à API e servir o frontend nas demais rotas.

Crie uma conta ou entre com suas credenciais. O token Bearer fica em `sessionStorage` e é removido ao sair ou receber HTTP 401. A interface não inclui livros ou usuários de demonstração. A API documentada não fornece capas; os livros são apresentados por título e autor.

Os testes do serviço estão em [book-api.spec.ts](./src/app/book-api.spec.ts). O teste original do template Angular em [app.spec.ts](./src/app/app.spec.ts) ainda espera o título “Hello, bookenstein-frontend” e precisa ser revisado para a nova interface; foi preservado durante o redesign.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
