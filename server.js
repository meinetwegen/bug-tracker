import http from 'node:http';
import { handleRequest } from './modules/router.js';
import { logRequest } from './modules/logger.js';

const server = http.createServer(async (req, res) => {
  const start = Date.now();
  res.on('finish', () => {
    logRequest(req, res, Date.now() - start);
  });

  try {
    await handleRequest(req, res);
  } catch (error) {
    console.error('Unexpected error:', error);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    }
    res.end(JSON.stringify({ error: 'Internal Server Error' }));
  }
});

server.listen(3000, () => {
  console.log('Server started on port 3000');
});
