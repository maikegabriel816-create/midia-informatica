import http.server
import socketserver
import json
import os

PORT = 8000
DB_FILE = 'database.json'

class CustomHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Allow CORS logic for cross-device loading in local network
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200, "ok")
        self.end_headers()

    def do_GET(self):
        if self.path == '/api/load':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            if os.path.exists(DB_FILE):
                with open(DB_FILE, 'r', encoding='utf-8') as f:
                    self.wfile.write(f.read().encode('utf-8'))
            else:
                self.wfile.write(json.dumps({}).encode('utf-8'))
        else:
            # Serve regular files like index.html, index.css, app.js
            super().do_GET()

    def do_POST(self):
        if self.path == '/api/save':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            # Save the JSON data
            with open(DB_FILE, 'w', encoding='utf-8') as f:
                f.write(post_data.decode('utf-8'))
                
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'status': 'sucesso'}).encode('utf-8'))
        else:
            self.send_response(404)
            self.end_headers()

if __name__ == '__main__':
    with socketserver.TCPServer(("", PORT), CustomHandler) as httpd:
        print("=================================================================")
        print(f"🌟 SISTEMA MÍDIA INFORMÁTICA INICIADO 🌟")
        print(f"👉 No PC: abra o navegador e acesse http://localhost:{PORT}")
        print(f"👉 No Celular: descubra o 'Endereço IPv4' do seu PC no Wi-Fi")
        print(f"   e acesse no celular algo como http://192.168.w.xyz:{PORT}")
        print("=================================================================")
        print("Mantenha esta janela preta aberta para o sistema funcionar!")
        httpd.serve_forever()
