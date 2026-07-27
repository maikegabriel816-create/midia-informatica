# Midia Informática — site estático seguro

Site institucional/catálogo da Midia Informática, focado em produtos do estoque da loja física e assistência técnica em Campos Borges/RS.

## Estrutura

- `index.html`: página principal.
- `assets/css/styles.css`: visual preto/laranja.
- `assets/js/config.js`: configurações públicas do site.
- `assets/js/catalog.js`: carrega e renderiza produtos com segurança usando `textContent`.
- `data/products.json`: catálogo público de produtos/categorias.
- `_headers`: headers de segurança para Netlify/Cloudflare Pages e hospedagens compatíveis.
- `robots.txt` e `sitemap.xml`: arquivos básicos de SEO.
- `../tests/validate-site.mjs`: validações locais do projeto.

## Como atualizar produtos

Edite apenas o arquivo:

`site/data/products.json`

Pode adicionar categorias ou itens seguindo este modelo:

```json
{
  "name": "Nome público do produto",
  "shortDescription": "Descrição simples para o cliente.",
  "badge": "Categoria curta",
  "availability": "Consultar disponibilidade"
}
```

Não coloque neste arquivo:

- preço de custo
- margem de lucro
- fornecedor
- estoque exato
- dados de clientes
- documentos da empresa
- senhas, tokens ou chaves

## WhatsApp

Quando o número estiver definido, edite:

`site/assets/js/config.js`

Troque:

```js
whatsappNumber: '',
```

por algo como:

```js
whatsappNumber: '5554999999999',
```

Use DDI + DDD + número, somente números.

## Rodar localmente

Abra o arquivo `site/index.html` no navegador ou use um servidor local:

```bash
cd site
python -m http.server 4173
```

Depois acesse:

`http://localhost:4173`

## Validar

```bash
node tests/validate-site.mjs
```

## Segurança desta versão

Esta versão não tem backend, banco de dados, login, painel administrativo público nem formulário salvando dados. Isso reduz a superfície de ataque e evita vazamento de dados de clientes porque o site não coleta dados de clientes.

O catálogo é público e deve conter apenas informações que podem aparecer para qualquer visitante.
