# Verification: `lime_capable_spreader`

## Fixed evidence setup
- Seed: 42; Ruleset: current (default); Opening scenario: "standard diversified farm";
  Horizon: 365 days.
- Runtime: **not re-probed** (no authorised dispatcher probe; no tests run).

## What was verified (source-verified)
- Catalog literals: `catalog/data/equipment.json:636-660`.
- Operations and catalog validation: `catalog/equipment.ts:8-30,191-259`.
- Acquisition/lease/lead: `tools/registry/machinery.ts:879-1297,1653-1911`.
- `lime_spreader_kit` 400 kg / 60,000c / fertilize: `engine/machinery.ts:1141-1147`.
- Kit gate, pH ceiling, hopper disclosure: `tools/registry-work-order-lime.ts:21-226,245-413`.
- Lime settlement, inventory and pH: `engine/crop-operations.ts:639-735`;
  `engine/soil.ts:719-744`.
- Calibration kinds/intervals: `engine/calibration.ts:47,84`;
  `tools/registry/machinery-logistics.ts:92-105`.
- Wear/fuel/service/breakdown/cold: `engine/machinery.ts:173-327,1276-1542`;
  `engine/machinery-system.ts:400-520,2318-2729`.
- Repair: `engine/machinery.ts:977-1090`; `tools/registry/machinery-repair.ts:43-405`.
- Resale/auction/NAV: `engine/machinery.ts:565-580,1689-1992`;
  `tools/registry/machinery-auction.ts:25-498`; `engine/scoring.ts:574-703`.
- Invariants: `engine/state/invariants.ts:1259,1449-1455`.

## What could not be verified
- Dispatcher success paths, a full 365-day liming year, second-season persistence and
  actual profitability (need a runtime probe).
- `applyCalibrationConsequences` internals (symbol exists at `machinery-system.ts:668`;
  not read in full).

## Queries used
- Glob: `prompt_results/entity-readiness/equipment/lime-capable-spreader/**`,
  `lat.md/*.md`, `src/farmbench/tools/registry/machinery*.ts`.
- Grep: `lime_capable_spreader`, `skid_loader`, `CALIBRATION_KINDS`, `applyLime`,
  `phQualityFactor`, `CROP_SCOPE_MISMATCH`, `FORAGE_EARLY_PREMIUM`, `machinery`.

## Evidence-class summary
- source-verified: all stage claims.
- committed-artifact / runtime-probed / historical: none.

## Design docs read
`lat.md/machinery-labor.md`, `lat.md/catalog-loaders.md`, `lat.md/catalog-domains.md`.

## Enhancement pass

- **Re-verified from current source:** LS-01 (`registry-work-order-lime.ts:21,95-99,215`; `crop-operations.ts:657`), LS-02 (`registry-work-order-lime.ts:23,166-172`; `soil.ts:737-744`), LS-03 (`machinery.ts:181`; `machinery-system.ts:450`), LS-04 (`calibration.ts:47-60`; `machinery-logistics.ts:92-105`), LS-05 (`machinery-system.ts:2405,2574-2593`).
- **New:** NEW-01 - `expectedPhDelta` (`registry-work-order-lime.ts:198-204`) is not scaled by the zone treated share that settlement applies (`crop-operations.ts:700-709`; zone acres from `registry-work-order-zones.ts:183-199`).
- **Could not be re-verified:** dispatcher success paths, a 365-day liming year, second-season persistence and profitability - runtime not re-probed.
- **Queries used:** grep `LIME_HOPPER_CAPACITY_KG|LIME_PH_CEILING|LIME_VRA_TARGET_PH|soil_amendment`, `COLD_WEAR_MULTIPLIER`, `CALIBRATION_KINDS`; reads of `registry-work-order-lime.ts:1-226`, `soil.ts:640-749`, `crop-operations.ts:630-739`, `registry-work-order-zones.ts:180-261`, `calibration.ts:40-99`, `machinery-system.ts:2385-2434,2545-2604`, `machinery.ts:480-579,1125-1164,1765-1799`, `catalog/data/equipment.json:628-672`, `catalog/data/products/soil_amendment.json`.
- **Evidence-class summary:** all enhancement dispositions are source-verified. No committed-artifact, runtime-probed or historical claims were added; runtime remains "not re-probed".
