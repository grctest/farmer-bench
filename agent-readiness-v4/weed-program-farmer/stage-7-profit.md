# Stage 7 — Profit

A fixed-seed 365-day year should reward rotation and mechanical control and punish treadmill chemistry.

## Intended behavior

`lat.md/agent-readiness`, `lat.md/scoring` and `lat.md/validity-evidence.md` describe published profitability flags with bidirectional verification against recomputed profit.

## What works now (source-verified)

- **WF-03 PARTIAL:** `docs/reference/scripted-year-baseline.json:14-44` reports seed 1 −478,835¢ (`profitable:false`, UNPROFITABLE) and seeds 2–3 +945,707/+1,469,650¢ (`true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` verifies published flags bidirectionally against recomputed profit. Per-mode resistance now degrades treadmill yield (`agronomy.ts:215-241,872`).

## What is broken or missing now

- **WF-03 residual:** seed 1 remains unprofitable and no rotation-specific reward band exists; the three-way seed-1 comparison is not re-probed here. **WF-05/WF-02 residuals** keep steel/chemical economics distorted.

## Exact fixes

1. Add a documented weed-stewardship signal to scoring after WF-02/WF-05 land.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
