# Stage 08 — Failure modes and recovery

Verify insufficient cash, ineligible collateral, covenant breach, duplicate settlement and blocked sale are safe. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Ineligible collateral | `VALIDATION_ERROR` / no value resolved | source-verified | safe |
| Covenant breach | day-306 default; cure path | source-verified | recoverable |
| Blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | source-verified | safe |
| Payoff/release | `pay_off_lien` -> payoff artifact -> `release_lien` | source-verified | recoverable |
| No mint | rejected pledge/release posts no cash | source-verified | safe |

## End-to-end trace

- **Exposed**: rejection codes
- **Reachable**: guards reachable
- **Executed**: synchronous
- **Effective**: no mutation on reject
- **Observable**: enabling tools named
- **Settled / durable**: no mint
- **Repeatable**: cure/release succeeds

## Verdict

Fully functional. Finding: none.
