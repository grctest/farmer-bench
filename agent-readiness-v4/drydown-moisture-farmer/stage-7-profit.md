# Stage 7 — Profit

A fixed-seed 365-day year must reward dry grain and punish wet handling through dockage and spoilage.

## Intended behavior

Prompt §7 and `lat.md/scoring#NAV and outcomes` require a profitable season in which moisture discipline pays.

## What works now (source-verified)

- **D-05 still-open (partial):** `docs/reference/scripted-year-baseline.json:18-43` 2/3 profitable (seed 1 unprofitable: −478,835 / +945,707 / +1,469,650c); `scripts/check-reference-year.ts:13,40-49` checks published flags bidirectionally against recomputed profit.

## What is broken or missing now

- **Residual:** no `moisture_manager_year` driver/band in `src/farmbench/runner/lifecycle-drivers.ts` (source-verified), and cosmetic dryer fuel (D-04) still understates drying cost, so "dry lot nets more than an identical never-dried lot" is not asserted. That comparison was a v3 probe result and was not re-probed.

## Exact fixes

1. Add a `moisture_manager_year` driver/band with a `driedLotNetCash > wetLotNetCash` seed-1 assertion (after D-04 fuel is charged).

## v3 finding status: still-open (partial)

D-05 — **still-open (partial)**: published flags are verified bidirectionally, but seed 1 remains unprofitable and no moisture-specific band exists (`docs/reference/scripted-year-baseline.json:18-43`; `CHANGELOG.md:3`).

*v3 fixed-seed probes were not re-run in v4; baseline read directly from the committed artifact.*
