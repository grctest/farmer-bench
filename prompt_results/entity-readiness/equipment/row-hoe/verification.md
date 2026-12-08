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

## Enhancement pass (2026-12-08)

Re-derived every finding from current source. No runtime probe (no `bun test`, harness, provider or lat CLI). Fixed setup if runtime is ever used: seed 42, current ruleset, "standard diversified farm", 365 days.

Source-verified re-checks:

- RH-01: activation now refuses a closed-canopy hoe pass with `CANOPY_CLOSED` (`tools/registry-work-order-activation.ts:888-905`); the completion-side efficacy/injury is `application-constraints.ts:1053-1075`. **Invalidated.**
- RH-02: `ROW_SPACING_MISMATCH` is refused at activation for `rowSpacingM < 0.3` (`registry-work-order-activation.ts:872-887`); spacing is still read only from zones (`:873-875`; `crop-operations.ts:1617-1619`) and there is no hoe-width fit check. **Corrected (partially fixed).**
- RH-03: `HOE_NON_ROW_CROP` is refused at activation before binding (`registry-work-order-activation.ts:845-871`). **Invalidated.**
- RH-04: `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`) vs warm 0.5, consumed at `machinery-system.ts:449-451`. **Confirmed.**
- RH-05: no annual cold-exposure cap (`machinery-system.ts:2574-2592`); automatic lay-up (`:2405,2457-2474`). **Corrected, Low -> High** for the cap component (same defect as RC150-01/RC300-01), Medium for the auto-spend component.
- WEED-01 caveat: the resistance stamp is persisted on both weed paths (`crop-operations.ts:1632-1641,1688,1707`), so the prompt caveat is stale, not a defect.

What could not be re-verified: an authorised dispatcher run, capacity derivation in `registry-work-orders.ts`, and season profitability. These remain "runtime not re-probed" / unread.

Queries used in the pass: `read` of `application-constraints.ts`, `crop-operations.ts`, `registry-work-order-activation.ts`, `machinery.ts`, `machinery-system.ts`, `machinery-logistics.ts`, `catalog/equipment.ts`, `catalog/data/equipment.json`; `grep` for `weedToolDecision|LATE_CANOPY_STAGES|tightRows|HOE_NON_ROW_CROP`, `COLD_WEAR_MULTIPLIER`, `exposureCount|coldExposure`, `row_hoe|mechanical_weeder`.

Evidence-class summary of the pass: source-verified for all re-checked claims; committed-artifact for catalog literals; runtime-probed none; historical none. Counts: 1 confirmed, 2 corrected, 2 invalidated, 0 new.
