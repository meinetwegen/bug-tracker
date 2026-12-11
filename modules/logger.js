export function logRequest(req, res, durationMs) {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} ${res.statusCode} ${durationMs}ms`);
}
