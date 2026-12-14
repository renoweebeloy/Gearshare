export function unknownEndpoint(req, res) {
  res.status(404).json({ error: `Unknown endpoint: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, next) {
  console.error('Server Error:', err.message);

  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON in request body.' });
  }
  res.status(500).json({ error: 'Internal server error.' });
}
