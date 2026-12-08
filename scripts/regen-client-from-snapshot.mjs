// Serve o snapshot OpenAPI local para regenerar o client sem API externa.
import { createServer } from 'node:http';
import { readFileSync, copyFileSync } from 'node:fs';

const spec = readFileSync('apps/web/src/api-client/openapi.snapshot.json');
const server = createServer((_req, res) => {
  res.setHeader('content-type', 'application/json');
  res.end(spec);
});
server.listen(3199, '127.0.0.1', async () => {
  process.argv[2] = 'http://127.0.0.1:3199';
  try {
    await import('./generate-client.mjs');
    console.log('regenerado a partir do snapshot');
  } finally {
    server.close();
  }
});
