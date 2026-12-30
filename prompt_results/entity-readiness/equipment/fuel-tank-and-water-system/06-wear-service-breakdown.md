# 6. Wear, service and breakdown.

## Scope

Both utilities age and can fail: pumps, lines, tank seals and trough heaters. Verify condition decays from use and weather, `applyStructureWeatherDamage` reaches the tank and water system through live callers, a failed water system actually stops stock water, and service actions are reachable with cost/time and an observable specific code.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| `fuel_tank` condition drives a real nightly cost | `applyYardTankLeak` (`src/farmbench/engine/machinery-system.ts:2314`) → `fuelTankLeakSettlement` → `tankLeakLossLitres`: 0 above condition 40, `(40 - condition) * 2` integer litres below 40, priced 850c/L + 1200c/L | source-verified | Passes below condition 40; the opening condition-80 tank does not leak (and leaks net-restored litres — FTW-10). Duplicate formula in `fuelTankLeakLitres` disagrees (FTW-14) |
| Water system condition decays from use/weather | No direct wear path; storms/floods reduce `structure.condition` via `applyStructureWeatherDamage`/`applyFloodAssetExposure` | source-verified | Passes for weather; no working-use decay (no daily service interval) |
| Storm weather damage reaches both utilities | `events.ts:1189` calls `applyStructureWeatherDamage` with `assetIds` and no `structureIds`/`fieldId`, so all structures (including tank/water) are damaged (up to 40 pts/event) | source-verified | Passes when a structure-damage storm/fire/derecho/blizzard/winter_storm triggers |
| Flood exposure reaches both utilities | `events.ts:1217` `applyFloodAssetExposure` on an open flood night (up to 15 pts/event, per event id) | source-verified | Passes |
| A failed water system stops stock water | `waterSystemStatus.failed = condition <= 0 || pump/well factor <= 0`; supply 0 | source-verified | Partially: only at condition 0, not the shared 20-point threshold (FTW-02). Pump/well infra failures do zero supply |
| Failed water observable with a specific code | `WATER_SYSTEM_FAILED`, `STOCK_WATER_PUMP_FAILED`, `STOCK_WATER_FROZEN` in `livestock-tick.ts` | source-verified | Passes, but `WATER_SYSTEM_FAILED` fires only at condition 0 |
| Tank failure breaks fuel supply | A tank at condition 0 still allows yard delivery and refuel (capacity comes from a constant) | source-verified | **Fails** — FTW-01: the tank structure never gates supply |
| Service/repair reachable with cost | `repair_structure` at resale-proportional cost, capped 25 pts; `manage_livestock water repair` full restore | source-verified | Reachability blocked for opening utilities (FTW-03) |
| Wear invariant covers fuel/water records | `assertStructures`, `assertStorageAssignments`, `assertWaterOpsState` | source-verified | Passes for shape/capacity; no litres-conservation invariant beyond the capacity check |

## End-to-end trace

- **Exposed**: weather events are automatic; `repair_structure`, `manage_livestock water repair`, `repair_infrastructure_asset` (pump/well) and `protect_flood_assets`.
- **Reachable**: storms/floods are seeded calendar events; repair reachability depends on construct order (FTW-03).
- **Executed**: `events` Night/phase tick applies damage → `applyStructureConditionWrite` recomputes resale from the stable basis; Night `applyYardTankLeak` prices the weep once per day.
- **Effective**: condition and resale fall; the water reserve supply falls only at condition 0; the tank leaks cash but its litres are restored.
- **Observable**: notices `... damaged N structures` with `repair_structure`, `FUEL_TANK_LEAK`, `get_structure_status` shows stormDamagePct/cause.
- **Settled**: leak costs post through `postFuelTankLeakCostOnce` (once per year/day); storm damage posts no cash (NAV write-down only).
- **Repeatable**: damage accumulates (capped at lost condition) and resets on repair to 100.

## Findings

- FTW-01 (Critical), FTW-02 (High), FTW-03 (High), FTW-10 (Low).

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: **partially functional** — weather damage and leak cost are live; water failure threshold and tank supply gating are not.
