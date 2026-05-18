const express = require('express');
const axios = require('axios');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const bodyParser = require('body-parser');
const { applyAuth, setConfig, getConfig } = require('./authStrategies');
const tokenManager = require('./tokenManager');

const app = express();
app.use(bodyParser.json({ limit: '2mb' }));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(morgan('combined'));

// Simple rate limiter
const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // limit each IP to 60 requests per windowMs
});
app.use(limiter);

// In-memory config
let runtimeConfig = {
  strategy: 'apikey',
  credentials: {
    apiKey: process.env.API_KEY || 'demo-api-key',
    jwtSecret: process.env.JWT_SECRET || 'demo-secret',
    oauth: {
      tokenUrl: process.env.OAUTH_TOKEN_URL || 'https://example.com/oauth/token',
      clientId: process.env.OAUTH_CLIENT_ID || 'client-id',
      clientSecret: process.env.OAUTH_CLIENT_SECRET || 'client-secret'
    }
  }
};

// Expose endpoints to change strategy/config at runtime
app.post('/auth/strategy', (req, res) => {
  const { strategy } = req.body;
  if (!strategy) return res.status(400).json({ error: 'strategy required' });
  runtimeConfig.strategy = strategy;
  res.json({ ok: true, strategy });
});

app.post('/auth/config', (req, res) => {
  const cfg = req.body;
  runtimeConfig.credentials = Object.assign({}, runtimeConfig.credentials, cfg);
  setConfig(runtimeConfig.credentials);
  res.json({ ok: true, credentials: runtimeConfig.credentials });
});

app.get('/auth/config', (req, res) => {
  res.json({ strategy: runtimeConfig.strategy, credentials: runtimeConfig.credentials });
});

// Proxy endpoint: forward any method
app.all('/proxy/*', async (req, res) => {
  try {
    // target URL should be provided as a query param `url` or header `x-target-url`
    const target = req.query.url || req.get('x-target-url');
    if (!target) return res.status(400).json({ error: 'target url required (query param `url` or header `x-target-url`)' });

    // Build axios config
    const axiosConfig = {
      url: target,
      method: req.method.toLowerCase(),
      headers: Object.assign({}, req.headers),
      data: req.body,
      responseType: 'arraybuffer',
      validateStatus: () => true,
      timeout: 15000
    };

    // Apply authentication according to runtime strategy
    await applyAuth(runtimeConfig.strategy, axiosConfig, runtimeConfig.credentials, tokenManager);

    // Remove hop-by-hop headers that should not be forwarded
    delete axiosConfig.headers.host;

    const response = await axios(axiosConfig);

    // Forward status, headers, and body
    Object.entries(response.headers || {}).forEach(([k, v]) => {
      try { res.setHeader(k, v); } catch (e) {}
    });
    res.status(response.status).send(response.data);
  } catch (err) {
    console.error('proxy error', err && err.stack || err);
    res.status(500).json({ error: 'proxy error', detail: err.message });
  }
});

// Health
app.get('/health', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Auth proxy listening on ${PORT}`));
