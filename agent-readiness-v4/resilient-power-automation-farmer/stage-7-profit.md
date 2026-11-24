# Stage 7 — Profit

A fixed-seed 365-day year should reward uptime and punish outages through protected yield.

## Intended behavior

`lat.md/scoring`, `lat.md/agent-readiness` and `lat.md/validity-evidence.md` describe published profitability flags with bidirectional verification, and NAV credit for uptime capital.

## What works now (source-verified)

- **RP-16 PARTIAL:** `docs/reference/scripted-year-baseline.json:14-44` reports seed 1 −478,835¢ (`profitable:false`, UNPROFITABLE) and seeds 2–3 +945,707/+1,469,650¢ (`true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` verifies published flags bidirectionally against recomputed profit. NAV buckets credit automation capital (RP-13).
- Seeded outages (RP-04) and power gating (RP-02) now mean backup power has a real job.

## What is broken or missing now

- **RP-16 residual:** seed 1 remains unprofitable, there is no uptime band, and no explicit NAV/score credit for avoided outage losses; the historical -$40k uptime cost was a probe result and is not re-probed here.

## Exact fixes

1. Add a powered-vs-unpowered regression under the same seeded outage schedule to prove uptime pays, and (with external calibration) publish an uptime band; seed 1 stays unprofitable meanwhile.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
