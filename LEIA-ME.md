# Site da Universal Logística

Site estático feito a partir da apresentação v2, com calculadora de perda e formulário ligado ao CRM.

## Páginas
- `index.html`: lojas e varejo (entrega para o consumidor).
- `fornecedores.html`: fornecedores, distribuidoras e atacados (entrega para empresas). Mesma calculadora, textos B2B; o lead chega no CRM com a marca "[Página fornecedores/B2B]" na nota.
  Só mostra o que está em PRODUTO.md (nada de janela de horário, peso em kg, assinatura ou cobrança na entrega).

## Arquivos
- `index.html` · `estilo.css` · `app.js` · `privacidade.html` · `img/` (telas em JPEG, ~1 MB no total)
- `config.js` · URL do Supabase `universal-growth` + chave **pública**. Gerado por `gerar-config.mjs`
  (na pasta `Equipe ia`: `node --env-file=.env ../site/gerar-config.mjs`). Nunca coloque a chave secreta aqui.

## Antes de publicar
1. Aplicar a migration `Equipe ia/supabase/migrations/20261209100000_fase2_ligacao_site.sql` no
   universal-growth (cria `cadastro_site`, a única função que o visitante consegue chamar).
2. Testar o formulário uma vez: o lead aparece na Mesa em **Respondeu**, com origem `site`.

## Publicar
- GitHub Pages: repositório com o conteúdo desta pasta → Settings → Pages → branch `main`, pasta raiz.
- Domínio próprio (.com.br, Registro.br): apontar o DNS para o GitHub Pages e adicionar o arquivo `CNAME`.
- Depois do domínio: criar `sitemap.xml` e cadastrar no Google Search Console; criar o perfil no
  Google Meu Negócio com o link do site.

## Regra de uso nas mensagens
O link do site vai a partir da **2ª mensagem**, nunca na primeira abordagem fria.
