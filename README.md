# Controle de Despesas (Expense Control)

Um aplicativo web simples para controle de finanças pessoais (receitas e despesas), feito com HTML, CSS e JavaScript puro. Os lançamentos ficam salvos na sua conta no Supabase, e o app pode ser instalado no celular ou no computador como um aplicativo comum.

**👉 Acesse o app: https://expense-control-nu.vercel.app**

## 📲 Como instalar

O app é um **PWA**: não precisa de loja de aplicativos. Depois de instalado, ele abre em janela própria, com ícone na tela inicial ou na área de trabalho.

**Android (Chrome)**
1. Abra https://expense-control-nu.vercel.app no Chrome.
2. Toque no botão **⬇ Instalar** no topo da tela. Se ele não aparecer, abra o menu **⋮** e toque em **Instalar app** (ou **Adicionar à tela inicial**).
3. Confirme. O ícone **Despesas** aparece na tela inicial.

**iPhone / iPad (Safari)**
1. Abra https://expense-control-nu.vercel.app no **Safari**. No iPhone, só o Safari permite instalar.
2. Toque em **Compartilhar** (o quadrado com a seta para cima ⬆).
3. Toque em **Adicionar à Tela de Início** e depois em **Adicionar**.

**Computador (Chrome ou Edge)**
1. Abra https://expense-control-nu.vercel.app.
2. Clique no botão **⬇ Instalar app** no topo da página, ou no ícone de instalar no canto direito da barra de endereço.
3. Confirme. O app ganha atalho na área de trabalho e no menu iniciar.

> Se o app mostrar uma versão antiga ou a mensagem "Não foi possível conectar ao Supabase", recarregue a página uma ou duas vezes para ele baixar a versão nova.

## 🚀 Funcionalidades

- **Login e sincronização**: crie uma conta com e-mail e senha; seus lançamentos ficam no Supabase e aparecem em qualquer aparelho em que você entrar.
- **Adicionar transações**: nome, tipo (receita ou despesa), valor, categoria, forma de pagamento, parcelas e data.
- **Resumo do mês**: saldo, total de receitas e de despesas do mês escolhido.
- **Onde está o gargalo**: gastos por categoria, maiores estabelecimentos, compras pequenas e parcelas do mês.
- **Backup e importação**: exporte em CSV ou JSON e importe de arquivos CSV/JSON.
- **Tema claro e escuro**.
- **Instalável (PWA)**: manifesto (`manifest.webmanifest`) e service worker (`sw.js`) para instalar o app e abrir a interface mesmo sem internet.

## 🛠️ Tecnologias Utilizadas

- **HTML5**: Estruturação semântica.
- **CSS3**: Estilização e layout da interface de usuário.
- **JavaScript (Vanilla JS / ES6+)**: Lógica da aplicação e manipulação do DOM.
- **Supabase**: Login (Auth) e banco de dados Postgres com Row Level Security.
- **Service Workers & Web Manifest**: Para recursos PWA e cache.

## 📁 Estrutura de Arquivos

- `index.html`: Ponto de entrada da aplicação contendo a marcação HTML.
- `style.css`: Estilos visuais da página.
- `script.js`: Toda a lógica principal, formatação monetária e controle de eventos.
- `index.js` e `sw.js`: Configurações de registro do Service Worker para o comportamento PWA e funcionamento offline.
- `manifest.webmanifest` e `icons/`: Manifesto e ícones para instalação do aplicativo.
- `config.js`: URL e chave pública do projeto Supabase.
- `supabase/schema.sql`: Tabela e políticas de segurança do banco.

## ⚙️ Como Executar o Projeto

Por se tratar de um projeto de páginas estáticas e JavaScript puro, não é necessário rodar ferramentas de build ou instalação de pacotes (como npm).

1. **Clone ou faça o download** deste repositório:
   ```bash
   git clone <url-do-repositorio>
   cd expense-control
   ```

2. **Para rodar a aplicação localmente**, você tem duas opções:
   - Abrir o arquivo `index.html` diretamente no navegador (o login funciona, mas a instalação como app não).
   - **(Recomendado)** Utilizar uma extensão como o *Live Server* do VSCode ou um servidor local estático simples (ex: `npx http-server` ou `python -m http.server`) para que os recursos do PWA (Service Workers) funcionem perfeitamente.

3. Entre com sua conta (veja a seção do Supabase abaixo) e comece a lançar receitas e despesas.

## Supabase (login e sincronização)

1. Crie um projeto no Supabase.
2. No **SQL Editor**, execute todo o conteúdo de `supabase/schema.sql`.
3. Em **Authentication > URL Configuration**, configure:
   - **Site URL:** `https://expense-control-nu.vercel.app`
   - **Redirect URL:** `https://expense-control-nu.vercel.app/**`
4. A URL do projeto e a **publishable key** ficam em `config.js`. Essa chave é pública; a proteção dos dados vem das políticas de Row Level Security criadas pelo SQL.
5. Nunca coloque a **secret key** (`sb_secret_...`), a antiga `service_role` ou a senha do banco no código do site.

Depois do login, o site oferece importar os lançamentos antigos guardados no `localStorage` do navegador, sem apagar esse backup local.
