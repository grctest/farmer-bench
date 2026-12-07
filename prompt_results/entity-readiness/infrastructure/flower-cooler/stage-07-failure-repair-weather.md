# Stage 7 - Inspection, failure, repair and weather

**Verdict: Partially functional.** Failure/repair/weather are live, but the
cold-store flood factors are not wired to the cooler and asset failure does not
reach structure condition.

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Night failure pass | `advanceInfrastructureNight` called live from automation - `src/farmbench/engine/automation.ts:501` (source-verified) |
| Failure mutation | Sets `failed`, `failedYearIndex/Day`, lowers `conditionPct` - `infrastructure-assets.ts:3123-3131` (source-verified) |
| Failure blocks holding | `flowerCoolingGate` checks `asset.failed` - `infrastructure-assets.ts:428-445` (source-verified) |
| Inspect/repair tools | `inspectInfrastructureAsset` (`:876`), `clearLinkedStorageFailure` (`:936`), `repairInfrastructureAsset` (`:964`) (source-verified) |
| Weather damage | `applyStructureWeatherDamage` called from events - `src/farmbench/engine/events.ts:1183`; writes structure condition - `infrastructure-assets.ts:1685-1745` (source-verified) |
| Flood protection tool | `protectAssetsFromFlood` exposed - `src/farmbench/tools/registry/infrastructure.ts:862` (source-verified) |
| **Cold-store flag gap** | `coldStore` is read as `structure.coldStore === true` (`infrastructure-assets.ts:1713`) but is only ever written farm-wide by the power-outage response - `src/farmbench/engine/emergency-response.ts:270-278`; `StructureState` has no such field (`storage-state.ts:11-37`) (source-verified) |

## Trace

Night -> `advanceInfrastructureNight` -> asset failure -> `flowerCoolingGate` refuses
holding and `flowerLotHoldingFailed` forces cull at sale. Repair restores the asset.
The `COLD_STORE_FLOOD_DAMAGE_FACTOR` / `COLD_STORE_FLOOD_PROTECTION_FACTOR` constants
(`infrastructure-assets.ts:130-131`) do not identify the flower cooler: the build
never sets `coldStore`, and after `check_cold_chain` every structure (barn, fence, ...)
is marked cold-store. See F-C6.
