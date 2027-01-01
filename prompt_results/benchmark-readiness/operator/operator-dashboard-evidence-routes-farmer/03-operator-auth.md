# Stage 3 — Operator auth

## Documented contract

`lat.md/operator-dashboard.md#Operator authentication` and `#Operator sessions` say: the printed JWT is single-use (`jti` consumed on first `POST /api/auth/session`, durable in `ConsumedTokenStore` when a data dir exists, fail-closed on a corrupt ledger), the HttpOnly operator cookie backs a sliding seven-day `OperatorSessionStore`, `DEFAULT_OPERATOR_SESSION_IDLE_MS` is 7 days, and expired/invalid sessions are rejected rather than defaulted.

## What works

- `src/_elysia/app/src/auth/token.ts#MIN_OPERATOR_TOKEN_LENGTH` = 32; `signOperatorToken` is HS256 with `jti`, `exp`, `iat`.
- `src/_elysia/app/src/auth/consumed-tokens.ts#ConsumedTokenStore` persists `operator-consumed-tokens.json` with atomic rename, cross-process `wx` claim files, TTL pruning, and fail-closed behavior (`has`/`consume` return consumed on load failure). `src/_elysia/app/src/plugins/security.ts#securityPlugin` consumes the id only on `POST /api/auth/session`.
- `src/_elysia/app/src/auth/operator-sessions.ts#OperatorSessionStore` stores SHA-256 hashes of ids in memory, slides idle expiry, caps sessions (8), and `DEFAULT_OPERATOR_SESSION_IDLE_MS` = 604,800,000 ms.
- `src/_elysia/app/src/auth/cookies.ts#operatorCookie` serializes `HttpOnly; SameSite=Strict; Path=/`; `clearedOperatorCookie` sets `Max-Age=0`; `parseCookieHeader` is bounded and ignores malformed entries.
- Probe (`/tmp/operator-probe.ts`, run from `src/_elysia/app`):
  - no token → `401`
  - valid bearer exchange → `200` + `Set-Cookie: farmbench_operator=…; HttpOnly`
  - replay of same bearer → `401` (`Bearer token was already used`)
  - cookie on protected route → `200`
  - bogus cookie → `401` with cleared cookie (`Max-Age=0`)
- Probe: real `createServerApp` exchange returned `200` and cookie-authenticated `/api/config` returned `200`.

## Broken or missing

- Low: `ConsumedTokenStore` prunes ledger entries but never removes the per-id `.claims/<jti>.claim` files created by `openSync(claim, 'wx')`. The `.claims` directory grows for every exchange forever. It is bounded only by operator usage, not by token expiry.

## Fix

- In `ConsumedTokenStore.prune` (or in a maintenance pass) unlink claim files whose ledger entry has expired, and/or periodically sweep claim files older than the max JWT TTL. Keep the fail-closed behavior unchanged.
