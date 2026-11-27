# Stage 8 — Winter, cold and storm exposure

Persona: seed `farmer-bench-audit-ftw-37`, `standard`, opening `standard`, 365 days / 1460 ticks. Runtime not re-probed.

## Evidence matrix

| Claim | Class | Symbol / location | Gate |
|---|---|---|---|
| `waterFreezeFraction` rises from persisted cold | source-verified | `engine/livestock-reserves.ts#waterFreezeFraction:100-109` (0 at >0°C, 0.25 at 0°C, 0.75 at ≤−5°C, 1 at ≤−15°C) | Effective |
| Live caller recomputes freeze each herd tick | source-verified | `livestock-tick.ts#thermalReserveForHerd:237-245`, called `:735-743` | Executed — PASS |
| Heated trough is a real paid seam | source-verified | `water-operations.ts#installTroughHeater:217-249` | Effective — PASS |
| Rotation refusal uses paddock water, not the water system | source-verified | `grazing.ts#checkRotation:361-394` (`paddock.waterHeated`) | Effective — PARTIAL |
| `checkStockWater` records freeze exposure at zero cost with no effect | source-verified | `water-operations.ts#checkStockWater:252-280` | Effective — FAIL (advisory) |
| In `standard` herd detail, frozen fraction does **not** reduce drinkable water | source-verified | `herdHasTickReserves` `livestock-tick.ts:321-333` (raw quantity only); freeze applied only at `livestock.ts:524-535` for `livestockDetail !== 'herd'` | Effective — FAIL |
| Storm damage changes condition (both utilities) | source-verified | `events.ts:608-616` → `infrastructure-assets.ts:343` | Effective — PASS |
| Flood mitigation reachable and free | source-verified | `tools/registry/infrastructure.ts#protect_flood_assets:540-566` → `infrastructure-assets.ts#protectAssetsFromFlood:432-460` | Reachable — PASS, Effective — PARTIAL |
| Freeze event observable | source-verified | `observe-views.ts:1635-1654`; `foundation.ts:266`; `waterOpsAlerts` at `observe-views.ts:2154` | Observable — PASS |

## Full trace

- **Public tool/action + exact schema.** `manage_water_ops` (`mode:'heat_trough'|'check_stock_water'`, `herdId`, `fieldId`); `manage_livestock action:'water', heated:true` (sets flag for free); `protect_flood_assets` (`assetId: 'fuel_tank,water_system,well,pump'`).
- **Registration / availability predicate.** `waterOpsToolEntries` at `registry.ts:185`; `protect_flood_assets` operations domain; no state predicate requires a flood to be active.
- **Handler.** `installTroughHeater` (`water-operations.ts:217`), `checkStockWater` (`:252`), `protectAssetsFromFlood` (`infrastructure-assets.ts:432`).
- **Engine mutation.** `waterOps.heatedTroughs` seam; `herd.waterQuality.frozenFraction` recomputed each tick from weather; `structure.floodProtected`/`floodSafe` stamps.
- **Scheduler / Night caller.** `advanceWaterOpsNight` resolves frost protection in shared night pass (`lat.md/land-water.md#water-operations`); flood damage resolved at Night (`events.ts:617-637`).
- **Persisted state + invariants.** `waterOps` seam capped (`invariants-extra.ts:920`); `floodProtected` is a boolean on `StructureState` extension (`infrastructure-assets.ts` declare module).
- **Observation / alert.** Herd `drinkablePct` and `heaterEffective` (`observe-views.ts:1635-1654`); freeze forecast is field-only (`observe-views.ts:970-999`).
- **Ledger / NAV settlement.** Heater posts one `repairs` debit; `checkStockWater` posts nothing; flood protection posts nothing; storm/flood damage is a NAV write-down only.
- **Evidence class.** `source-verified`; freeze thresholds are committed code constants.

## Stage verdict

**Partially functional.** Cold physics, heater and storm/flood damage are live, and the freeze readout is observable. But the default `standard` herd path ignores frozen fraction when deciding water refusal (`FTW-04`), rotation refusal is keyed to paddock water rather than the farmstead system, `checkStockWater` is advisory-only (`FTW-13`), and flood protection is free/instant (`FTW-07`).
