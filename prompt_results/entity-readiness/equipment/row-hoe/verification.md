# Verification: `row_hoe`

## Fixed evidence setup
- Seed: 42; Ruleset: current (default); Opening scenario: "standard diversified farm";
  Horizon: 365 days.
- Runtime: **not re-probed** (no authorised dispatcher probe; no tests run).

## What was verified (source-verified)
- Catalog literals and distinctness: `catalog/data/equipment.json:662-715`.
- Operations/validation: `catalog/equipment.ts:8-30,191-259`.
- Acquisition/lease: `tools/registry/machinery.ts:879-1297,1653-1911`.
- Mounted-implement requirement and crop scope: `engine/scheduler/machine-capability.ts:300-586`.
- Weed tool resolution, canopy/skill/row-spacing outcome, seedbank: `engine/application-constraints.ts:880-1091`;
  `engine/crop-operations.ts:1609-1710`.
- Calibration: `engine/calibration.ts:47,84`; `tools/registry/machinery-logistics.ts:92-105`.
- Wear/fuel/service/breakdown/cold: `engine/machinery.ts:173-327,1276-1542`;
  `engine/machinery-system.ts:400-520,2318-2729`.
- Repair: `engine/machinery.ts:977-1090`; `tools/registry/machinery-repair.ts:43-405`.
- Resale/auction/NAV: `engine/machinery.ts:565-580,1689-1992`;
  `tools/registry/machinery-auction.ts:25-498`; `engine/scoring.ts:574-703`.
- Invariants: `engine/state/invariants.ts:1259,1449-1455`.

## What could not be verified
- An activation-time gate for non-row/large-weed hoe passes (only the completion penalty
  was found).
- Capacity derivation from width/speed/rate factor in `registry-work-orders.ts` (cited by
  design docs; not read in full).
- Dispatcher success, a full 365-day hoe season, repeatability and profitability.

## Queries used
- Glob: `prompt_results/entity-readiness/equipment/row-hoe/**`, `lat.md/*.md`,
  `src/farmbench/tools/registry/machinery*.ts`.
- Grep: `row_hoe`, `CROP_SCOPE_MISMATCH`, `weedToolDecision`, `weedPassTimingOutcome`,
  `mechanicalSeedbankAfter`, `WEED_OVER_RESISTANCE`, `CALIBRATION_KINDS`, `skid_loader`.

## Evidence-class summary
- source-verified: all stage claims.
- committed-artifact / runtime-probed / historical: none.

## Design docs read
`lat.md/machinery-labor.md`, `lat.md/catalog-loaders.md`, `lat.md/catalog-domains.md`.
