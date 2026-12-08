# Verification: `forage_cutter`

## Fixed evidence setup
- Seed: 42; Ruleset: current (default); Opening scenario: "standard diversified farm";
  Horizon: 365 days.
- Runtime: **not re-probed** (no authorised dispatcher probe; no tests run).

## What was verified (source-verified)
- Catalog literals, four capabilities, exact crop scope: `catalog/data/equipment.json:716-747`.
- Operations and validation: `catalog/equipment.ts:8-30,191-259`.
- Acquisition/lease/lead: `tools/registry/machinery.ts:879-1297,1653-1911`.
- Crop-scope activation gate: `engine/scheduler/machine-capability.ts:514-557`.
- Mow/rake/bale and storage block: `engine/forage.ts:1208-1326`.
- Cover termination: `engine/crop-operations.ts:1558-1577`.
- Early-cut premium and rain haircut: `engine/harvest.ts:570-590`; `engine/forage.ts:961`;
  `engine/observe.ts:539-540`.
- Calibration: `engine/calibration.ts:47,84`; `tools/registry/machinery-logistics.ts:92-105`.
- Wear/fuel/service/breakdown/cold: `engine/machinery.ts:173-327,1276-1542`;
  `engine/machinery-system.ts:400-520,2318-2729`.
- Repair: `engine/machinery.ts:977-1090`; `tools/registry/machinery-repair.ts:43-405`.
- Resale/auction/NAV: `engine/machinery.ts:565-580,1689-1992`;
  `tools/registry/machinery-auction.ts:25-498`; `engine/scoring.ts:574-703`.
- Invariants: `engine/state/invariants.ts:1259,1449-1455`.

## What could not be verified
- Dispatcher success, a full 365-day forage season, second-season persistence and
  profitability (need a runtime probe).
- Exact capacity maths for the 4.6 m / 5.5 ac/h implement inside `registry-work-orders.ts`
  (not read in full).

## Queries used
- Glob: `prompt_results/entity-readiness/equipment/forage-cutter/**`, `lat.md/*.md`,
  `src/farmbench/tools/registry/machinery*.ts`.
- Grep: `forage_cutter`, `FORAGE_EARLY_PREMIUM`, `foragePriceFactor`, `applyForageWorkOrderCompletion`,
  `CROP_SCOPE_MISMATCH`, `terminateIntercrop`, `CALIBRATION_KINDS`, `skid_loader`.

## Evidence-class summary
- source-verified: all stage claims.
- committed-artifact / runtime-probed / historical: none.

## Design docs read
`lat.md/machinery-labor.md`, `lat.md/catalog-loaders.md`, `lat.md/catalog-domains.md`.

## Enhancement pass

Re-verified in current source (runtime not re-probed; seed 42, current ruleset,
"standard diversified farm", 365 days):

- Catalog row `equipment.json:716-747` (5.5 ac/h, scope `[alfalfa, cover_mix]`,
  1,200,000/630,000/27,000¢, 7-day lead, null tank).
- `forage.ts:476-566` (`beginForageCut`), `:1208-1220` (cut window),
  `:1234-1325` (mow/rake/bale completion and storage block).
- Cold wear: `machinery.ts:181` (`COLD_WEAR_MULTIPLIER = 4`) and
  `machinery-system.ts:449-451` (4 vs 0.5).
- Lay-up/cold exposure: `machinery-system.ts:2404-2405`, `:2534-2610`,
  `:2574-2582`.
- Calibration kinds: `machinery-logistics.ts:92-105`.
- New: `scheduler/index.ts:2393-2448` (completion ordering, bale-block requeue)
  with `forage.ts:1234-1245` (silent mow refusal).

Could not verify: dispatcher success, a full 365-day forage season,
second-season persistence, profitability (runtime not re-probed).

Queries used: `applyForageWorkOrderCompletion`, `beginForageCut`,
`COLD_WEAR_MULTIPLIER`, `MACHINE_LAY_UP_COST_CENTS`, `calibrationKindsForMachine`,
`forage_cutter`.

Evidence classes: source-verified (all re-checked claims and NEW-01);
runtime-probed none; committed-artifact none; historical none.
