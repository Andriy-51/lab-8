# Auth Proxy Lab

Simple authentication proxy that injects credentials into proxied HTTP requests. Supports API Key, JWT, and OAuth (client_credentials) with token caching.

Quick start

1. Install dependencies:

```bash
npm install
```

2. Start the proxy:

```bash
npm start
```

3. Examples

- Set strategy to `apikey` (default):

  POST /auth/strategy { "strategy": "apikey" }

- Set strategy to `oauth` and provide config:

  POST /auth/strategy { "strategy": "oauth" }
  POST /auth/config { "tokenUrl": "https://...", "clientId":"...","clientSecret":"..." }

- Proxy a request (supply target via `?url=` or header `x-target-url`):

  GET /proxy/?url=https://httpbin.org/get

Notes

- Token renewal is handled automatically by `tokenManager` when using OAuth.
- Rate limiting and logging are enabled.

Docker (no local Node required)

Build and run with Docker:

```bash
docker build -t auth-proxy-lab .
docker run --rm -p 3000:3000 auth-proxy-lab
```

Or with `docker-compose`:

```bash
docker-compose up --build
```

Simple smoke test (after server is running):

```bash
curl http://localhost:3000/health
curl "http://localhost:3000/proxy/?url=https://httpbin.org/get"
```
