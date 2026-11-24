# Stage 6 — Failure drills

Failed wells/pumps must refuse irrigation, failed barns cut housing and failed bins raise shrink.

## Intended behavior

`lat.md/land-water#Farm utilities` describes failed infrastructure gating of irrigation, housing and shrink.

## What works now (source-verified)

- **RP-15 FIXED (intact):** failed well/pump refusal (`src/farmbench/tools/registry/field-work.ts`), barn housing gate (`src/farmbench/tools/registry/housing.ts`) and failed-storage spoil factor (`src/farmbench/engine/infrastructure-assets.ts:283-288`, applied at `src/farmbench/engine/market-system.ts:283`) remain wired; repair clears flags.
- Seeded outage events now exercise backup power (RP-04).

## What is broken or missing now

- No new failure-drill defect found in current source. RP-17's missing service alerts is the remaining observability residual.

## Exact fixes

1. Add due-service alerts for worn automation assets (RP-17).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
