#!/usr/bin/env python3
"""Builds Acreline's site from src/ into the repo root, which GitHub Pages serves from main.

    python3 -m venv .venv && .venv/bin/pip install markdown pillow
    .venv/bin/python src/build.py && python3 src/check.py

Pages: the home page (src/pages/home.html), support, privacy and terms (src/pages/*.body.html) and the guides
(src/pages/guides/*.md, each with a Markdown copy next to its page). Also written: 404.html, sitemap.xml, robots.txt,
llms.txt and llms-full.txt for AI tools, the icons and the social card img/og.png.

Images (README.md says where each goes): the app icon is src/art/icon-1024.png (made with ChatGPT; sips makes the
smaller sizes, so the build needs macOS). App screenshots go in src/art/shots/ with a shots.json that gives each one's
caption and alt text; with no shots.json the home page has no gallery and still reads complete. Set APP_ID once the
App Store record exists: until then the pages say "Coming soon to the App Store" instead of linking to it.
Change UPDATED when a page's facts are rechecked.
"""
import html
import json
import re
import subprocess
from datetime import date
from pathlib import Path

import markdown
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PAGES = ROOT / "src" / "pages"
ART = ROOT / "src" / "art"
from site_config import *   # everything about the app: names, prices, facts, wording (src/site_config.py)


def parse(path):
    _, head, body = path.read_text().split("---\n", 2)
    meta = dict(line.split(": ", 1) for line in head.strip().splitlines())
    meta["slug"] = path.stem
    meta["related"] = [s.strip() for s in meta.get("related", "").split(",") if s.strip()]
    meta["body"] = body.strip()
    # A guide written or rechecked after the rest carries its own date ("updated: YYYY-MM-DD").
    meta["updated"] = meta.get("updated", UPDATED)
    meta["updated_long"] = date.fromisoformat(meta["updated"]).strftime("%B %-d, %Y")
    faq_block = re.search(r"## Frequently asked questions\n(.*?)(?=\n## |\Z)", body, re.S)
    meta["faqs"] = re.findall(r"### (.+?)\n\n(.+?)(?=\n\n###|\Z)", faq_block.group(1).strip(), re.S) if faq_block else []
    source_block = re.search(r"## Sources\n(.*)", body, re.S)
    meta["sources"] = re.findall(r"- \[(.+?)\]\((.+?)\)", source_block.group(1)) if source_block else []
    return meta


def render(text):
    md = markdown.Markdown(extensions=["tables", "sane_lists", "toc"], extension_configs={"toc": {"toc_depth": "2"}})
    out = md.convert(text).replace("<table>", '<div class="table-wrap"><table>').replace("</table>", "</table></div>")
    return out, [(t["id"], t["name"]) for t in md.toc_tokens]


def plain(text):
    text = re.sub(r"\[(.+?)\]\(.+?\)", r"\1", text)
    text = re.sub(r"<[^>]+>", "", text)
    return html.unescape(text).strip()


def jsonld(data):
    return f'<script type="application/ld+json">{json.dumps(data, ensure_ascii=False)}</script>'


# ---------- Images: the icon (sips) and the app's screenshots ----------

def sips(src, size, out):
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["sips", "-s", "format", "png", "-z", str(size), str(size), str(src), "--out", str(out)],
                   check=True, capture_output=True)


ICON_SRC = ART / "icon-1024.png"
if ICON_SRC.exists():
    sips(ICON_SRC, 180, ROOT / "icon.png")              # apple-touch-icon, header and hero
    sips(ICON_SRC, 32, ROOT / "favicon-32.png")         # browser tab
    sips(ICON_SRC, 512, ROOT / "img" / "icon-512.png")  # structured data and the social card
HAS_ICON = (ROOT / "icon.png").exists()

SHOTS = []   # [{"file", "title", "caption", "alt", "src", "w", "h"}], from src/art/shots/shots.json
shots_json = ART / "shots" / "shots.json"
if shots_json.exists():
    for s in json.loads(shots_json.read_text()):
        im = Image.open(ART / "shots" / s["file"]).convert("RGB")
        w = 600
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        out = ROOT / "img" / "shots" / (Path(s["file"]).stem + ".jpg")
        out.parent.mkdir(parents=True, exist_ok=True)
        im.save(out, quality=84, optimize=True, progressive=True)
        SHOTS.append({**s, "src": f"img/shots/{out.name}", "w": im.width, "h": im.height})

PUBLISHER = {"@type": "Organization", "name": NAME, "url": BASE}
if HAS_ICON:
    PUBLISHER["logo"] = BASE + "img/icon-512.png"


def social_card():
    """img/og.png: 1200x630, cool paper, the icon, the name and the promise, beside the first screenshot (or the icon)."""
    W, H = 1200, 630
    card = Image.new("RGB", (W, H), CARD_BG)
    d = ImageDraw.Draw(card)
    font = lambda size, bold=True: ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", size, index=1 if bold else 0)

    def rounded(img, size, radius):
        img = img.convert("RGB").resize(size, Image.LANCZOS)
        mask = Image.new("L", size, 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), radius, fill=255)
        return img, mask

    def shadowed(img, mask, xy, radius):
        shadow = Image.new("L", (W, H), 0)
        x, y = xy
        ImageDraw.Draw(shadow).rounded_rectangle((x + 6, y + 18, x + img.width + 6, y + img.height + 18), radius, fill=80)
        card.paste((196, 204, 222), (0, 0), shadow.filter(ImageFilter.GaussianBlur(22)))
        card.paste(img, xy, mask)

    x = 72
    if HAS_ICON:
        icon, mask = rounded(Image.open(ROOT / "img" / "icon-512.png"), (96, 96), 22)
        card.paste(icon, (72, 76), mask)
        x = 186
    d.text((x, 96), NAME, font=font(56), fill=(15, 26, 46))
    y = 232
    for line, color in ((CARD_LINES[0], (15, 26, 46)), (CARD_LINES[1], ACCENT)):
        d.text((72, y), line, font=font(54), fill=color)
        y += 68
    d.text((72, y + 26), CARD_SUB[0], font=font(30, False), fill=(85, 96, 120))
    d.text((72, y + 66), CARD_SUB[1], font=font(30, False), fill=(85, 96, 120))
    if SHOTS:
        shot = Image.open(ROOT / SHOTS[0]["src"])
        sw = 300
        img, mask = rounded(shot, (sw, round(shot.height * sw / shot.width)), 36)
        shadowed(img, mask, (W - sw - 80, 48), 36)
    elif HAS_ICON:
        img, mask = rounded(Image.open(ROOT / "img" / "icon-512.png"), (300, 300), 68)
        shadowed(img, mask, (W - 300 - 96, (H - 300) // 2 - 10), 68)
    card.save(ROOT / "img" / "og.png", optimize=True)


social_card()

# ---------- Page shell ----------

if APP:
    GET = f'<a class="badge" href="{APP}"><img src="{{root}}img/app-store-badge.svg" alt="Download on the App Store" width="150" height="50"></a>'
else:
    GET = f'<span class="soon">Coming soon to the App Store<small>{DEVICES}</small></span>'


def get_button(root=""):
    return GET.replace("{root}", root)


def page(slug, title, description, body, *, schema=(), kind="article", current="", root="", markdown_twin=False,
         robots="index,follow,max-snippet:-1,max-image-preview:large", scripts=(), styles=()):
    url = BASE if slug == "index" else f"{BASE}{slug}.html"
    e = html.escape
    alternate = f'\n<link rel="alternate" type="text/markdown" href="{root}{slug}.md">' if markdown_twin else ""
    ld = "\n".join(jsonld(item) for item in schema)
    here = lambda name: ' aria-current="page"' if name == current else ""
    home = root or "./"
    icons = (f'\n<link rel="icon" type="image/png" sizes="32x32" href="{root}favicon-32.png">'
             f'\n<link rel="apple-touch-icon" href="{root}icon.png">') if HAS_ICON else ""
    brand_img = lambda size: f'<img src="{root}icon.png" alt="" width="{size}" height="{size}">' if HAS_ICON else ""
    itunes = f'\n<meta name="apple-itunes-app" content="app-id={APP_ID}">' if APP_ID else ""
    cta = (f'<a class="nav-cta" href="{APP}">Get the app</a>' if APP else f'<a class="nav-cta" href="{home}#get">Coming soon</a>')
    store_link = f'<a href="{APP}">App Store</a>' if APP else ""
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(description)}">
<meta name="robots" content="{robots}">
<link rel="canonical" href="{url}">{alternate}
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="{THEME[0]}" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="{THEME[1]}" media="(prefers-color-scheme: dark)">{itunes}
<meta property="og:type" content="{kind}">
<meta property="og:site_name" content="{NAME}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(description)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}img/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{OG_ALT}">
<meta name="twitter:card" content="summary_large_image">{icons}
{"".join(f'<link rel="stylesheet" href="{root}{css}">' + chr(10) for css in styles)}<link rel="stylesheet" href="{root}style.css">
<link rel="alternate" type="text/plain" title="llms.txt" href="{root}llms.txt">
{ld}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="topbar">
  <div class="topbar-in">
    <a class="brand" href="{home}">{brand_img(34)}<span>{NAME}</span></a>
    <nav class="nav" aria-label="Site">
      {"".join(f'<a class="hide-sm" href="{home}#{anchor}">{label}</a>' for label, anchor in NAV)}
      <a href="{root}support.html"{here("support")}>Support</a>
      {cta}
    </nav>
  </div>
</header>
<main id="main">
{body}
</main>
<footer>
  <div class="in">
    <div class="foot-about">
      <a class="brand" href="{home}">{brand_img(28)}<span>{NAME}</span></a>
      <p>{TAGLINE}</p>
      <p>© 2026 {NAME}. {DISCLAIMER}</p>
    </div>
    {f'<nav aria-label="Free tools and guides"><p class="foot-title">Free tools and guides</p>{FOOTER_GUIDES.replace(chr(104) + "ref=" + chr(34), "href=" + chr(34) + root)}</nav>' if FOOTER_GUIDES else ""}
    <nav aria-label="App"><p class="foot-title">App</p>{store_link}<a href="{root}support.html">Support</a><a href="{root}privacy.html"{here("privacy")}>Privacy Policy</a><a href="{root}terms.html"{here("terms")}>Terms of Use</a><a href="{root}llms.txt">llms.txt</a></nav>
  </div>
</footer>
{"".join(f'<script src="{root}{js}"></script>' + chr(10) for js in scripts)}<script src="{root}site.js"></script>
</body>
</html>
"""


def guide_page(g, by_slug):
    body_md = re.sub(r"\n## Sources\n.*", "", g["body"], flags=re.S)
    content, headings = render(body_md)
    url = f'{BASE}{g["slug"]}.html'
    e = html.escape
    sources = "".join(f'<li><a href="{e(u)}" rel="noopener">{e(t)}</a></li>' for t, u in g["sources"])
    related = "".join(f'<li><a href="{s}.html">{e(by_slug[s]["h1"])}</a></li>' for s in g["related"])
    toc = "".join(f'<li><a href="#{i}">{e(n)}</a></li>' for i, n in headings)
    body = f"""<div class="guide">
<nav class="crumbs" aria-label="Breadcrumb"><a href="./">Home</a> <span aria-hidden="true">/</span> <a href="./#guides">Guides</a> <span aria-hidden="true">/</span> <span>{e(g["nav"])}</span></nav>
<article>
<h1>{e(g["h1"])}</h1>
<p class="updated">Checked against its sources on <time datetime="{g["updated"]}">{g["updated_long"]}</time></p>
<div class="answer"><h2>Short answer</h2><p>{e(g["answer"])}</p></div>
<nav class="toc" aria-label="On this page"><p class="foot-title">On this page</p><ul>{toc}</ul></nav>
{content}
<aside class="app-cta">
  <div><h2>{CTA[0]}</h2><p>{CTA[1]}</p></div>
  {get_button()}
</aside>
<section class="sources"><h2>Sources</h2><ul>{sources}</ul><p class="muted">{GUIDE_NOTE}</p></section>
<section class="related"><h2>Related guides</h2><ul>{related}</ul></section>
</article>
</div>"""
    crumbs = [("Home", BASE), ("Guides", BASE + "#guides"), (g["nav"], url)]
    article = {"@context": "https://schema.org", "@type": "Article", "headline": g["h1"], "description": g["description"],
               "datePublished": g["updated"], "dateModified": g["updated"], "mainEntityOfPage": url, "image": BASE + "img/og.png",
               "author": PUBLISHER, "publisher": PUBLISHER, "inLanguage": "en-US", "citation": [u for _, u in g["sources"]]}
    schema = [article, {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(crumbs)]}]
    if g["faqs"]:
        schema.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": plain(a)}} for q, a in g["faqs"]]})
    return page(g["slug"], g["title"], g["description"], body, schema=schema, current="guides", markdown_twin=True)


def guide_markdown(g):
    tool_slugs = {t["slug"] for t in tools}
    body = re.sub(r"\]\((?!https?:)([a-z0-9-]+)\.html(#[a-z0-9-]+)?\)",
                  lambda m: f"]({BASE}{m.group(1)}.html{m.group(2) or ''})" if m.group(1) in tool_slugs else f"]({BASE}{m.group(1)}.md)", g["body"])
    return f"""# {g["h1"]}

> {g["answer"]}

Source page: {BASE}{g["slug"]}.html
Checked against its sources on {g["updated_long"]}. Published by {NAME}, {TAGLINE_LOWER}

{body}
"""


def faq_schema(text):
    pairs = re.findall(r"<details><summary>(.+?)</summary><p>(.+?)</p></details>", text)
    return pairs, {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": plain(q), "acceptedAnswer": {"@type": "Answer", "text": plain(a)}} for q, a in pairs]}



# ---------- Free tools (src/pages/tools/*.html: a header of "key: value" lines, "---", then the page's HTML) ----------
# Each tool runs in the browser: its arithmetic lives in tools/<name>.js (tested by tests/*.test.cjs with node --test),
# and nothing a visitor types or opens is sent anywhere.

def parse_tool(path):
    head, body = path.read_text().split("\n---\n", 1)
    meta = {"sources": [], "scripts": [], "styles": [], "related": []}
    for line in head.strip().splitlines():
        key, value = line.split(": ", 1)
        if key == "source":
            title, url = value.rsplit(" | ", 1)
            meta["sources"].append((title.strip(), url.strip()))
        elif key in ("scripts", "styles", "related"):
            meta[key] = [v.strip() for v in value.split(",") if v.strip()]
        else:
            meta[key] = value.strip()
    meta["slug"] = path.stem
    meta["body"] = body.strip()
    meta["updated_long"] = date.fromisoformat(meta["updated"]).strftime("%B %-d, %Y")
    return meta


def tool_page(t, by_slug):
    url = f'{BASE}{t["slug"]}.html'
    e = html.escape
    sources = "".join(f'<li><a href="{e(u)}" rel="noopener">{e(n)}</a></li>' for n, u in t["sources"])
    related = "".join(f'<li><a href="{s}.html">{e(by_slug[s]["h1"])}</a></li>' for s in t["related"])
    body = f"""<div class="guide tool">
<nav class="crumbs" aria-label="Breadcrumb"><a href="./">Home</a> <span aria-hidden="true">/</span> <a href="./#tools">Free tools</a> <span aria-hidden="true">/</span> <span>{e(t["nav"])}</span></nav>
<article>
<h1>{e(t["h1"])}</h1>
<p class="updated">Free, runs in your browser. Checked on <time datetime="{t["updated"]}">{t["updated_long"]}</time></p>
<div class="answer"><h2>What it does</h2><p>{e(t["answer"])}</p></div>
{t["body"]}
<aside class="app-cta">
  <div><h2>{e(t["cta_title"])}</h2><p>{e(t["cta_text"])}</p></div>
  {get_button()}
</aside>
{f'<section class="sources"><h2>Sources</h2><ul>{sources}</ul></section>' if sources else ""}
{f'<section class="related"><h2>Related</h2><ul>{related}</ul></section>' if related else ""}
</article>
</div>"""
    crumbs = [("Home", BASE), ("Free tools", BASE + "#tools"), (t["nav"], url)]
    app = {"@context": "https://schema.org", "@type": "WebApplication", "name": t["h1"], "url": url, "description": t["description"],
           "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any (runs in a web browser)",
           "browserRequirements": "Requires JavaScript", "isAccessibleForFree": True, "inLanguage": "en-US",
           "dateModified": t["updated"], "publisher": PUBLISHER,
           "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}}
    if t["sources"]:
        app["citation"] = [u for _, u in t["sources"]]
    schema = [app, {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(crumbs)]}]
    return page(t["slug"], t["title"], t["description"], body, schema=schema, current="tools",
                scripts=t["scripts"], styles=t["styles"])


def tool_text(t):
    """The tool page as plain Markdown for llms-full.txt: what it does, its notes and its sources."""
    notes = re.search(r'<section class="tool-notes"[^>]*>(.*?)</section>', t["body"], re.S)
    text = notes.group(1) if notes else ""
    text = re.sub(r"<h2[^>]*>(.+?)</h2>", r"\n## \1\n", text)
    text = re.sub(r"<li>", "\n- ", text)
    text = "\n".join(l.strip() for l in plain(text).splitlines() if l.strip())
    sources = "\n".join(f"- [{n}]({u})" for n, u in t["sources"])
    return (f'# {t["h1"]}\n\n> {t["answer"]}\n\nTool page: {BASE}{t["slug"]}.html (free, runs in the browser; checked '
            f'{t["updated_long"]})\n\n{text}\n\n## Sources\n\n{sources}\n')


tools = [parse_tool(p) for p in sorted((PAGES / "tools").glob("*.html"))]
tools.sort(key=lambda t: TOOL_ORDER.index(t["slug"]) if t["slug"] in TOOL_ORDER else len(TOOL_ORDER))

# ---------- Guides ----------

guides = [parse(p) for p in sorted((PAGES / "guides").glob("*.md"))]
order = GUIDE_ORDER
guides.sort(key=lambda g: order.index(g["slug"]) if g["slug"] in order else len(order))
by_slug = {g["slug"]: g for g in guides}
by_slug.update({t["slug"]: t for t in tools})
FOOTER_GUIDES = "".join(f'<a href="{x["slug"]}.html">{html.escape(x["nav"])}</a>' for x in tools + guides)

for g in guides:
    (ROOT / f'{g["slug"]}.html').write_text(guide_page(g, by_slug))
    (ROOT / f'{g["slug"]}.md').write_text(guide_markdown(g))
for t in tools:
    (ROOT / f'{t["slug"]}.html').write_text(tool_page(t, by_slug))

# ---------- Home ----------

cards = "".join(f'<li><a href="{g["slug"]}.html"><strong>{html.escape(g["h1"])}</strong><span>{html.escape(g["description"])}</span></a></li>' for g in guides)
tool_cards = "".join(f'<li><a href="{t["slug"]}.html"><strong>{html.escape(t["h1"])}</strong><span>{html.escape(t["card"])}</span></a></li>' for t in tools)
if SHOTS:
    figures = "".join(f'<figure><img src="{s["src"]}" alt="{html.escape(s["alt"])}" loading="lazy" width="{s["w"]}" height="{s["h"]}">'
                      f'<figcaption><strong>{html.escape(s["title"])}</strong>{html.escape(s["caption"])}</figcaption></figure>' for s in SHOTS)
    shots_html = f'<section class="wrap" aria-label="Screenshots"><div class="shots">{figures}</div></section>\n'
else:
    shots_html = ""   # screenshots: drop them in src/art/shots/ with shots.json (see README.md)
hero_icon = f'<img class="hero-icon" src="icon.png" alt="{NAME} app icon" width="88" height="88">' if HAS_ICON else ""
home = ((PAGES / "home.html").read_text().replace("{GET}", get_button()).replace("{GUIDES}", f'<ul class="guides">{cards}</ul>')
        .replace("{SHOTS}", shots_html).replace("{HERO_ICON}", hero_icon).replace("{TOOLS}", f'<ul class="guides">{tool_cards}</ul>'))
faqs, home_faq = faq_schema(home)
app_ld = {"@context": "https://schema.org", "@type": "MobileApplication", "name": APP_NAME, "alternateName": NAME, "url": BASE,
          "operatingSystem": "iOS 17.0 or later", "applicationCategory": CATEGORY, "description": SUMMARY,
          "featureList": FEATURE_LIST, "inLanguage": "en", "publisher": PUBLISHER,
          "offers": [{"@type": "Offer", "name": n, "price": p, "priceCurrency": "USD"} for n, p in OFFERS]}
if APP:
    app_ld.update(installUrl=APP, downloadUrl=APP)
if HAS_ICON:
    app_ld["image"] = BASE + "img/icon-512.png"
if SHOTS:
    app_ld["screenshot"] = [BASE + s["src"] for s in SHOTS]
home_schema = [{"@context": "https://schema.org", "@type": "WebSite", "name": NAME, "url": BASE, "description": HOME_DESCRIPTION,
                "publisher": PUBLISHER, "inLanguage": "en-US"}, app_ld, home_faq]
(ROOT / "index.html").write_text(page("index", HOME_TITLE, HOME_DESCRIPTION, home, schema=home_schema, kind="website", current="home"))

# ---------- Support, privacy, terms (the app and App Store Connect link to these URLs, so they keep them) ----------

bodies = {}
for slug, (title, description) in DOCS.items():
    body = (PAGES / f"{slug}.body.html").read_text()
    bodies[slug] = body
    schema = [{"@context": "https://schema.org", "@type": "WebPage", "name": title.replace(" · ", " – "), "url": f"{BASE}{slug}.html",
               "dateModified": UPDATED, "publisher": PUBLISHER, "inLanguage": "en-US",
               "about": {"@type": "MobileApplication", "name": APP_NAME, "url": BASE}}]
    if slug == "support":
        schema.append(faq_schema(body)[1])
    (ROOT / f"{slug}.html").write_text(page(slug, title, description, f'<div class="doc">\n{body}</div>', schema=schema, current=slug))

# 404 is served at any depth, so its links are absolute.
missing = NOT_FOUND
(ROOT / "404.html").write_text(page("404", f"Page not found · {NAME}", "This page could not be found.", missing, robots="noindex", root=PREFIX))

# ---------- Sitemap, robots, llms ----------

urls = ([(BASE, "1.0")] + [(f'{BASE}{t["slug"]}.html', "0.9") for t in tools] + [(f'{BASE}{g["slug"]}.html', "0.8") for g in guides]
        + [(f"{BASE}support.html", "0.6"), (f"{BASE}privacy.html", "0.3"), (f"{BASE}terms.html", "0.3")])
page_dates = {f'{BASE}{x["slug"]}.html': x["updated"] for x in tools + guides}
entries = "".join(f"  <url><loc>{u}</loc><lastmod>{page_dates.get(u, UPDATED)}</lastmod><priority>{p}</priority></url>\n" for u, p in urls)
(ROOT / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{entries}</urlset>\n')
# robots.txt only counts at a host's root, so on github.io this copy is a pointer for tools that read it here; the sitemap
# is submitted to the search engines directly.
AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot",
           "Perplexity-User", "Google-Extended", "Applebot", "Applebot-Extended", "Bingbot", "CCBot", "DuckAssistBot", "meta-externalagent"]
(ROOT / "robots.txt").write_text("User-agent: *\nAllow: /\n\n" + "".join(f"User-agent: {b}\nAllow: /\n\n" for b in AI_BOTS)
                                 + f"Sitemap: {BASE}sitemap.xml\n")

facts = "\n".join(f"- {f}" for f in FACTS)
links = "\n".join(f'- [{g["h1"]}]({BASE}{g["slug"]}.md): {g["description"]}' for g in guides)
tool_links = "\n".join(f'- [{t["h1"]}]({BASE}{t["slug"]}.html): {t["description"]}' for t in tools)
store_line = f"- [App Store listing]({APP}): {APP_NAME}, {DEVICES}\n" if APP else ""
(ROOT / "llms.txt").write_text(f"""# {NAME}

> {SUMMARY}

{DISCLAIMER} Facts on this site were checked on {UPDATED_LONG}. When citing a guide, link its page.

## Key facts

{facts}

{("## Free tools (run in the browser)" + chr(10) + chr(10) + tool_links + chr(10) + chr(10)) if tools else ""}{("## Guides" + chr(10) + chr(10) + links + chr(10)) if guides else ""}
## App

{store_line}{LLMS_APP}

## Optional

- [Full text]({BASE}llms-full.txt): The facts, the questions and answers, the free tools, every guide and the privacy policy in one Markdown file
""")


def doc_markdown(body):
    md = re.sub(r"<li>", "- ", body)
    md = re.sub(r"<h2>(.+?)</h2>", r"## \1", md)
    md = re.sub(r"<details><summary>(.+?)</summary><p>(.+?)</p></details>", r"### \1\n\2", md)
    md = re.sub(r"<h1>(.+?)</h1>", "", md)
    md = "\n".join(l.strip() for l in plain(md.replace("laddothis at gmail dot com", "laddothis@gmail.com")).splitlines() if l.strip())
    return re.sub(r"\n(##+ )", r"\n\n\1", md)


qa = "\n\n".join(f"### {plain(q)}\n\n{plain(a)}" for q, a in faqs)
full = [f"# {NAME}\n\n> {SUMMARY}\n\n{DISCLAIMER} Checked on {UPDATED_LONG}. Source: {BASE}\n\n## Key facts\n\n{facts}\n\n## Questions and answers\n\n{qa}"]
full += [tool_text(t) for t in tools]
full += [guide_markdown(g) for g in guides]
full.append(f"# {NAME} support\n\nSource page: {BASE}support.html\n\n{doc_markdown(bodies['support'])}\n")
full.append(f"# {NAME} privacy policy\n\nSource page: {BASE}privacy.html\n\n{doc_markdown(bodies['privacy'])}\n")
(ROOT / "llms-full.txt").write_text("\n\n---\n\n".join(full))
(ROOT / ".nojekyll").write_text("")
print(f"built home, support, privacy, terms, 404, {len(tools)} tools and {len(guides)} guides; icon: {'yes' if HAS_ICON else 'no'}; screenshots: {len(SHOTS)}; App Store link: {'yes' if APP else 'not yet (APP_ID empty)'}")
