# Stage 4 — Security plugin

## Documented contract

`lat.md/operator-dashboard.md#Server composition#Security and static serving` says `securityPlugin` checks the `Host` header, rejects cross-site mutations via `Origin`/`Sec-Fetch-Site`, sets the CSP and related headers, and (when `--token` is configured) accepts either a signed bearer JWT or the HttpOnly operator cookie; `GET /api/health` and static assets remain reachable without a token.

## What works

- `src/_elysia/app/src/plugins/security.ts#securityPlugin` validates `Host` (loopback or configured host, explicit port), rejects cross-origin `Origin` and non-same-origin `Sec-Fetch-Site` on mutations, verifies bearer or cookie, and clears the cookie on invalid/expired sessions.
- `isAuthorizedPath` exempts only `/api/health` (and non-`/api` paths).
- `SECURITY_HEADERS` includes CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cross-Origin-Resource-Policy: same-origin`, `Permissions-Policy`. `inlineHashesForDist`/`securityHeaders` extend the CSP with real inline script/style hashes so Astro hydration works without weakening the policy.
- Headers are re-applied in `app.ts`'s `onError` path too.
- Probe: protected response carried `Content-Security-Policy: default-src 'self'; script-src 'self'; s…` and `x-content-type-options: nosniff`; cross-origin `POST` returned `403`.
- Tests: `tests/security.test.ts` passes (15/15) including host parsing, IPv6, dev-origin gating, body limits and error-code mapping.

## Broken or missing

- No functional security gap found in this stage.
- Informational: when `--token` is unset (`tokenSecret === undefined`) the plugin explicitly returns from auth, which is the documented local default; binding a non-loopback address without `--token` is refused in `runServeCommand`.

## Fix

- None required. If the CSP is later tightened for `script-src`, keep `inlineHashesForDist` in sync (it is the only thing that keeps hydration working with `script-src 'self'`).
