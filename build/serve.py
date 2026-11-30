#!/usr/bin/env python3
"""Sirve la carpeta app/ para probar la página mientras se edita.

Hace lo mismo que `python -m http.server`, con dos diferencias pensadas para
desarrollar: el navegador nunca usa una copia vieja (al recargar siempre se ve
lo que hay en el disco) y los tipos de los archivos no dependen de cómo esté
configurado Windows.

Uso (desde la raíz del proyecto):
  python -I build/serve.py [--port 8765] [--dir app]
"""
import argparse
import functools
import http.server
import os


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".webmanifest": "application/manifest+json; charset=utf-8",
        ".svg": "image/svg+xml",
    }

    def end_headers(self):
        # «no-cache» obliga a revalidar: lo que no cambió vuelve como 304.
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        # Solo se anuncian los errores: una carga normal pide más de cien archivos.
        if args and str(args[1] if len(args) > 1 else "").startswith(("4", "5")):
            super().log_message(fmt, *args)


def main():
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), os.pardir)
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--dir", default=os.path.join(root, "app"))
    args = ap.parse_args()

    directory = os.path.abspath(args.dir)
    handler = functools.partial(Handler, directory=directory)
    with http.server.ThreadingHTTPServer(("127.0.0.1", args.port), handler) as httpd:
        print(f"Hanzi por piezas en http://localhost:{args.port}  (Ctrl+C para cortar)", flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
