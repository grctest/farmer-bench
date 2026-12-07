# Verification — fence

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current**
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed**. No `bun test`, no check chain, no model provider, no dispatcher probe, no lat CLI (not installed).

## What was verified (source-verified)

- `fence` is in `INFRASTRUCTURE_ASSET_KINDS`; `infrastructureDueDay('fence') = 140`; registration cost 100,000c; repair cost 15,000c.
- `addInfrastructureAsset` stamps `registeredYearIndex`, accepts an engine-supplied due day, rejects duplicate ids.
- `assertInfrastructureState` bounds dueDay 1–365, condition 0–100, <= 100 assets, unique ids, valid field refs, complete inspection/failure dates.
- `inspectInfrastructureAsset` risk formula and seeded `machinery` / `infrastructure:<id>` draw; failure stamps without changing condition.
- `advanceInfrastructureNight` risk formula, `machinery` / `infrastructure-night:<year>:<id>` draw, −15 condition on failure, due-notice stamping, failed/due notices with enabling tools; called from `automation.ts:501`.
- `repairInfrastructureAsset` restores 100/`failed:false`, posts one ledger entry, is idempotent on a second call; tool guards `NO_REPAIR_NEEDED` and `INSUFFICIENT_CASH`.
- `applyInfrastructureConstruction` is idempotent on `lastConstructWorkOrderId` and gains at most 10 points; no cash posted.
- `infrastructureBlocksField` restricts to `DRAINAGE_ASSET_KINDS`; `failedInfrastructureKinds` is consumed by `validatePastureAssignment` (field-work, leases, housing).
- Theft consequence is live: `THEFT_UPLIFT_BY_ASSET.fence = 0.35` → `theftExposureFactor` → `theftDeterrenceFactor` → `theftNight`.
- Storm cap 40 and flood cap 15 apply to assets; per-event stamps prevent double charging.
- NAV is condition-priced at the registration basis, with one `repairCostCents` write-down while failed, restored on repair.
- Observation projection includes an `assets` array (`observe-views.ts:1873`) - the prompt's "no assets array" caveat is stale.

## What could not be verified

- Any runtime success/failure of a dispatcher path (no probe).
- Actual theft frequency/severity and therefore fence profitability.
- A second-year run and 365-day terminal state.
- Whether the market sale side fully consumes `failedStorageSpoilageFactor` (import verified, path not re-probed) - not material for a fence.

## Queries / commands used

`rg` was unavailable in this environment; equivalent searches used the repository grep tool and `grep`/`python3` on the JSON fallback. Patterns:

- `INFRASTRUCTURE_ASSET_KINDS|infrastructureDueDay|infrastructureRegistrationCostCents|CONSTRUCT_CONDITION_GAIN_PCT|MAX_STORM_STRUCTURE_DAMAGE_PCT|MAX_FLOOD_EXPOSURE_DAMAGE_PCT|STRUCTURE_DAMAGE_EVENT_IDS|FAILED_BIN_SPOILAGE_STEP`
- `infrastructureBlocksField|failedInfrastructureKinds|infrastructureFieldGate|fieldInfrastructureServiceFactor|infrastructureServiceFactor|infrastructureKindFactor|drainageAssetServiceFactor|assetServiceFactor`
- `advanceInfrastructureNight|applyInfrastructureConstruction|applyStructureWeatherDamage|STRUCTURE_DAMAGE_EVENT_IDS`
- `validatePastureAssignment|theftExposureFactor|failedPerimeterAssetIds|theftDeterrenceFactor`
- `'fence'|"fence"|'gate'|"gate"`
- `register_infrastructure_asset|inspect_infrastructure_asset|repair_infrastructure_asset|get_infrastructure_status|construct_infrastructure`

## Evidence-class summary

| Class | Count (material claims) |
| --- | --- |
| source-verified | all findings and stage traces |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 (prompt caveat treated as stale against current source) |
