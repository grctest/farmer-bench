# Lane - verification

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current** (repository default)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**

Runtime was **not re-probed**. No `bun test`, no full check chain, no live model,
no lat CLI, no dispatcher probe were run. Claims are source-verified by reading
current code.

## Verified (source-verified)

- `lane` is a registered kind with due day 150 (`infrastructure-assets.ts:161-175`,
  `infrastructure-service.ts:53-54`).
- Registration tool forces the engine due day and posts a structures/cash ledger
  pair (`tools/registry/infrastructure.ts:113-206`).
- `assertInfrastructureState` bounds the inventory and is called from
  `state/invariants.ts:200`.
- Inspection risk formula and seeded stream match the design
  (`infrastructure-assets.ts:876-927`).
- Night failure risk, -15 condition penalty, due/failure notices and enabling
  tools (`infrastructure-assets.ts:3093-3230`).
- Field blocking is limited to drainage kinds and is consumed by the scheduler,
  housing and irrigation gates (`infrastructure-service.ts:319-344`,
  `scheduler/index.ts:890-914`, `housing.ts:515`, `field-work-irrigation-gates.ts:46`).
- Cash repair restores condition 100 and clears failure, posting cost
  (`infrastructure-assets.ts:964-1021`, `infrastructure.ts:246-359`).
- Construct restoration is idempotent and non-minting but not applied on
  completion (`infrastructure-assets.ts:1031-1117`, `crop-operations.ts:1542-1550`).
- Storm cap 40 and flood cap 15 reach the asset condition book
  (`infrastructure-assets.ts:1233-1365`, `1641-1787`, `events.ts:1171-1218`).
- NAV prices the asset from condition and failure (`scoring-nav-helpers.ts:35-48`,
  `scoring.ts:582-590`).

## Could not verify

- Any runtime success of the dispatcher path (no probe authorized).
- Economic profitability (no fixed-seed artifact; inspection is free and there
  is no passive decay, so there is nothing positive to measure).
- Drainage service effect in the fixed setup (opening fields have no tile
  drainage, `tile-drainage.ts:189`).

## Queries used

- `INFRASTRUCTURE_ASSET_KINDS|infrastructureDueDay|lane` in engine sources.
- `infrastructureBlocksField|infrastructureFieldGate|failedInfrastructureKinds|drainageAssetServiceFactor|fieldInfrastructureServiceFactor|applyInfrastructureConstruction|construct_infrastructure`.
- `infrastructureServiceFactor|assetServiceFactor` to find consumers.
- `applyFloodAssetExposure|applyStructureWeatherDamage` for event callers.
- `assertInfrastructureState` for the invariant caller.
- Directory greps for `lane_culvert_check` task assignments
  (delegation/task-assignments: chore labels only, not the asset loop).

## Evidence-class summary

| Class | Used |
| --- | --- |
| source-verified | all material claims |
| committed-artifact | none |
| runtime-probed | none |
| historical | only to flag stale prompt notes |

## Enhancement pass

Re-verified all ten findings against current source (no bash, no harness, no lat CLI;
runtime not re-probed).

- **Re-verified in source:** F-LANE-1 (`infrastructure-service.ts:47`;
  `observe-views.ts:1873-1881`; `power-system.ts:202-208`), F-LANE-2
  (`registry-work-orders.ts:421-427`; `scheduler/index.ts:894,1157,1627,1707`;
  `registry/infrastructure.ts:294`; `infrastructure-service.ts:180-185`), F-LANE-3
  (`infrastructure-service.ts:274-279`; `tile-drainage.ts:189-194`), F-LANE-4
  (`housing.ts:515-521`; `infrastructure-assets.ts:1203-1226`; `scenario.ts:195-201`),
  F-LANE-5 (`infrastructure-assets.ts:902-913,3108,3123-3130`;
  `structure-wear-night.ts:24-52`), F-LANE-6 (`scoring-nav-helpers.ts:38-44`;
  `infrastructure-assets.ts:976-1008`), F-LANE-7 (`infrastructure-assets.ts:723-725,736,2976-2983`;
  `registry/infrastructure.ts:134,175`), F-LANE-8 (`infrastructure-assets.ts:1031,1439`;
  `registry/infrastructure.ts:294`; `crop-operations.ts:1542-1550`), F-LANE-9
  (`observe-views.ts:1873-1881`; `registry/infrastructure.ts:370-415`), F-LANE-10
  (`scenario.ts:195-201`).
- **Could not be re-verified:** dispatcher success, 365-day terminal state, second-year
  repeatability, lane profitability and drainage effect in the fixed setup (unchanged;
  no probe authorized).
- **Queries used:** Grep for `infrastructureBlocksField|infrastructureFieldGate`,
  `DRAINAGE_ASSET_KINDS`, `applyStructureConstruction`, `applyInfrastructureConstruction`,
  `infrastructureServiceFactor`, `\.infrastructureServiceFactor`,
  `fieldInfrastructureServiceFactor`, `coldStore`, `installGenerator`; direct reads of
  the cited ranges.
- **Evidence-class summary:** source-verified 10; committed-artifact 0; runtime-probed 0;
  historical 0. Dispositions: confirmed 10, corrected 0, invalidated 0, new 0.
- **Shared-helper collisions:** F-LANE-3 = gate F-02; F-LANE-5 = generator G-04/G-05;
  F-LANE-4 enabling-tool typo = gate F-05. Fix each shared helper once.
