"""Serve only the Saltpan example and its local JavaScript dependencies."""

import argparse
from contextlib import suppress
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
EXAMPLE = "/examples/saltpan-listening-post/"
THREE = "/node_modules/three/build/"
KIT = "/skills/papercraft/assets/"
FILES = {
    EXAMPLE + "index.html",
    EXAMPLE + "scene.js",
    THREE + "three.core.js",
    THREE + "three.module.js",
    KIT + "templates/popup-3d/harness.js",
    *(KIT + f"lib/{name}.js" for name in ("paper-life", "paper-motion", "paper-sound", "paperkit-2d", "paperkit-3d")),
}


class SaltpanHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        url = urlsplit(self.path)
        path = url.path
        if path in ("/", EXAMPLE.rstrip("/")):
            self.send_response(302)
            self.send_header("Location", f"{EXAMPLE}?{url.query}" if url.query else EXAMPLE)
            self.end_headers()
            return None
        if path == EXAMPLE:
            path = EXAMPLE + "index.html"
        if path not in FILES:
            self.send_error(404)
            return None
        self.path = path
        return super().send_head()


def create_server(port: int) -> ThreadingHTTPServer:
    return ThreadingHTTPServer(("127.0.0.1", port), partial(SaltpanHandler, directory=ROOT))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000, help="loopback port (default: 8000)")
    args = parser.parse_args()
    if not (ROOT / THREE.lstrip("/") / "three.module.js").is_file():
        parser.error("Three.js is missing. Run `mise exec --locked -- pnpm install --frozen-lockfile --ignore-scripts`.")
    with create_server(args.port) as server:
        print(f"Saltpan Listening Post: http://127.0.0.1:{server.server_port}/", flush=True)
        with suppress(KeyboardInterrupt):
            server.serve_forever()


if __name__ == "__main__":
    main()
