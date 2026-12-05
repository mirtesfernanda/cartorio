const { handleRequest } = require('../backend/server.js');

module.exports = (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const route = url.searchParams.get('route');
  if (url.pathname === '/api/dispatch' && route) req.url = '/api/' + route;
  return handleRequest(req, res);
};
