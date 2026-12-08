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

## Enhancement pass

Re-verified the four findings and the stage claims against current source (read/grep/glob only; no bash, no test run, no dispatcher probe; runtime not re-probed).

- **Re-verified (source-verified):** SL-01 (`application-constraints.ts:1999`, `machinery.ts:879`, `machine-capability.ts:435`), SL-02 (`machinery.ts:181`, `machinery-system.ts:449-451`), SL-03 (`machinery-system.ts:2574-2582`, `machinery.ts:1539`), SL-04 (`machinery-system.ts:2404-2474`, `machinery-logistics.ts:1485`), plus catalog identity/prices (`equipment.json:411-439`), used lead 0 (`tools/registry/machinery.ts:882`), service/maintenance/breakdown helpers (`machinery.ts:252-327`).
- **Corrected:** SL-03 and SL-04, severity Low -> Medium (reasons in the findings file). **Invalidated:** none. **New:** NEW-01 (`suitableConstructTasks` has no engine consumer).
- **Could not be re-verified:** any end-to-end dispatcher path, second-season persistence and loader construction economics; they need a runtime probe.
- **Queries used:** grep `suitableConstructTasks`, `requiredAttachmentId|WRONG_ATTACHMENT|construct` (machine-capability), `ColdExposure|MAX_COLD`, `applyMachineLayUp|layUpRequested`, `winterDiesel`, `laidUp`, `self_propelled`; direct reads of `application-constraints.ts:1950-2056`, `machinery.ts:250-349,690-738,820-959,1400-1542`, `machinery-system.ts:420-469,630-709,2340-2611`, `tools/registry/machinery.ts:830-889`, `catalog/data/equipment.json:411-439`.
- **Evidence-class summary:** all enhancement-pass claims are source-verified; committed-artifact, runtime-probed and historical: none. Stage documents were left unchanged because no stage verdict or material claim is now wrong.
