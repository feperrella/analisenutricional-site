# Análise Nutricional — site estático

Site da nutricionista Erika Alvarenga (São Paulo e Sorocaba), refeito a partir de [analisenutricional.com.br](https://www.analisenutricional.com.br/). É HTML, CSS e um pouco de JavaScript, sem framework e sem WordPress. O resultado fica em `dist/` e está pronto para a UQBITZ em runtime estático.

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
| `src/_redirects` e `src/_headers` | Copiados para `dist/`. O build também gera uma página HTML de reserva para cada URL de `_redirects` |
| `assets/img` e `assets/fonts` | Imagens WebP/JPEG e as fontes |
| `assets/images.json` | Medidas usadas pelo build nas tags `srcset` |
| `build.py` | Gera `dist/`. A constante `FORMSPREE_ENDPOINT` é o endereço do formulário |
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

Abra `http://127.0.0.1:4173/`. Esse servidor não aplica `_redirects` nem `_headers`. As URLs antigas de anexo abrem a página HTML de reserva. O formulário só envia de verdade depois que `FORMSPREE_ENDPOINT` no `build.py` tiver a URL do Formspree.

## Imagens e fontes

As fotos saíram da biblioteca do WordPress. Fotos viraram WebP com JPEG de reserva; ícones e o logotipo continuam com PNG por causa da transparência. O favicon antigo tinha 117 KB; o novo `favicon-32.png` tem menos de 1 KB.

As fontes são [Source Sans 3](assets/fonts/OFL-source-sans-3.txt) e [Condiment](assets/fonts/OFL-condiment.txt), em WOFF2, com `font-display: swap`. Condiment é a letra da frase “Simplifique sua vida”.

## Vídeo da imprensa

No topo de `/imprensa/` está a matéria da Globo (TEM Notícias 1ª Edição – Sorocaba/Jundiaí, novembro de 2026). O Globoplay responde com `X-Frame-Options: SAMEORIGIN`, então um iframe do player não abre em outro site. A página usa um card com a miniatura oficial e o link [globoplay.globo.com/v/15178870](https://globoplay.globo.com/v/15178870).

Logo abaixo, o arquivo enviado pela Erika (`Post 01.mp4`) está publicado em `assets/video/post-01.mp4`: H.264, cerca de 2,9 MB, com pôster WebP. O player tem controles, `playsinline` e `preload="none"`, sem reprodução automática.

## Publicar na UQBITZ

A UQBITZ deve servir este projeto como site estático. Não há função de servidor: o antigo `functions/api/contato.js` (Cloudflare Pages) foi removido, porque esse runtime não executa Pages Functions e o formulário agora sai direto do navegador para o Formspree.

No projeto estático da UQBITZ:

1. Comando de build: `python3 build.py`
2. Diretório publicado: `dist`
3. Não cadastre variável de ambiente para o formulário. O único lugar do endpoint é `FORMSPREE_ENDPOINT` no `build.py`.

O painel também aceita deploy por Git ou pela CLI (`uqbitz deploy`). Este repositório não faz esse passo e não mexe no DNS. Aponte `www.analisenutricional.com.br` só quando a prévia estiver conferida. Os links canônicos usam `https://www.analisenutricional.com.br/`.

`dist/_redirects` e `dist/_headers` continuam no pacote para um host que leia esse formato. A UQBITZ pode ignorar os dois. Cada URL da lista abaixo também existe em `dist/` como uma página HTML mínima, com `link rel="canonical"` e `<meta http-equiv="refresh" content="0; url=...">`, mais um link visível. O `sitemap.xml` lista só as dez páginas. O `robots.txt` aponta para esse sitemap. Essas páginas de reserva levam `noindex`.

O Universal Analytics `UA-9983612-46` foi removido. Há um comentário no `src/layout.html` para um GA4 futuro. Se descomentar, inclua `https://www.googletagmanager.com` e `https://www.google-analytics.com` em `script-src` e `connect-src` no `src/_headers`. O mesmo arquivo já libera `https://formspree.io` em `connect-src` e `form-action`, para o caso de o host aplicar o `_headers`.

### Redirecionamentos 301

São 76 caminhos (38 pares, com e sem barra no final): os 37 anexos do `attachment-sitemap.xml` do Yoast e o feed do WordPress. A fonte editável é `src/_redirects`. O formato abaixo não depende de host: o caminho antigo vai para o destino.

Para a home (`/`):

- `/feed` e `/feed/`
- `/home/correndo` e `/home/correndo/`
- `/home/frutas` e `/home/frutas/`
- `/home/lousa` e `/home/lousa/`
- `/home/ovos` e `/home/ovos/`

Para a imprensa (`/imprensa/`):

- `/imprensa/revista-witch-maio-2005-capa` e `/imprensa/revista-witch-maio-2005-capa/`
- `/imprensa/revista-witch-maio-2005` e `/imprensa/revista-witch-maio-2005/`
- `/imprensa/revista-uma-novembro-2006-capa` e `/imprensa/revista-uma-novembro-2006-capa/`
- `/imprensa/revista-uma-novembro-2006` e `/imprensa/revista-uma-novembro-2006/`
- `/imprensa/revista-running-novembro-2007` e `/imprensa/revista-running-novembro-2007/`
- `/imprensa/revista-v02-fevereiro-2008-capa` e `/imprensa/revista-v02-fevereiro-2008-capa/`
- `/imprensa/revista-v02-fevereiro-2008` e `/imprensa/revista-v02-fevereiro-2008/`
- `/imprensa/revista-sabor-e-vida-diabeticos-marco-2008-capa` e `/imprensa/revista-sabor-e-vida-diabeticos-marco-2008-capa/`
- `/imprensa/revista-sabor-e-vida-diabeticos-marco-2008` e `/imprensa/revista-sabor-e-vida-diabeticos-marco-2008/`
- `/imprensa/10685228_10152721280037733_46988646_n` e `/imprensa/10685228_10152721280037733_46988646_n/`
- `/imprensa/10668177_10152721280097733_906084399_n` e `/imprensa/10668177_10152721280097733_906084399_n/`
- `/imprensa/10699329_10152721280142733_1487931710_n` e `/imprensa/10699329_10152721280142733_1487931710_n/`
- `/imprensa/1977121_661059110680775_7956806892279306735_n` e `/imprensa/1977121_661059110680775_7956806892279306735_n/`
- `/imprensa/10360409_661058964014123_7070172079711146299_n` e `/imprensa/10360409_661058964014123_7070172079711146299_n/`
- `/imprensa/10644557_658528257600527_8081535423314796357_n` e `/imprensa/10644557_658528257600527_8081535423314796357_n/`
- `/imprensa/attachment/1` e `/imprensa/attachment/1/`
- `/imprensa/attachment/2` e `/imprensa/attachment/2/`
- `/imprensa/attachment/3` e `/imprensa/attachment/3/`
- `/imprensa/544930_658261477627205_4617778264236802178_n` e `/imprensa/544930_658261477627205_4617778264236802178_n/`
- `/imprensa/544930_658261477627205_4617778264236802178_n-2` e `/imprensa/544930_658261477627205_4617778264236802178_n-2/`
- `/imprensa/attachment/4` e `/imprensa/attachment/4/`
- `/imprensa/10945549_716000165186669_2042883935854838584_n` e `/imprensa/10945549_716000165186669_2042883935854838584_n/`
- `/imprensa/10410529_716000188520000_5684497793337468467_n` e `/imprensa/10410529_716000188520000_5684497793337468467_n/`
- `/imprensa/photogrid_1429730473094` e `/imprensa/photogrid_1429730473094/`
- `/imprensa/1-2` e `/imprensa/1-2/`
- `/imprensa/2-2` e `/imprensa/2-2/`
- `/imprensa/1-2-2` e `/imprensa/1-2-2/`
- `/imprensa/2-2-2` e `/imprensa/2-2-2/`
- `/imprensa/1-4` e `/imprensa/1-4/`
- `/imprensa/2-4` e `/imprensa/2-4/`
- `/imprensa/screencapture-istoe-br-5-metas-de-saude-para-voce-incluir-na-sua-lista-de-resolucoes-de-ano-novo-2022-10-10-16_33_17` e `/imprensa/screencapture-istoe-br-5-metas-de-saude-para-voce-incluir-na-sua-lista-de-resolucoes-de-ano-novo-2022-10-10-16_33_17/`
- `/imprensa/screencapture-istoe-br-5-metas-de-saude-para-voce-incluir-na-sua-lista-de-resolucoes-de-ano-novo-2022-10-10-16_33_17-2` e `/imprensa/screencapture-istoe-br-5-metas-de-saude-para-voce-incluir-na-sua-lista-de-resolucoes-de-ano-novo-2022-10-10-16_33_17-2/`
- `/imprensa/2022-pexels` e `/imprensa/2022-pexels/`

## Formulário

A página de contato pede Nome, Email, Telefone e Mensagem e envia `POST` direto do navegador para o Formspree. Não há backend.

Fernando cria o formulário em [formspree.io](https://formspree.io) e cola a URL (`https://formspree.io/f/xxxxxxxx`) em `FORMSPREE_ENDPOINT`, no topo do `build.py`. É o único lugar. Depois é rodar `python3 build.py` de novo. Enquanto o valor estiver vazio, ou ainda for o marcador `xxxxxxxx`, o botão não envia a mensagem a lugar nenhum e a página mostra o caminho de WhatsApp e e-mail.

O campo `_gotcha` continua fora da tela. É o honeypot do Formspree: se vier preenchido, o JavaScript finge que enviou e não faz o `POST`. Sem JavaScript, o Formspree descarta esse envio sozinho. O nome antigo, `contato_extra`, saiu porque o Formspree só ignora o campo chamado `_gotcha`.

Com JavaScript, o envio usa `fetch` e `Accept: application/json`. Se a rede falhar, o Formspree recusar ou o endpoint ainda não existir, o texto ao lado do botão passa a ser: “Não foi possível enviar agora”, com links para o WhatsApp e para `analisenutricional@gmail.com`. Sem JavaScript, o formulário faz o `POST` nativo para a mesma URL (quando ela já está configurada) e um aviso `<noscript>` aponta para os mesmos dois canais.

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
