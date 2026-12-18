# Stage 6 — Wear, service and breakdown

**Verdict: Partially functional**

## Claim under test

The store ages: ventilation/doors/insulation fail; a failed structure spoils contents faster; condition decays with use/weather; a due inspection or failed ventilation is observable and consequential; a repair cannot be claimed twice and a broken cellar cannot be relabelled as good.

## Complete trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed | `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `failedStorageSpoilageFactor`, `rootStructureConditionFactor`, `structureProvidesService` are engine authorities with live callers (`events.ts#applyStructureWeatherDamage` line 1189; `market-system.ts#failedStorageSpoilageFactor` line 631; `crop-quality.ts#rootStructureConditionFactor` line 1496). | source-verified |
| Reachable | Storms/structure-damage events call `applyStructureWeatherDamage` with no `structureIds`, so all `state.structures` (including `ROOT-STORAGE-n`) are exposed; condition falls, `resaleValueCents` is written down via `applyStructureConditionWrite`, and `stormDamagePct` accumulates (`events.ts:1177–1195`; `infrastructure-assets.ts#applyStructureWeatherDamage:1307–1359`). | source-verified |
| Reachable (flood) | `applyFloodAssetExposure` walks all structures and reduces condition/stamps `cause: 'flood'`; `COLD_STORE_FLOOD_DAMAGE_FACTOR = 0.5` is applied only when `structure.coldStore === true`. | source-verified |
| Effective | `rootStructureConditionFactor(condition) = 1 + (100 − condition)/100`, so a cellar at the failed threshold (≤20) spoils roots at ≥1.8× and at condition 0 at 2×. This is applied to the root lot's Night `monthlyLoss` when the lot has a `storageStructureId` (`crop-quality.ts:1486–1506`). **RC-04 (failed structure spoils root stores) is resolved in current source.** | source-verified |
| Observable | Observation publishes `condition`, `stormDamagePct`, `floodProtected`, `prepFreshDaysRemaining` for every structure and flags structures with `condition ≤ STRUCTURE_FAILED_CONDITION_PCT (20)` (`observe-views-slices.ts#grainStorageView:134–154`; `observe-views.ts:2572`). `configure_root_store` returns a `ROOT_STORAGE_SETTING_OUT_OF_BAND` alert when ventilation is off. | source-verified |
| Invariant | `assertStorageAssignments` checks a lot's stored structure exists; a failed cellar is not relabelled good by a caller because `condition`/`stormDamagePct` are state fields, not arguments. Repair clears `stormDamagePct` only at full condition and sets `constructReady: false` to stop a second claim (`machinery-repair.ts#repair_structure:602–618`). | source-verified |

## Defects / caveats

- **RC-COLD-FLOOD-FLAG (Low):** `coldStore: true` is set only by the emergency `check_cold_chain` action (`emergency-response.ts:282`), never by `build_root_storage` or `findOrCreateRootStructure`. Therefore `COLD_STORE_FLOOD_DAMAGE_FACTOR` — advertised in the prompt's implementation notes as a root/cold-store authority — never reduces flood damage on a built root cellar. Flood mitigation itself remains reachable via `protect_flood_assets`.
- Condition **decay from ordinary use** (ventilation hours, repeated loading) is not modelled for root stores; condition only falls from storm/flood events. The prompt asks for "condition decays with use and weather" — weather is present, use-driven wear is not a live root-store caller. Interpreted as Low (localized to this entity).

## Evidence matrix

| Symbol | Role | Class |
|---|---|---|
| `applyStructureWeatherDamage` | storm condition/write-down | source-verified |
| `applyFloodAssetExposure`, `COLD_STORE_FLOOD_DAMAGE_FACTOR` | flood damage / cold-store factor | source-verified |
| `rootStructureConditionFactor` | failed cellar spoils roots | source-verified |
| `failedStorageSpoilageFactor` | grain/silo only (no root role) | source-verified |
| `observe-views-slices.ts#grainStorageView` | condition/damage disclosure | source-verified |

Back to the [pack index](README.md).
