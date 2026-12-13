# Stage 6 - Wear, service and breakdown

Verdict: **Partially functional** (source-verified). Finding GB-04 (High).

## Claim under test

Structures age from condition 70; `grain_bin` and `silo` are inspected on days 160 and 210; each failed bin or silo adds a .25 spoilage step via `failedStorageSpoilageFactor`; a missed or failed inspection flips the structure to failed; the multiplier then raises spoilage on every lot inside it; due days are observable alerts; a failed structure cannot silently store at pre-failure rates.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Condition | `StructureState.condition` (storage-state.ts 16); opening 70 (scenario.ts 140) | source-verified |
| Inspection due | `infrastructureDueDay` 47-76 (`grain_bin` 160, `silo` 210); `inspect_infrastructure_asset` (`registry/infrastructure.ts` 234+) | source-verified |
| Failure | `InfrastructureAsset.failed` stamped by inspection/service logic; `failedStorageSpoilageFactor` 1205-1233 returns `min(2, 1 + 0.25)` for one failed asset (`FAILED_BIN_SPOILAGE_STEP` 1190) | source-verified |
| Night consumption | `market-system.ts` 645 multiplies the factor into the prep multiplier for a stored lot | source-verified |
| Store refusal | `store_grain` returns `STRUCTURE_FAILED` when the factor > 1 (storage.ts 2425-2436) | source-verified |
| Observable | `get_infrastructure_status` (`infrastructure.ts` 391), `get_structure_status` (448), storage `riskSummary` | source-verified |
| Storm/repair | `applyStructureWeatherDamage` and `repair_structure`/`repair_infrastructure_asset` (stages 7-8) | source-verified |

## GB-04 (High): the opening hopper bin's failed-structure step is unreachable

The hopper bin has no `infrastructureAssetId` (scenario.ts 136-144). `failedStorageSpoilageFactor(state, 'grain_bin_hopper')` therefore checks an asset literally named `grain_bin_hopper` (`infrastructure-assets.ts` 1209-1227), which does not exist - the opening assets are `grain_bin` and `silo` (scenario.ts 199-200). Consequences:

- a failed `grain_bin` asset never raises the Night multiplier for lots in the hopper bin;
- `store_grain` never returns `STRUCTURE_FAILED` for the hopper bin;
- the advertised ".25 step for each failed structure" is only reachable for structures built later (`buildGrainBinStructure` links asset `grain-bin-hopper`) or if the agent registers an asset with the structure's exact id.

Fix: link the opening bin to `grain_bin` in `scenario.ts`, or make `failedStorageSpoilageFactor` resolve by kind/capacity when unlinked, and keep the store refusal. Positive regression: failing `grain_bin` yields multiplier 1.25 and `STRUCTURE_FAILED` on store. Negative: a healthy asset yields 1 and stores.

## Notes

- The no-id overload `failedStorageSpoilageFactor(state)` does count failed grain_bin + silo assets; the Night and store paths both pass a structure id, which is why the link matters.
