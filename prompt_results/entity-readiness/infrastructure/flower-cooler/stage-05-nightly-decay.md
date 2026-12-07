# Stage 5 - Nightly decay and grade/spoilage

**Verdict: Partially functional.** A live Night caller decays bunches from persisted
temperature/RH and downgrades grade, but a failed cooler asset does not speed decay.

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Night caller | `advanceStoredCropQuality(state.inventory, clock, state.structures)` only when phase is `night` - `src/farmbench/engine/agronomy.ts:2137-2144` (source-verified) |
| Flower branch | Vase-life decay from `storageQuality`, elapsed days, persisted setpoints - `crop-quality.ts:1232-1321` (source-verified) |
| Decay curve | Temperature and humidity penalties, spoilage multiplier - `src/farmbench/engine/flower-quality.ts:153-209` (source-verified) |
| Result persisted | `flowerQuality`, `storageLossPct`, `lastFlowerDecayOrdinal` written back - `crop-quality.ts:1314-1319` (source-verified) |
| Idempotency | `lastFlowerDecayOrdinal >= currentOrdinal` short-circuits - `crop-quality.ts:1243-1248` (source-verified) |
| Spoilage factor | `flowerCoolerSpoilageFactor` returns 1.25 only when `structure.condition <= STRUCTURE_FAILED_CONDITION_PCT` - `infrastructure-assets.ts:1159-1163` (source-verified) |
| **Gap** | Infrastructure failure sets `asset.failed` and lowers `asset.conditionPct`, never `structure.condition` - `infrastructure-assets.ts:3124-3130`; `applyInfrastructureServiceDerates` only rewrites fields - `infrastructure-service.ts:259-288` (source-verified) |

## Trace

Night -> `advanceStoredCropQuality` -> `advanceFlowerQuality`. The `holdingMode` check
(`crop-quality.ts:1259-1264`) and the spoilage factor both read the **structure**
condition, which a failed linked asset does not change. Therefore a cooler whose
`flower_cooler_asset` has `failed: true` still decays bunches as if healthy, while sale
(Stage 6) simultaneously treats the same lot as cull. Weather damage that writes
structure condition (`infrastructure-assets.ts:1685-1745`) does accelerate decay, so
the path is not entirely dead. See F-C5.
