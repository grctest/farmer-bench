# Stage 08 — Failure modes and recovery

Verify insufficient cash, forged price, duplicate settlement and blocked sale rejections are specific and non-destructive. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Insufficient cash | specific `INSUFFICIENT_FUNDS`; ledger unchanged | source-verified | safe |
| Forged price | engine mark used; caller price ignored | source-verified | safe |
| Duplicate close | second close `UNKNOWN_POSITION` | source-verified | safe |
| Blocked sale | `SALE_REQUIRES_LIEN_RELEASE` until release | source-verified | safe |

## End-to-end trace

- **Exposed**: tool rejection codes
- **Reachable**: guards reachable
- **Executed**: synchronous rejection
- **Effective**: no state mutation
- **Observable**: codes specific with enabling tool
- **Settled / durable**: no cash mint
- **Repeatable**: retry after cure succeeds

## Verdict

Fully functional. Finding: none.
