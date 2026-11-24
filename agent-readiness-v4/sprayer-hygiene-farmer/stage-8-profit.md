# Stage 8 — Profit

A fixed-seed 365-day year should reward clean equipment and punish contamination and violations through efficacy and fines.

## Intended behavior

`lat.md/scoring`, `lat.md/agent-readiness` and `lat.md/validity-evidence.md` describe published profitability flags, bidirectional verification against recomputed profit and score signals for stewardship.

## What works now (source-verified)

- **F-10 PARTIAL:** `docs/reference/scripted-year-baseline.json:14-44` reports seed 1 −478,835¢ (`profitable:false`, UNPROFITABLE) and seeds 2–3 +945,707/+1,469,650¢ (`true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` verifies published flags bidirectionally against recomputed profit. Hygiene bookkeeping (cleanout, rinsate, fines, contamination debits) still posts real cash effects.
- The 365-day hygiene seam completes under the invariant gate (v3 probe-confirmed; current source intact).

## What is broken or missing now

- **F-10 residual:** seed 1 remains unprofitable; no hygiene lever in `get_profit_levers`, no NAV bucket for clean equipment and no hygiene-specific band, so the edge remains small against fixed costs.
- Seed 1 remains unprofitable and no hygiene-specific band exists. Historical v3 hygiene-routine profit figures were probe-derived and are **not re-probed** here.

## Exact fixes

1. Add a documented hygiene-compliance signal to conduct/stewardship scoring, a lever to `get_profit_levers`, and (with external calibration) a hygiene-specific band; seed 1 stays unprofitable meanwhile.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
