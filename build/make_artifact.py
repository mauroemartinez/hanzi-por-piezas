#!/usr/bin/env python3
"""Arma la versión de la página para publicar como Artifact de claude.ai.

Un Artifact recibe solo el contenido de la página (sin <!doctype>, <html>,
<head> ni <body>), así que este script toma app/index.html, se queda con lo
marcado entre «head:start/end» y «body:start/end», y deja adentro los estilos
y app.js. Los datos (data.js, es.js, strokes/) se publican como archivos
aparte, tal como están en app/, incluidos los de strokes-traditional/.

Uso (desde la raíz del proyecto):
  python -I build/make_artifact.py --app app --out dist/hanzi-por-piezas.html
"""
import argparse
import os
import re


def between(text, name):
    start = text.index(f"<!-- {name}:start -->") + len(f"<!-- {name}:start -->")
    return text[start:text.index(f"<!-- {name}:end -->")].strip()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--app", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    def read(name):
        with open(os.path.join(args.app, name), encoding="utf-8") as fh:
            return fh.read()

    html = read("index.html")
    css = read("styles.css")

    head = between(html, "head").replace(
        '<link rel="stylesheet" href="styles.css">', "<style>\n" + css + "</style>")
    body = between(html, "body")
    for name in ("pinyin.js", "voces.js", "grammar.js", "frases.js", "community-config.js", "community.js", "app.js"):
        js = read(name).replace("</script", "<" + chr(92) + "/script")
        body = body.replace(f'<script src="{name}"></script>', "<script>\n" + js + "</script>")
    assert "styles.css" not in head and 'src="app.js"' not in body, "no se pudo incrustar estilos o script"
    assert not re.search(r"<(?:!doctype|html|head|body)[\s>]", head + body, re.IGNORECASE)

    os.makedirs(os.path.dirname(args.out) or ".", exist_ok=True)
    with open(args.out, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(head + "\n" + body + "\n")
    print(f"escrito {args.out} ({os.path.getsize(args.out) / 1000:.0f} kB)")


if __name__ == "__main__":
    main()
