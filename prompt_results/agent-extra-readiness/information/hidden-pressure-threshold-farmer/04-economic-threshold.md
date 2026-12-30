# Stage 4 — Economic threshold

## Contract from the docs

- `lat.md/precision-agronomy.md#Pest pressure`: `economicThresholdPressure`
  "sets the vertebrate-pressure floor" and `pestTreatmentDecision` drives the
  live `pestObservationAlerts`.
- `lat.md/precision-agronomy.md#Vertebrate pests`: `installWildlifeControl`
  enforces target-only payback by default in the public tool; high observed
  pressure raises an agent alert.

## Code path verified (live-caller chains)

- `economicThresholdPressure` (`src/farmbench/engine/pests.ts:1146`) computes
  `cost / (cropValue × maxYieldLossPct × efficacy)` clamped to `[0,1]`,
  returning 1 when preventable loss is zero.
- Live callers:
  1. `pestTreatmentDecision` (`src/farmbench/engine/pests.ts:1097`, call at
     `:1122`), itself called by
     - `pestObservationAlerts` (`pests.ts:808`),
     - `observe-alerts.ts:4620` (observation pest pressure),
     - `field-work-advisory.ts:184` (scouting advice),
     - `info-economy.ts:825` (`scout_field_visit`, writes
       `treatment: { treat, economicThreshold, ... }`).
  2. `economicThresholdForSpecies` (`src/farmbench/engine/wildlife.ts:411`, call
     at `:419`), called by `wildlifeTreatmentDecision` (`:434`) and by
     `wildlifeFieldFactor` (`:613`) as the damage floor.
- Spray booking gate: `sprayThresholdBlock`
  (`src/farmbench/tools/registry/field-work-resistance.ts:118`) reads the
  latest scouting record's `treatment.treat` and refuses with
  `BELOW_ACTION_THRESHOLD` (`:196`) when it is false — so the threshold does
  refuse a real `spray_field` booking, not just a notice.
- Wildlife install gate: `installWildlifeControl` (`wildlife.ts:752`) computes
  `wildlifeTreatmentDecision` and returns `BELOW_ECONOMIC_THRESHOLD` when
  `requireEconomicPayback === true`; the public tool passes
  `requireEconomicPayback: input['advisoryOnly'] !== true`
  (`tools/registry/wildlife.ts:160`).

## What works (seed 1 evidence, `probes/probe-05-threshold-settlement.seed1.out`)

- Published thresholds (crop value 100,000¢/ac, cheapest targeted control):
  `deer 0.132`, `goose 0.132`, `rabbit 0.132`, `vole 0.125`, `crow 0.27`.
- `wildlifeTreatmentDecision` with bird netting flips from `treat:false`
  (goose 0.1 < 0.27, net benefit 9,200¢/ac > 0) to `treat:true` at goose 0.5.
- The same helper drives real work: `install_wildlife_control` on day 110 with
  the noisy sighting (`goose 0.30`) passes the 0.27 threshold and books the
  netting; `deer_fence` (deer observed 0.01 < 0.37) is refused with
  `BELOW_ECONOMIC_THRESHOLD` before any ledger posting
  (`probes/probe-03-dispatcher-loop.seed1.out`).
- Crop pests use the same helper: corn_rootworm direct threshold `0.139`;
  pressure 0.05 → `treat:false, netBenefitCentsPerAcre:-1660`; pressure 0.6 →
  `treat:true, netBenefitCentsPerAcre:8650`.
- The threshold also gates settlement damage: day 300 deer 0.13 is below the
  0.1316 floor and the wildlife factor stays 1 (`probe-05`).

## What is broken or missing

- The threshold decisions in `get_wildlife_status` are computed from the
  **hidden** pressure once the sighting is stale (see
  [06-leak-check.md](06-leak-check.md), F-01/F-02). That is a hidden-truth
  oracle, not a bad threshold.
- The wildlife threshold is also a hard damage floor (a step at 0.1316), so
  sub-threshold pressure has zero economic footprint at settlement while
  remaining a live sighting risk. See F-06.

## Fixes

- Never compute recommendations/enforcement from `wildlifePressure`; require a
  fresh sighting (return `recommendations` only when `freshWildlifeObservation`
  is defined, otherwise return an explicit "stale / rescout" state).
- Document the floor semantics or smooth the settlement curve.
