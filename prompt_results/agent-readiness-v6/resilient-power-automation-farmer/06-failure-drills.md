# Stage 6 - Failure drills

**Verdict: Executed and Effective in source. A failed asset blocks the seam that depends on it and repair restores it.**

Failure is modelled as a persisted `failed` flag (and condition) on infrastructure assets. Consumers gate on it rather than on a caller label: irrigation orders are refused when a well or pump on the field has failed, pasture assignment is refused when any field asset failed, storage shrink is multiplied when a bin/silo has failed, and generator backup is derated when the generator asset failed. `repair_infrastructure_asset` restores condition and clears the failure through the same state.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `inspect_infrastructure_asset` | `infrastructure.ts:234` | source-verified |
| Exposed | `repair_infrastructure_asset` | `infrastructure.ts:274` | source-verified |
| Exposed | `get_bin_safety_status` | `infrastructure.ts:481` | source-verified |
| Exposed | irrigation/housing tools | `field-work-irrigation-gates.ts`, `housing.ts` | source-verified |
| Reachable | asset must exist; inspection needs the run seed | `UNKNOWN_ID` (`infrastructure.ts:262-268`), `VALIDATION_ERROR` without seed (`:247-252`) | source-verified |
| Executed | inspection rolls a seeded failure | `inspectInfrastructureAsset(state, assetId, seed)` (`infrastructure.ts:257-260`) | source-verified |
| Effective | failed well/pump blocks irrigation | `assertIrrigationOrderGates` (`field-work-irrigation-gates.ts:30-65`), code `IRRIGATION_ASSET_FAILED` with `enablingTool: repair_infrastructure_asset` | source-verified |
| Effective | failed barn/field asset blocks pasture assignment | `validatePastureAssignment` (`housing.ts:581-602`), code `PASTURE_ASSET_FAILED` | source-verified |
| Effective | failed bin/silo raises Night shrink | `failedStorageSpoilageFactor` (`infrastructure-assets.ts:1205-1233`), caller `market-system.ts:642` | source-verified |
| Effective | failed generator disables backup | `generatorInfrastructureFactor` (`power-system.ts:124-135`) | source-verified |
| Effective | repair restores the seam | `repairInfrastructureAsset(state, assetId, clock)` (`infrastructure.ts:374-376`), or construct path with no second charge (`:300-352`) | source-verified |
| Observable | status readout | `get_infrastructure_status` (`infrastructure.ts:391`), bin safety (`:481`) | source-verified |
| Settled | repair cost posts once | `INSUFFICIENT_CASH` guard (`:353-364`), then repair posts | source-verified |
| Repeatable | repair then fail again | asset remains registered with a new condition/due day | source-verified |
| Runtime | an outage plus failure season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| A failed well/pump stops an irrigation order | `assertIrrigationOrderGates` (`field-work-irrigation-gates.ts:46-65`) | source-verified |
| A failed bin increases spoilage | `FAILED_BIN_SPOILAGE_STEP` in `failedStorageSpoilageFactor` (`infrastructure-assets.ts:1227-1232`) | source-verified |
| Repair is charged only when needed | `NO_REPAIR_NEEDED` (`infrastructure.ts:338-347`) | source-verified |
| Construct-backed repair does not double-charge | work-order branch returns `costCents: 0` (`:300-352`) | source-verified |
| Failed asset kinds are scoped by field | `failedInfrastructureKinds` (`infrastructure-assets.ts:1236-1247`) | source-verified |

## Gaps

- None established.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
