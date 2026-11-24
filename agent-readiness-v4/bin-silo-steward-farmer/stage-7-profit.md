# Stage 7 — Profit

A fixed-seed 365-day year should reward prepped, watched storage and punish neglect through shrink and grade loss.

## Intended behavior

`lat.md/agent-readiness`, `lat.md/scoring` and `lat.md/validity-evidence.md` describe published profitability flags with bidirectional verification against recomputed profit.

## What works now (source-verified)

- **BS-08 PARTIAL:** `docs/reference/scripted-year-baseline.json:14-44` reports seed 1 −478,835¢ (`profitable:false`, UNPROFITABLE) and seeds 2–3 +945,707/+1,469,650¢ (`true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` verifies published flags bidirectionally against recomputed profit. **BS-01 FIXED** means conditioned lots now genuinely shrink less than neglected lots on standard.

## What is broken or missing now

- **BS-08 residual:** seed 1 remains unprofitable; no storage-specific driver, persona or score band; the historical seed-1 loss is not re-probed here.

## Exact fixes

1. Add a seed-1 storage driver and a conditioned-vs-neglected NAV regression.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
