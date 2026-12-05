# Análise Nutricional — site estático

Site da nutricionista Erika Alvarenga (São Paulo e Sorocaba), refeito a partir de [analisenutricional.com.br](https://www.analisenutricional.com.br/). É HTML, CSS e um pouco de JavaScript, sem framework e sem WordPress. O resultado fica em `dist/` e está pronto para o Cloudflare Pages.

Este repositório não publica o site e não mexe em DNS.

## Estrutura

| Caminho | Função |
| --- | --- |
| `content/site.json` | Título, descrição e imagem Open Graph de cada página |
| `content/pages/` | Texto de cada URL |
| `src/layout.html` | Cabeçalho HTML, metas, JSON-LD e o botão de WhatsApp |
| `src/partials/` | Cabeçalho e rodapé visíveis |
| `src/css/site.css` | Estilo |
| `src/js/site.js` | Menu no celular, ampliação das imagens da imprensa e envio do formulário |
| `src/_redirects` e `src/_headers` | Regras copiadas para `dist/` |
| `assets/img` e `assets/fonts` | Imagens WebP/JPEG e as fontes |
| `assets/images.json` | Medidas usadas pelo build nas tags `srcset` |
| `functions/api/contato.js` | Função do Pages que recebe o formulário |
| `build.py` | Gera `dist/` |
| `docs/screenshots/` | Capturas de tela usadas na revisão |

As dez URLs, com barra no final, são:

`/`, `/erika-alvarenga-nutricionista/`, `/servicos/`, `/servicos/nutrihome/`, `/servicos/nutrioffice/`, `/servicos/nutricoaching/`, `/servicos/nutrisports/`, `/servicos/consultorio/`, `/imprensa/`, `/contato/`

## Como editar o conteúdo

1. Abra o HTML em `content/pages/`. O texto foi migrado do WordPress; a grafia original foi mantida de propósito (veja a lista mais abaixo).
2. Títulos e descrições ficam em `content/site.json`. Cada página precisa de um título e uma descrição próprios.
3. Telefones e e-mail usados no rodapé e na página de contato são os tokens `[[phone-sp]]`, `[[phone-so]]` e `[[email]]`, trocados pelo `build.py`. O link do WhatsApp é a constante `WHATSAPP` no mesmo arquivo. Hoje o botão usa o celular de São Paulo, `+55 11 99224-3247`. O número de Sorocaba continua na página de contato.
4. O menu (Perfil, Serviços e os cinco subserviços, Imprensa, Contato) também está no `build.py`, na lista `NAV`.
5. Rode `python3 build.py`.

Para ver no navegador:

```bash
python3 build.py
python3 -m http.server 4173 --directory dist
```

Abra `http://127.0.0.1:4173/`. O servidor Python não executa a função do formulário.

## Imagens e fontes

As fotos saíram da biblioteca do WordPress. Fotos viraram WebP com JPEG de reserva; ícones e o logotipo continuam com PNG por causa da transparência. O favicon antigo tinha 117 KB; o novo `favicon-32.png` tem menos de 1 KB.

As fontes são [Source Sans 3](assets/fonts/OFL-source-sans-3.txt) e [Condiment](assets/fonts/OFL-condiment.txt), em WOFF2, com `font-display: swap`. Condiment é a letra da frase “Simplifique sua vida”.

## Vídeo da imprensa

No topo de `/imprensa/` está a matéria da Globo (TEM Notícias 1ª Edição – Sorocaba/Jundiaí, novembro de 2026). O Globoplay responde com `X-Frame-Options: SAMEORIGIN`, então um iframe do player não abre em outro site. A página usa um card com a miniatura oficial e o link [globoplay.globo.com/v/15178870](https://globoplay.globo.com/v/15178870).

Logo abaixo, o arquivo enviado pela Erika (`Post 01.mp4`) está publicado em `assets/video/post-01.mp4`: H.264, cerca de 2,9 MB, com pôster WebP. O player tem controles, `playsinline` e `preload="none"`, sem reprodução automática.

## Publicar no Cloudflare Pages

O DNS do domínio já está na Cloudflare. Não troque o registro enquanto o site novo não estiver conferido: o WordPress continua no ar até essa troca.

Caminho com Git (GitHub ou GitLab, que é o que o Pages conecta hoje):

1. Envie este repositório para o GitHub ou o GitLab.
2. No painel da Cloudflare: Workers & Pages → Create → Pages → Connect to Git.
3. Build command: `python3 build.py`
4. Build output directory: `dist`
5. O diretório `functions/` fica na raiz do repositório. O Pages publica essas funções junto com o `dist/`. Não mova `functions/` para dentro de `dist/`.
6. Variáveis do formulário: veja a seção seguinte. Defina-as em Production (e em Preview, se quiser testar antes).

Caminho sem Git, a partir desta pasta:

```bash
npx wrangler pages deploy dist --project-name analise-nutricional
```

O Wrangler envia o `dist/` e, quando o comando roda na raiz do projeto, também envia `functions/`. Confira no painel se a rota `/api/contato` existe antes de apontar o domínio.

Para testar a função na máquina:

```bash
npx wrangler pages dev dist
```

## Apontar o domínio

Quando a prévia estiver boa:

1. No projeto Pages, abra Custom domains.
2. Adicione `www.analisenutricional.com.br` e `analisenutricional.com.br`.
3. A Cloudflare oferece criar ou atualizar o DNS, porque a zona já está na conta. Aceite só nesse momento. O `www` deve ir para o Pages. O endereço sem `www` pode redirecionar para o `www`: os links canônicos usam `https://www.analisenutricional.com.br/`.
4. SSL/TLS da zona: Full.

Os arquivos `dist/_redirects` e `dist/_headers` passam a valer assim que o Pages assume o domínio. Há redirecionamento 301 dos 37 anexos listados no `attachment-sitemap.xml` do Yoast (quatro da home e 33 da imprensa) e de `/feed` e `/feed/` para a home. O `sitemap.xml` lista só as dez páginas. O `robots.txt` aponta para esse sitemap.

O Universal Analytics `UA-9983612-46` foi removido. Há um comentário no `src/layout.html` para um GA4 futuro. Se descomentar, inclua `https://www.googletagmanager.com` e `https://www.google-analytics.com` em `script-src` e `connect-src` no `src/_headers`.

## Formulário

A página de contato envia `POST` para `/api/contato` com Nome, Email, Telefone e Mensagem. O campo `contato_extra` é um honeypot: se vier preenchido, a função finge que enviou e não manda e-mail.

Sem configuração, a função responde 503 e a página pede para usar WhatsApp ou e-mail. Escolha um dos dois modos e grave as variáveis no projeto Pages (Settings → Variables and Secrets). Não coloque chave nenhuma no Git.

**Resend**

| Variável | Valor |
| --- | --- |
| `RESEND_API_KEY` | Chave da API Resend |
| `CONTACT_FROM` | Remetente verificado, por exemplo `Análise Nutricional <contato@analisenutricional.com.br>` |
| `CONTACT_TO` | Opcional. Se faltar, o destino é `analisenutricional@gmail.com` |

O endereço em `CONTACT_FROM` precisa estar verificado na Resend. Isso pode exigir registros DNS da Resend na mesma zona; faça isso à parte da troca do site.

**Formspree**, se não houver Resend:

| Variável | Valor |
| --- | --- |
| `FORMSPREE_ENDPOINT` | `https://formspree.io/f/xxxxxxxx` |

A função encaminha o formulário para esse endpoint. O Resend tem prioridade quando `RESEND_API_KEY` e `CONTACT_FROM` existem.

## O que ficou de fora ou parece desatualizado

Não foram silenciosamente apresentados como canais atuais:

- **Skype** `analisenutricional`, que estava na página de contato.
- **Twitter** `twitter.com/nutrianalise` e o botão Follow `@NutriAnalise` do Nutrioffice. O widget de tweets do rodapé também saiu.
- **Instagram** `instagram.com/nutricionista`. É um endereço genérico, não um perfil identificável da Erika. O selo do Instagram no Consultório e o feed do rodapé (que já vinha vazio) saíram.
- **MSN**, citado só na frase de atendimento a dúvidas em Serviços. A frase original foi mantida, mas MSN não é mais um canal de atendimento.
- Facebook SDK e o feed quebrado do Instagram.

Ainda no ar, e vale confirmar com a Erika:

- **Facebook** `facebook.com/pages/Analise-Nutricional/239251272845014` continua como link na página de contato. É uma URL antiga de página e pode estar inativa.
- **LinkedIn** `https://br.linkedin.com/in/analisenutricional` continua. Era o único ícone social ativo no cabeçalho antigo.
- **Currículo.** A frase “Veja meu currículo completo aqui.” não tinha link no WordPress. Continua como texto, sem um destino inventado.
- **Sorocaba / Campolim.** O link do site antigo se chamava Campolim, mas o Google Maps abre Rua Francisca de Queiroz, 348, Vila Independência, Sorocaba — SP, 18040-325. O site novo mostra esse endereço do mapa. São Paulo é Rua Madre Cabrini, 77, Vila Mariana, 04020-000.
- **Nutrisports.** O texto do link diz “Revista Pilates”, mas a URL é uma matéria da Terra sobre aminoácido e corrida de rua. Os dois foram mantidos como estavam.
- **Grafia original** preservada de propósito: “coorporativo”, “suplementarão”, “feira libre”, “idéia”, “vai ate você”, “Runnning”, “NutrutionCoach”, “Nutricao”, “Embate na Implantações de Ciclovias”.
- A frase de Serviços ainda oferece dúvidas por telefone, e-mail, Skype, MSN ou SMS, com nutrifoto. Skype e MSN estão obsoletos; o restante da frase é o texto publicado.

Créditos antigos de rodapé (Dual Design e FAPNET) não foram para o site novo.
