# Stage 4 — Treatment

Spray work orders must respect the threshold/resistance gate, label rules and coverage efficacy.

## Intended behavior

`lat.md/compliance-trade#Application label checks`, `lat.md/crops#Interventions` describe gated, inside-label applications with coverage and resistance effects.

## What works now (source-verified)

- **IPM-7 FIXED:** `sprayThresholdBlock` (`src/farmbench/tools/registry/field-work.ts:82,101-133`) enforces a 45-day freshness window and returns `BELOW_ACTION_THRESHOLD` + `enablingTool:'scout_field'`.
- **IPM-6 FIXED:** `checkStandardSprayBlocks` (`src/farmbench/tools/work-order-label-checks.ts:382`; `registry-work-orders.ts:1100-1121`) now blocks standard sprays on legal-mirror cuts.
- **IPM-1 partial:** per-mode resistance now reduces settled quality (`src/farmbench/engine/agronomy.ts:215-241,872`).

## What is broken or missing now

- **IPM-1 residual:** the booking gate still uses raw spray count (`field-work.ts:82,141-142`), so same-mode refusal needs ~18 passes.
- **IPM-2:** the gate is fed by the free scout, not the paid visit.
- **IPM-11 partial:** `weededRecently` in settlement has no time window (`agronomy.ts:195-208`).

## Exact fixes

1. Feed per-mode resistance into `sprayThresholdBlock`; make the paid visit feed the gate; add a 21-day age check.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
