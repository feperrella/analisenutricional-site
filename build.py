#!/usr/bin/env python3
"""Gera o site estático em dist/ a partir de content/ e src/."""

from __future__ import annotations

import html
import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
CONTENT = ROOT / "content"
SRC = ROOT / "src"
ORIGIN = "https://www.analisenutricional.com.br"

WHATSAPP = (
    "https://wa.me/5511992243247"
    "?text=Ol%C3%A1%2C%20Erika!%20Vim%20pelo%20site%20e%20gostaria%20de%20conversar"
    "%20sobre%20acompanhamento%20nutricional."
)

# URL do formulário no Formspree, no formato https://formspree.io/f/xxxxxxxx.
# Deixe vazio até Fernando criar o formulário. O site publica mesmo assim:
# o envio fica desligado e a página de contato indica WhatsApp e e-mail.
FORMSPREE_ENDPOINT = ""

NAV = [
    {"href": "/erika-alvarenga-nutricionista/", "label": "Perfil"},
    {
        "href": "/servicos/",
        "label": "Serviços",
        "children": [
            {"href": "/servicos/", "label": "Todos os serviços"},
            {"href": "/servicos/nutrihome/", "label": "Nutrihome"},
            {"href": "/servicos/nutrioffice/", "label": "Nutrioffice"},
            {"href": "/servicos/nutricoaching/", "label": "Nutricoaching"},
            {"href": "/servicos/nutrisports/", "label": "Nutrisports"},
            {"href": "/servicos/consultorio/", "label": "Consultório"},
        ],
    },
    {"href": "/imprensa/", "label": "Imprensa"},
    {"href": "/contato/", "label": "Contato"},
]

SERVICES = NAV[1]["children"]

TOKEN_RE = re.compile(r"\[\[(img|src|service-nav)([^\]]*)\]\]")
ATTR_RE = re.compile(r'([a-zA-Z_]+)="([^"]*)"')


def load_images() -> dict:
    return json.loads((ROOT / "assets" / "images.json").read_text(encoding="utf-8"))


IMAGES = load_images()


def largest(spec: dict) -> dict:
    return spec["variants"][-1]


def fallback_url(variant: dict) -> str | None:
    return variant.get("jpg") or variant.get("png")


def render_img(attrs: dict) -> str:
    image_id = attrs.get("id")
    if image_id not in IMAGES:
        raise SystemExit(f"Imagem desconhecida: {image_id}")
    spec = IMAGES[image_id]
    variants = spec["variants"]
    big = largest(spec)
    alt = attrs.get("alt", "")
    sizes = attrs.get("sizes", "(max-width: 720px) 100vw, 640px")
    loading = attrs.get("loading") or ("eager" if attrs.get("priority") == "high" else "lazy")
    css_class = attrs.get("class", "")
    webp_srcset = ", ".join(f"{v['webp']} {v['w']}w" for v in variants if v.get("webp"))
    jpg_srcset = ", ".join(
        f"{fallback_url(v)} {v['w']}w" for v in variants if fallback_url(v)
    )
    src = fallback_url(big) or big.get("webp")
    extra = ""
    if attrs.get("priority") == "high":
        extra += ' fetchpriority="high"'
    class_attr = f' class="{html.escape(css_class)}"' if css_class else ""
    srcset_attr = f' srcset="{html.escape(jpg_srcset)}"' if jpg_srcset else ""
    return (
        "<picture>"
        f'<source type="image/webp" srcset="{html.escape(webp_srcset)}" sizes="{html.escape(sizes)}">'
        f'<img src="{html.escape(src)}" {srcset_attr} sizes="{html.escape(sizes)}" '
        f'width="{big["w"]}" height="{big["h"]}" alt="{html.escape(alt)}" '
        f'loading="{loading}" decoding="async"{extra}{class_attr}>'
        "</picture>"
    )


def render_src(attrs: dict) -> str:
    image_id = attrs.get("id")
    if image_id not in IMAGES:
        raise SystemExit(f"Imagem desconhecida: {image_id}")
    big = largest(IMAGES[image_id])
    return big.get("webp") or fallback_url(big) or ""


def service_nav(current: str) -> str:
    links = []
    for item in SERVICES:
        current_attr = ' aria-current="page"' if item["href"] == current else ""
        links.append(
            f'<a href="{item["href"]}"{current_attr}>{html.escape(item["label"])}</a>'
        )
    return f'<nav class="subnav" aria-label="Serviços">{"".join(links)}</nav>'


def formspree_endpoint() -> str:
    value = FORMSPREE_ENDPOINT.strip()
    if not value or "xxxxxxxx" in value:
        return ""
    if not value.startswith("https://formspree.io/"):
        raise SystemExit("FORMSPREE_ENDPOINT precisa começar com https://formspree.io/")
    return value


def expand(source: str, current: str) -> str:
    def repl(match: re.Match) -> str:
        kind = match.group(1)
        attrs = dict(ATTR_RE.findall(match.group(2)))
        if kind == "img":
            return render_img(attrs)
        if kind == "src":
            return render_src(attrs)
        if kind == "service-nav":
            return service_nav(current)
        return match.group(0)

    text = TOKEN_RE.sub(repl, source)
    endpoint = formspree_endpoint()
    replacements = {
        "[[phone-sp]]": '<a href="tel:+5511992243247">+55 11 99224-3247</a>',
        "[[phone-so]]": '<a href="tel:+5515991540407">+55 15 99154-0407</a>',
        "[[email]]": '<a href="mailto:analisenutricional@gmail.com">analisenutricional@gmail.com</a>',
        "[[whatsapp]]": WHATSAPP,
        "[[year]]": "2026",
        "[[form-action]]": endpoint or "/contato/",
        "[[form-endpoint]]": endpoint,
    }
    for key, value in replacements.items():
        text = text.replace(key, value)
    if "[[" in text:
        raise SystemExit(f"Token não resolvido na página {current}: {text[text.find('[['):text.find('[[')+80]}")
    return text


def nav_html(current: str) -> str:
    items = []
    for item in NAV:
        children = item.get("children")
        exact = item["href"] == current
        in_section = current.startswith("/servicos/") and item["href"] == "/servicos/"
        current_attr = ' aria-current="page"' if exact else ""
        active = " is-active" if exact or in_section else ""
        if children:
            sub = []
            for child in children:
                child_current = ' aria-current="page"' if child["href"] == current else ""
                sub.append(
                    f'<li><a href="{child["href"]}"{child_current}>{html.escape(child["label"])}</a></li>'
                )
            items.append(
                f'<li class="has-sub{active}">'
                f'<a href="{item["href"]}"{current_attr} aria-haspopup="true">{html.escape(item["label"])}</a>'
                f'<ul class="submenu">{"".join(sub)}</ul></li>'
            )
        else:
            class_attr = f' class="{active.strip()}"' if active.strip() else ""
            items.append(
                f"<li{class_attr}><a href=\"{item['href']}\"{current_attr}>{html.escape(item['label'])}</a></li>"
            )
    return f'<nav id="site-nav" class="site-nav" aria-label="Principal"><ul>{"".join(items)}</ul></nav>'


def json_ld() -> str:
    graph = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Nutritionist",
                "@id": f"{ORIGIN}/#consultorio",
                "name": "Análise Nutricional por Erika Alvarenga",
                "url": f"{ORIGIN}/",
                "image": f"{ORIGIN}/assets/img/logo.png",
                "email": "analisenutricional@gmail.com",
                "telephone": ["+55-11-99224-3247", "+55-15-99154-0407"],
                "currenciesAccepted": "BRL",
                "address": [
                    {
                        "@type": "PostalAddress",
                        "streetAddress": "Rua Madre Cabrini, 77",
                        "addressLocality": "São Paulo",
                        "addressRegion": "SP",
                        "postalCode": "04020-000",
                        "addressCountry": "BR",
                    },
                    {
                        "@type": "PostalAddress",
                        "streetAddress": "Rua Francisca de Queiroz, 348",
                        "addressLocality": "Sorocaba",
                        "addressRegion": "SP",
                        "postalCode": "18040-325",
                        "addressCountry": "BR",
                    },
                ],
                "areaServed": ["São Paulo", "Sorocaba"],
                "sameAs": ["https://br.linkedin.com/in/analisenutricional"],
                "founder": {"@id": f"{ORIGIN}/erika-alvarenga-nutricionista/#erika"},
            },
            {
                "@type": "Person",
                "@id": f"{ORIGIN}/erika-alvarenga-nutricionista/#erika",
                "name": "Erika Alvarenga",
                "jobTitle": "Nutricionista",
                "url": f"{ORIGIN}/erika-alvarenga-nutricionista/",
                "email": "analisenutricional@gmail.com",
                "telephone": ["+55-11-99224-3247", "+55-15-99154-0407"],
                "workLocation": {"@id": f"{ORIGIN}/#consultorio"},
                "alumniOf": [
                    {"@type": "CollegeOrUniversity", "name": "Centro Universitário São Camilo"},
                    {"@type": "CollegeOrUniversity", "name": "Universidade de São Paulo"},
                ],
                "knowsAbout": ["Nutrição", "Fisiologia do exercício", "Saúde da mulher"],
            },
        ],
    }
    payload = json.dumps(graph, ensure_ascii=False).replace("<", "\\u003c")
    return payload


def page_url(path: str) -> str:
    if path == "/":
        return f"{ORIGIN}/"
    return f"{ORIGIN}{path}"


def render_page(page: dict, layout: str) -> str:
    source = (CONTENT / "pages" / page["source"]).read_text(encoding="utf-8")
    body = expand(source, page["path"])
    og_id = page.get("og", "istoe-2022")
    og = largest(IMAGES[og_id])
    og_file = fallback_url(og) or og["webp"]
    canonical = page_url(page["path"])
    header = expand(
        (SRC / "partials" / "header.html").read_text(encoding="utf-8").replace("[[nav]]", nav_html(page["path"])),
        page["path"],
    )
    footer = expand((SRC / "partials" / "footer.html").read_text(encoding="utf-8"), page["path"])
    html_out = layout
    replacements = {
        "{{title}}": html.escape(page["title"]),
        "{{description}}": html.escape(page["description"]),
        "{{canonical}}": html.escape(canonical),
        "{{og_image}}": html.escape(f"{ORIGIN}{og_file}"),
        "{{og_width}}": str(og["w"]),
        "{{og_height}}": str(og["h"]),
        "{{jsonld}}": json_ld(),
        "{{header}}": header,
        "{{footer}}": footer,
            "{{content}}": body,
        "{{robots}}": page.get("robots", "index,follow"),
        "{{whatsapp}}": html.escape(WHATSAPP),
    }
    for key, value in replacements.items():
        html_out = html_out.replace(key, value)
    if "{{" in html_out:
        raise SystemExit("Placeholder de layout não resolvido")
    return html_out


def write_sitemap(pages: list[dict]) -> None:
    urls = []
    for page in pages:
        urls.append(
            "  <url>\n"
            f"    <loc>{page_url(page['path'])}</loc>\n"
            "    <lastmod>2026-12-05</lastmod>\n"
            "  </url>"
        )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(urls)
        + "\n</urlset>\n"
    )
    (DIST / "sitemap.xml").write_text(xml, encoding="utf-8")
    (DIST / "robots.txt").write_text(
        "User-agent: *\nAllow: /\n\nSitemap: https://www.analisenutricional.com.br/sitemap.xml\n",
        encoding="utf-8",
    )


REDIRECT_PAGE = """<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<link rel="canonical" href="{canonical}">
<meta http-equiv="refresh" content="0; url={url}">
<title>Página movida</title>
</head>
<body>
<p>Esta página mudou de endereço. <a href="{url}">Continuar</a>.</p>
</body>
</html>
"""


def write_redirect_fallbacks(pages: list[dict]) -> int:
    """Páginas mínimas para hosts que ignoram _redirects."""
    published = {page["path"].rstrip("/") or "/" for page in pages}
    count = 0
    for raw in (SRC / "_redirects").read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split()
        if len(parts) != 3 or parts[2] != "301":
            raise SystemExit(f"Regra de redirect inesperada: {raw}")
        source, target = parts[0], parts[1]
        if not source.startswith("/") or not target.startswith("/"):
            raise SystemExit(f"Redirect precisa de caminho absoluto: {source} {target}")
        bare = source.rstrip("/") or "/"
        if bare in published:
            raise SystemExit(f"Redirect colide com página real: {source}")
        rel = source.strip("/")
        dest = DIST / rel / "index.html" if source.endswith("/") else DIST / f"{rel}.html"
        if dest.exists():
            raise SystemExit(f"Fallback sobrescreveria {dest}")
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(
            REDIRECT_PAGE.format(
                canonical=html.escape(page_url(target), quote=True),
                url=html.escape(target, quote=True),
            ),
            encoding="utf-8",
        )
        count += 1
    if count == 0:
        raise SystemExit("Nenhum redirect em src/_redirects")
    return count


def copy_assets() -> None:
    for folder in ("img", "fonts", "video"):
        source = ROOT / "assets" / folder
        if not source.exists():
            continue
        target = DIST / "assets" / folder
        shutil.copytree(source, target)
    shutil.copytree(SRC / "css", DIST / "assets" / "css")
    shutil.copytree(SRC / "js", DIST / "assets" / "js")
    shutil.copyfile(SRC / "_headers", DIST / "_headers")
    shutil.copyfile(SRC / "_redirects", DIST / "_redirects")


def main() -> None:
    pages = json.loads((CONTENT / "site.json").read_text(encoding="utf-8"))["pages"]
    if len(pages) != 10:
        raise SystemExit(f"Esperadas 10 páginas, encontradas {len(pages)}")
    layout = (SRC / "layout.html").read_text(encoding="utf-8")
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()
    copy_assets()
    for page in pages:
        rendered = render_page(page, layout)
        if page["path"] == "/":
            dest = DIST / "index.html"
        else:
            dest = DIST / page["path"].strip("/") / "index.html"
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(rendered, encoding="utf-8")
        print("page", page["path"])
    missing = render_page(
        {
            "path": "/404/",
            "source": "404.html",
            "title": "Página não encontrada | Erika Alvarenga",
            "description": "Essa página não existe no site de Erika Alvarenga.",
            "og": "istoe-2022",
            "robots": "noindex,follow",
        },
        layout,
    )
    # 404 is not a public URL we advertise; keep it out of the sitemap.
    (DIST / "404.html").write_text(missing, encoding="utf-8")
    write_sitemap(pages)
    fallbacks = write_redirect_fallbacks(pages)
    print("redirect fallbacks", fallbacks)
    print("ok", DIST)


if __name__ == "__main__":
    main()
