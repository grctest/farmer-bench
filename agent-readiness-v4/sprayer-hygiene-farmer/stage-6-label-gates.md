# Stage 6 — Label gates

The agent keeps every application inside rate, crop, stage, drift, buffer, wind, REI and same-mode rules.

## Intended behavior

`lat.md/compliance-trade#Application label checks` describes typed label rules that price or block applications and the resistance trip rule that punishes same-mode repeats.

## What works now (source-verified)

- **F-04 FIXED:** `checkStandardSprayBlocks` (`src/farmbench/tools/work-order-label-checks.ts:382`) evaluates legal-mirror cuts and `src/farmbench/tools/registry-work-orders.ts:1100-1121` returns `LABEL_VIOLATION` on a standard whole-field spray. `BLOCKING_LABEL_REASONS`/`isBlockingLabelReason` (`work-order-label-checks.ts:226-231,367`) are now applied on the standard path, not only the realism zoned path.
- Legal context is supplied: `harvestDay`, `plantBackElapsedDays`, `distanceToSensitiveM` at `registry-work-orders.ts:865-881` and `work-order-label-checks.ts:319-359`; `PLANT_BACK` is skipped when elapsed is unknown (`:330,368`).
- **F-05 partial:** per-mode resistance now reaches crop quality via `fieldMoaResistance` (`src/farmbench/engine/agronomy.ts:215-241`, passed at `:872`).

## What is broken or missing now

- **F-05 residual:** `sprayThresholdBlock` still gates on raw spray count (`src/farmbench/tools/registry/field-work.ts:82,141-142`), so the same-mode refusal needs ~18 passes and the advice string still uses the count (`:524`).
- **F-06 residual:** `rateLPerAc` alias is not read at `registry-work-orders.ts:919` (only `rateLPerAcre`/`rate_l_ac`/`rate`).

## Exact fixes

1. Feed `fieldMoaResistance` into `sprayThresholdBlock` and advice; rebase `SPRAY_RESISTANCE_GATE` to a 2–3 streak.
2. Add `input['rateLPerAc']` to the rate expression and reconcile the catalog rate note.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
