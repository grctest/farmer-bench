# Stage 02 — Opening and eligibility

Verify eligibility/capacity gates, single cash charge, unique id and non-posting rejection. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Open tool | tools/registry/markets.ts `buy_futures` -> sets `expiryYearIndex = yearIndex+1` when delivery day passed | source-verified | live |
| Margin | markets.ts:899-952 charges 8% initial margin once | source-verified | single debit |
| Id/dates | unique position id and dated entry stored in `state.market.positions` | source-verified | unique |
| Rejection | non-bushel / insufficient cash returns specific code and posts nothing | source-verified | non-destructive |

## End-to-end trace

- **Exposed**: `buy_futures` in markets domain
- **Reachable**: requires cash and eligible lot
- **Executed**: handler mutates market state once
- **Effective**: position persisted with margin
- **Observable**: read tool lists it
- **Settled / durable**: ledger debit once
- **Repeatable**: second position gets a new id

## Verdict

Fully functional. Finding: none.
