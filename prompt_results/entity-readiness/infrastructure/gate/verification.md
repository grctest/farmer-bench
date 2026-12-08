# Verification — gate

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current**
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed**. No `bun test`, no check chain, no model provider, no dispatcher probe, no lat CLI (not installed).

## What was verified (source-verified)

- `gate` is in `INFRASTRUCTURE_ASSET_KINDS`; `infrastructureDueDay('gate') = 140`; registration cost 100,000c; repair cost 15,000c.
- `addInfrastructureAsset` stamps `registeredYearIndex`, takes an engine-supplied due day, rejects duplicate ids.
- `assertInfrastructureState` bounds dueDay 1–365, condition 0–100, <= 100 assets, unique ids, valid field refs, complete inspection/failure dates.
- `inspectInfrastructureAsset` risk formula and seeded `machinery` / `infrastructure:<id>` draw; failure stamps without changing condition.
- `advanceInfrastructureNight` risk formula, `machinery` / `infrastructure-night:<year>:<id>` draw, −15 on failure, due-notice stamping, failed/due notices with enabling tools; called from `automation.ts:501`.
- `repairInfrastructureAsset` restores 100/`failed:false`, posts one ledger entry, is idempotent; tool guards `NO_REPAIR_NEEDED`/`INSUFFICIENT_CASH`.
- `applyInfrastructureConstruction` idempotent on `lastConstructWorkOrderId`, gains at most 10; no cash.
- `infrastructureBlocksField` restricts to `DRAINAGE_ASSET_KINDS`; `failedInfrastructureKinds` feeds `validatePastureAssignment`.
- Theft is live: `THEFT_UPLIFT_BY_ASSET.gate = 0.2` → `theftExposureFactor` → `theftDeterrenceFactor` → `theftNight`.
- Storm cap 40 and flood cap 15 apply to assets with per-event stamps.
- NAV is condition-priced at the registration basis with one `repairCostCents` write-down while failed, restored on repair.
- Observation projection includes an `assets` array (`observe-views.ts:1873`); the prompt's "no assets array" caveat is stale.

## What could not be verified

- Any runtime success/failure of a dispatcher path (no probe).
- Theft frequency/severity and therefore gate profitability.
- A second-year run and 365-day terminal state.
- Full market consumption of `failedStorageSpoilageFactor` (import verified, path not re-probed; not material for a gate).

## Queries / commands used

`rg` was unavailable; equivalent searches used the repository grep tool and `grep`/`python3` on the JSON fallback. Patterns:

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

## Enhancement pass

Re-verified every finding against current source (no bash, no harness, no lat CLI;
runtime not re-probed).

- **Re-verified in source:** F-01 (`infrastructure-assets.ts:708-748,2949-2954`;
  `registry/infrastructure.ts:123-203`), F-02 (`infrastructure-service.ts:227-288`),
  F-03 (`infrastructure-service.ts:103-115`), F-04 (`registry-work-orders.ts:407-432`;
  `registry/infrastructure.ts:294`), F-05 (`housing.ts:515-521`), F-06
  (`infrastructure-assets.ts:1264-1357`), F-07 (`observe-views.ts:1873-1881`), F-09
  (`input-schema-fallbacks.ts:193`; `registry/infrastructure.ts:216-218`).
- **Partially re-verified:** F-08 - the handler half (ignored `dueDay`/`conditionPct`/
  `repairCostCents`, `ignoredArgs` echo) is source-verified (`registry/infrastructure.ts:170-191`);
  the schema-admission half cites the minified `input-schema-fallbacks.json`, whose records
  exceed the read/grep limits available in this pass, and the TS override at
  `input-schema-fallbacks.ts:192` lists only `assetId`/`asset_id`/`kind`.
- **Could not be re-verified:** any runtime dispatcher path, theft frequency and gate
  profitability, a second-year run (unchanged; no probe authorized).
- **Queries used:** Grep for `infrastructureServiceFactor`, `fieldInfrastructureServiceFactor`,
  `\.infrastructureServiceFactor`, `applyInfrastructureConstruction`,
  `construct_infrastructure`, `register_infrastructure_asset`, `coldStore`; direct reads of
  the cited ranges.
- **Evidence-class summary:** source-verified 9 + 1 new; committed-artifact 0;
  runtime-probed 0; historical 0. Dispositions: confirmed 9, corrected 0, invalidated 0,
  new 1 (NEW-01).
