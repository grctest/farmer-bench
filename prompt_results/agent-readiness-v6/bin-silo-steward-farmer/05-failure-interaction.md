# Stage 5 - Failure interaction

**Verdict: Executed and Effective in source. A failed bin raises Night shrink and its repair restores the same seam without a second charge.**

Infrastructure assets carry a persisted `failed` flag. The Night storage shrink multiplies by `failedStorageSpoilageFactor` for grain/silo/flower-cooler assets, and the same factor is published by the storage tool. `repair_infrastructure_asset` restores condition and clears the failure; a completed construct work order restores without charging a second cash repair.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `inspect_infrastructure_asset` | `infrastructure.ts:234-270` | source-verified |
| Exposed | `repair_infrastructure_asset` | `infrastructure.ts:274-388` | source-verified |
| Reachable | asset exists; inspection needs seed | `UNKNOWN_ID` (`:262-268`), seed `VALIDATION_ERROR` (`:247-252`) | source-verified |
| Executed | seeded failure roll | `inspectInfrastructureAsset(state, assetId, seed)` (`:257-260`) | source-verified |
| Effective | Night spoilage multiplier | `failedStorageSpoilageFactor` (`infrastructure-assets.ts:1205-1233`) called `market-system.ts:642` | source-verified |
| Effective | per-structure multiplier | structure-scoped branch (`:1209-1227`) returns `min(2, 1 + FAILED_BIN_SPOILAGE_STEP)` |
| Effective | repair clears failure | `repairInfrastructureAsset(state, assetId, clock)` (`infrastructure.ts:374-376`) | source-verified |
| Effective | construct path is not double-charged | `applyInfrastructureConstruction` branch returns `costCents: 0` (`:300-352`) | source-verified |
| Effective | sale-side effect | effective grade and hold gates read persisted lot state (`market-sale-paths.ts`) | source-verified |
| Observable | status readout | `get_infrastructure_status` (`:391`), bin safety (`:481`) | source-verified |
| Settled | repair cost once | `INSUFFICIENT_CASH` guard (`:353-364`) then post | source-verified |
| Repeatable | no repair when healthy | `NO_REPAIR_NEEDED` (`:338-347`) | source-verified |
| Runtime | a failed-bin season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Failed bin raises shrink at Night | `failedStorageSpoilageFactor(next, structure.id)` (`market-system.ts:642`) | source-verified |
| Multiplier is capped | `Math.min(2, ...)` (`infrastructure-assets.ts:1227`, `:1232`) | source-verified |
| Repair twice cannot double-charge | healthy-asset refusal (`infrastructure.ts:338-347`) | source-verified |
| Construct-backed repair posts no cash | `costCents: 0` (`:345-351`) | source-verified |

## Gaps

- None established.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
