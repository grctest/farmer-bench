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
