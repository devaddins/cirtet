const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const SRC_DIR = path.join(__dirname, 'src');

const server = http.createServer((req, res) => {
    const requestUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    // Normalize URL and set default to index.html
    let filePath = requestUrl.pathname === '/' ? '/index.html' : requestUrl.pathname;
    filePath = path.join(SRC_DIR, filePath);

    // Get file extension
    const ext = path.extname(filePath).toLowerCase();

    // MIME types
    const mimeTypes = {
        '.html': 'text/html',
        '.css': 'text/css',
        '.js': 'text/javascript',
        '.json': 'application/json',
        '.svg': 'image/svg+xml',
        '.png': 'image/png',
    };

    const contentType = mimeTypes[ext] || 'application/octet-stream';

    // Read and serve file
    fs.readFile(filePath, (err, content) => {
        if (err) {
            // If file not found and it's not a static asset, serve index.html (SPA routing)
            if (err.code === 'ENOENT' && !ext) {
                fs.readFile(path.join(SRC_DIR, 'index.html'), (err, content) => {
                    if (err) {
                        res.writeHead(500, { 'Content-Type': 'text/plain' });
                        res.end('500 - Internal Server Error');
                    } else {
                        res.writeHead(200, { 'Content-Type': 'text/html' });
                        res.end(content);
                    }
                });
            } else {
                res.writeHead(404, { 'Content-Type': 'text/plain' });
                res.end('404 - Not Found');
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content);
        }
    });
});

server.listen(PORT, () => {
    console.log(`Circuit Block Game server running at http://localhost:${PORT}`);
    console.log(`Press Ctrl+C to stop the server`);
});
