# AppMeuLugar — build de produção para HostGator (cPanel)

<!-- O zip de produção é regenerado pelo script `scripts/build-hostgator.sh`
     (vite build + .htaccess de fallback SPA + zip em public/). -->

## O que é

`public/appmeulugar-dist.zip` — o build de produção completo do frontend
(dist/) já com o `.htaccess` de fallback SPA dentro, pronto para subir no
`public_html` do cPanel da HostGator. Com o `.htaccess`, rotas abertas direto
na barra de endereço (`/descadastrar`, `/painel-corretor`, `/admin`, …) caem
no `index.html` e o React Router assume — resolve o 404 da HostGator.

## Como regenerar (opcional, a cada versão)

```bash
bash scripts/build-hostgator.sh
```

O script roda `vite build`, copia `public/.htaccess` para `dist/` e zipa o
resultado em `public/appmeulugar-dist.zip` (que fica baixável pelo navegador).

> **Importante**: o zip NÃO é gerado automaticamente pelo ambiente do projeto
> (o preview não executa scripts de shell). Ele só passa a existir quando o
> comando acima roda numa máquina com Node/npm (local ou CI). Sem isso, o
> arquivo `public/appmeulugar-dist.zip` não existe no repositório.

## Como subir no cPanel/HostGator

1. **Baixe o pacote**: no painel do projeto, abra o arquivo
   `public/appmeulugar-dist.zip` e baixe (ou acesse
   `https://<preview-url>/appmeulugar-dist.zip` no navegador).
2. **Entre no cPanel** → Gerenciador de Arquivos → `public_html`.
3. **Apague os arquivos antigos EXCETO o `.htaccess` atual** (se o
   `public_html` já tem um `.htaccess` que funciona, mantenha-o; o zip traz
   um novo que pode substituir — o conteúdo correto é o de
   `public/.htaccess` deste repositório). Não apague pastas de e-mail/
   webmail fora do `public_html`.
4. **Envie o zip** (Botão "Enviar"/Upload) e **extraia dentro de
   `public_html`** (clique direito → Extract). Os arquivos
   `index.html`, `assets/`, `.htaccess`, `favicon.ico`, `og-image.png` e
   `placeholder.svg` ficam na raiz de `public_html` — se a extração criar
   uma subpasta, mova o conteúdo dela para a raiz.
5. **Confirme que o `.htaccess` existe em `public_html/.htaccess`**
   (arquivos iniciados por ponto ficam ocultos: use "Configurações → Mostrar
   arquivos ocultos" no Gerenciador de Arquivos).
6. **Teste**: abra `https://www.appmeulugar.com.br/descadastrar` aberto
   direto — deve carregar a página do app (nada de 404), e
   `https://www.appmeulugar.com.br/admin` deve abrir o login do painel.

## Notas

- Cache: o `.htaccess` marca `index.html` como `no-cache` e os assets com
  hash (`assets/*`) como imutáveis — a nova versão aparece sem o usuário
  precisar limpar cache.
- O frontend fala com o backend PocketBase do Skip Cloud direto do navegador
  (URL configurada em `src/lib/pocketbase/client.ts`), então nada de backend
  precisa ser publicado na HostGator — só os arquivos estáticos.
