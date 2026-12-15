from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path

class QuietHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(Path(__file__).parent), **kwargs)

if __name__ == "__main__":
    server = ThreadingHTTPServer(("0.0.0.0", 8000), QuietHandler)
    print("Serveur DonutM actif sur http://localhost:8000")
    server.serve_forever()
