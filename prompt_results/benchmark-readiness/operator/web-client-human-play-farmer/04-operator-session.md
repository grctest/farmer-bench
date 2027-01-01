# Stage 4 — Operator session

## Documented contract

`lat.md/operator-dashboard.md#Operator sessions` and `lat.md/web-client.md#API client and state` say the browser captures the URL fragment token in memory, strips it from the URL, exchanges it once for an HttpOnly cookie, keeps the session alive, and never stores the token.

## What works

- `src/_astro/src/api/operator-session.ts#createOperatorSession`:
  - reads `#token=` via `fragmentToken` (returns undefined without a token),
  - POSTs `/api/auth/session` with `Authorization: Bearer <token>` and `credentials: 'same-origin'`,
  - replaces the URL with `pathname + search` to strip the fragment,
  - schedules a keepalive `GET /api/auth/session` at `idle/3` capped at 6 h (`MAX_KEEPALIVE_MS`),
  - `end()` cancels the keepalive and DELETEs the session.
  - The token lives only in the exchange closure; on failure `pending` is reset so a retry is possible.
- `src/_astro/src/api/client.ts` calls `operatorSessionClient().ensure()` before requests and explicitly removes a legacy `window.sessionStorage` key (`farmbench:operator-token`); it never writes one.
- No source file under `src/_astro/src` stores an operator token (`rg "localStorage|sessionStorage"` shows only the removal plus unrelated preferences/journals).
- `tests/operator-session.test.ts` passes (exchange, failure retry, logout/keepalive).

## Broken or missing

- Low: the client never sends a logout on tab close, so an operator cookie can remain valid until idle expiry (7 days by default) after the tab is closed. `endSession` exists but only if the UI calls it.
- No token-storage leak found.

## Fix

- If desired, call `api.endSession()` from a settings “sign out” button (already exposed) and document that closing the tab leaves the HttpOnly cookie until idle expiry.
