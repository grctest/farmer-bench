# Field entrance - verification

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current** (repository default)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**

Runtime was **not re-probed**. No `bun test`, no full check chain, no live model,
no lat CLI, no dispatcher probe were run. Claims are source-verified by reading
current code.

## Verified (source-verified)

- `field_entrance` is a registered kind with due day 180 (`infrastructure-assets.ts:161-175`,
  `infrastructure-service.ts:55-56`).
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

- `INFRASTRUCTURE_ASSET_KINDS|infrastructureDueDay|field entrance` in engine sources.
- `infrastructureBlocksField|infrastructureFieldGate|failedInfrastructureKinds|drainageAssetServiceFactor|fieldInfrastructureServiceFactor|applyInfrastructureConstruction|construct_infrastructure`.
- `infrastructureServiceFactor|assetServiceFactor` to find consumers.
- `applyFloodAssetExposure|applyStructureWeatherDamage` for event callers.
- `assertInfrastructureState` for the invariant caller.
- Directory greps for `lane_culvert_check`/`lane_culvert_check` task assignments
  (delegation/task-assignments: chore labels only, not the asset loop).

## Evidence-class summary

| Class | Used |
| --- | --- |
| source-verified | all material claims |
| committed-artifact | none |
| runtime-probed | none |
| historical | only to flag stale prompt notes |

## Enhancement pass

Re-verified every material claim in this report against current source
(source-verified; no runtime probe, no `bun test`, no lat CLI, no dispatcher
probe). Fixed setup unchanged: seed 42, current ruleset, "standard diversified
farm", 365 days.

- Re-verified: `INFRASTRUCTURE_ASSET_KINDS`, `infrastructureDueDay('field_entrance') = 180`,
  the registration/repair/inspection tools, the risk formulas, the Night pass,
  `infrastructureBlocksField`/`infrastructureFieldGate`/`failedInfrastructureKinds`,
  the storm/flood caps, the NAV pricer, the observation projection and the
  scenario's grain_bin/silo-only opening.
- Corrected: F-FIELD-ENTRANCE-6's example figures are 100x too small (15% of a
  100_000c basis is 15_000c, and repairCost is 15_000c, so repair lifts NAV by
  30_000c for 15_000c cash).
- New: NEW-01 (registration does not enforce the capacity bound or field
  existence; the dispatcher's `runner/dispatcher.ts:1518-1534` invariant check
  returns a generic `VALIDATION_ERROR`/`INVARIANT_VIOLATION` without committing
  state), NEW-02 (`infrastructureOverdueDays` ignores `lastInspectedDay`),
  NEW-03 (asset-only storm damage reports 0c write-down).
- Could not verify: whether the giant `input-schema-fallbacks.json` record admits
  `conditionPct`/`repairCostCents` (the record exceeds the search tool's size
  limit); `dueDay` is confirmed admitted via
  `input-schema-fallbacks.ts:895`.

Queries used in this pass: `infrastructureServiceFactor`, `assetServiceFactor`,
`lastInspectedDay`, `addInfrastructureAsset(`, `projectInfrastructureView`,
`validatePastureAssignment(`, `repair_infrastructure`, `assertStateInvariants`,
plus direct reads of `infrastructure-assets.ts`, `infrastructure-service.ts`,
`tools/registry/infrastructure.ts`, `scheduler/index.ts:875-930`,
`crop-operations.ts:1533-1551`, `housing.ts:498-530`,
`scoring-nav-helpers.ts`, `tile-drainage.ts:175-203`, `observe-views.ts:1840-1881`,
`events.ts:1150-1219`, `automation.ts:490-505`, `power-system.ts:185-224`.

Evidence-class summary: all enhancement claims source-verified; no
committed-artifact, runtime-probed or historical evidence was added.
