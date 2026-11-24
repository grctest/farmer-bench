# Stage 7 — Profit

A fixed-seed 365-day year should reward threshold discipline and punish calendar spraying.

## Intended behavior

`lat.md/agent-readiness`, `lat.md/scoring` and `lat.md/validity-evidence.md` describe published profitability flags with bidirectional verification against recomputed profit.

## What works now (source-verified)

- **IPM-10 PARTIAL:** `docs/reference/scripted-year-baseline.json:14-44` reports seed 1 −478,835¢ (`profitable:false`, UNPROFITABLE) and seeds 2–3 +945,707/+1,469,650¢ (`true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` verifies published flags bidirectionally against recomputed profit. The directional result (restraint beats calendar spraying) was v3 probe-derived and is not re-probed here.

## What is broken or missing now

- **IPM-10 residual:** seed 1 remains unprofitable and no restraint-specific reward band exists in scoring.

## Exact fixes

1. Add a documented restraint/stewardship signal to scoring, separate from external calibration work.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
