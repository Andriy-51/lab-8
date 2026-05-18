const jwt = require('jsonwebtoken');
const axios = require('axios');

let runtimeCredentials = {};

function setConfig(cfg) {
  runtimeCredentials = Object.assign({}, runtimeCredentials, cfg);
}

async function applyAuth(strategy, axiosConfig, credentials = {}, tokenManager) {
  switch ((strategy || '').toLowerCase()) {
    case 'apikey':
      return applyApiKey(axiosConfig, credentials.apiKey || runtimeCredentials.apiKey);
    case 'jwt':
      return applyJwt(axiosConfig, credentials.jwtSecret || runtimeCredentials.jwtSecret);
    case 'oauth':
      return applyOAuth(axiosConfig, credentials.oauth || runtimeCredentials.oauth, tokenManager);
    default:
      return; // no-op
  }
}

function applyApiKey(axiosConfig, apiKey) {
  if (!apiKey) return;
  axiosConfig.headers = axiosConfig.headers || {};
  axiosConfig.headers['x-api-key'] = apiKey;
}

function applyJwt(axiosConfig, secret) {
  if (!secret) return;
  const token = jwt.sign({ iss: 'auth-proxy', iat: Math.floor(Date.now() / 1000) }, secret, { expiresIn: '1h' });
  axiosConfig.headers = axiosConfig.headers || {};
  axiosConfig.headers['authorization'] = `Bearer ${token}`;
}

async function applyOAuth(axiosConfig, oauthCfg = {}, tokenManager) {
  if (!oauthCfg) return;
  // tokenManager should handle caching/renewal
  const token = await tokenManager.getToken(oauthCfg);
  if (!token) return;
  axiosConfig.headers = axiosConfig.headers || {};
  axiosConfig.headers['authorization'] = `Bearer ${token.access_token || token.token}`;
}

module.exports = { applyAuth, setConfig };
