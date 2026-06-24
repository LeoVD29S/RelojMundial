const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const API_TARGET = 'https://api.football-data.org/v4';

config.server.enhanceMiddleware = (middleware) => {
  return (req, res, next) => {
    const url = req.url ?? '';

    if (url.startsWith('/api-football')) {
      const apiPath = url.replace(/^\/api-football/, '') || '/';
      const target = `${API_TARGET}${apiPath}`;
      const token = req.headers['x-auth-token'] ?? '';

      fetch(target, {
        headers: {
          'X-Auth-Token': token,
          Accept: 'application/json',
        },
      })
        .then(async (response) => {
          const body = await response.text();
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.statusCode = response.status;
          res.end(body);
        })
        .catch(() => {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ message: 'No se pudo conectar con football-data.org' }));
        });
      return;
    }

    return middleware(req, res, next);
  };
};

module.exports = config;
