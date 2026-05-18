const axios = require('axios');

// Very small in-memory token cache with automatic renewal
const cache = new Map();

async function getToken(oauthCfg) {
  const key = JSON.stringify(oauthCfg);
  const entry = cache.get(key);
  if (entry && entry.expiresAt > Date.now() + 5000) {
    return entry.token;
  }

  // Acquire new token using client_credentials as default
  try {
    const resp = await axios.post(oauthCfg.tokenUrl, null, {
      params: {
        grant_type: 'client_credentials',
        client_id: oauthCfg.clientId,
        client_secret: oauthCfg.clientSecret,
        scope: oauthCfg.scope
      },
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 10000
    });

    const token = resp.data;
    const expiresIn = (token.expires_in || 3600);
    cache.set(key, { token, expiresAt: Date.now() + expiresIn * 1000 });
    return token;
  } catch (err) {
    console.warn('tokenManager: failed to fetch token, returning null', err && err.message);
    return null;
  }
}

module.exports = { getToken };
