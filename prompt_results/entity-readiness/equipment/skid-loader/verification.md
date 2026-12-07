# Verification: `skid_loader`

## Fixed evidence setup
- Seed: 42
- Ruleset: current (default)
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no authorised dispatcher probe; no test suite run)

## What was verified (source-verified)
- Catalog identity, prices, lead, fuel rate/tank: `catalog/data/equipment.json:411-439`.
- Catalog validation and operation coverage: `catalog/equipment.ts:8-30,191-259`.
- Acquisition/used mint/lease: `tools/registry/machinery.ts:817-1297,1653-1911`;
  `engine/equipment-acquisition.ts:53-112`.
- Configure/attachment gate: `engine/machinery.ts:832-964`;
  `engine/application-constraints.ts:1976-2097`;
  `engine/scheduler/machine-capability.ts:300-513`.
- Wear/fuel/service/breakdown/cold: `engine/machinery.ts:173-327,1440-1542`;
  `engine/machinery-system.ts:400-520,2318-2729`.
- Repair/parts: `engine/machinery.ts:977-1090`; `tools/registry/machinery-repair.ts:43-549`.
- Lay-up/cold exposure: `tools/registry/machinery-logistics.ts:1390-1559`;
  `engine/machinery-system.ts:2404-2611`.
- Construct -> structure -> spoilage: `engine/crop-operations.ts:1533-1550`;
  `engine/infrastructure-assets.ts:110,1156-1200,1439-1504`.
- Resale/auction/NAV: `engine/machinery.ts:565-580,1689-1992`;
  `tools/registry/machinery-auction.ts:25-498`; `engine/scoring.ts:574-703`.
- Exposure and invariants: `tools/registry.ts:185,747-780`;
  `engine/state/invariants.ts:1259,1449-1455`.

## What could not be verified
- Any end-to-end dispatcher success path, a full 365-day run reaching terminal state,
  second-season repeatability, and actual profitability. These need a runtime probe.
- `availableToolsForState` gating for machinery tools beyond phase and domain
  (`tools/registry.ts:747-771`) was read but not exercised.

## Queries used
- Glob: `prompt_results/entity-readiness/equipment/skid-loader/**`, `lat.md/*.md`,
  `src/farmbench/tools/registry/machinery*.ts`.
- Grep: `skid_loader`, `MACHINE_LAY_UP_COST_CENTS`, `CONSTRUCT_CONDITION_GAIN_PCT`,
  `CALIBRATION_KINDS`, `CROP_SCOPE_MISMATCH`, `machineryToolEntries`, `machinery`
  (invariants/scoring), `FORAGE_EARLY_PREMIUM`, `FORAGE_EARLY_PREMIUM`.

## Evidence-class summary
- source-verified: all stage claims above.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.

## Design docs read
`lat.md/machinery-labor.md`, `lat.md/catalog-loaders.md`, `lat.md/catalog-domains.md`
(plus the prompt file). The remaining `lat.md/*` map was listed but not all read in full;
no claim here depends on an unread doc.
