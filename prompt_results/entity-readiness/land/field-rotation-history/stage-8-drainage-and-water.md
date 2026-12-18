# Stage 8 — Drainage and water interaction (field history)

**Verdict: Fully functional** [source-verified]. Runtime not re-probed. Drainage changes the field's persisted water state, which gates what can be worked and harvested into history; blowouts are visible and repairable.

## Gate classification

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_drainage_status`, `repair_tile`, `manage_water_ops` block/unblock, tile install tool registered once each. |
| Reachable | Pass | Install requires cash; block/unblock and repair gated by field drainage state. |
| Executed | Pass | `installTile`, `applyTileBlowout`, `repairTileBlowout`, `drainageNightEffects` all have live callers. |
| Effective | Pass | Waterlogging factor and trafficability gain change yield/trafficability reads. |
| Observable/recoverable | Pass | `get_drainage_status` publishes tile condition, effective capacity, blowout odds; `repair_tile` names the recovery tool. |
| Settled/durable | Pass | `FieldDrainage` persisted; `assertDrainageState` bounds design and gain to 0..0.25. |
| Repeatable/economical | Pass (technical) | Night effects recompute each day; repair cost 8% of install; economics not probed. |

## Evidence matrix

| Claim | Source symbol | Class | Notes |
|---|---|---|---|
| `installTile` / `DEFAULT_TILE_SYSTEM` (15 m, 1.1 m, 12 mm/day, 95,000¢/acre) | `tile-drainage.ts#DEFAULT_TILE_SYSTEM:70`, `#installTile:145/163`; caller `registry/field-work.ts:1422` | source-verified | Published constant, not caller-tunable economics |
| `tileDrainageForSoilWater` | `tile-drainage.ts:230`; callers `agronomy-field-weather.ts:312`, `drainageNightEffects:754` | source-verified | Live flux path |
| `drainedWaterloggingFactor` WFPS 0.55–0.8 | `tile-drainage.ts:294`; caller `agronomy.ts:1823` | source-verified | Improves water yield condition |
| `drainageTrafficabilityGain` cap 0.25 | `tile-drainage.ts:369`, `:421`; `assertDrainageState` | source-verified | Reopens drained fields sooner |
| `tileBlowoutProbability` / `applyTileBlowout` / `repairTileBlowout` (8% install) | `tile-drainage.ts:466,573,592`; callers `agronomy-field-weather.ts:98,188`, `registry/infrastructure.ts:1088`, `crop-interventions.ts:189` | source-verified | Failure and repair live |
| `drainageNightEffects` | `tile-drainage.ts:750`; caller `automation.ts:357` | source-verified | Nightly water-state update |
| Failed outlet visible/repairable | `effectiveDrainageCoefficientMmPerDay` with blocked-outlet derate (`tile-drainage.ts`), `registry/infrastructure.ts#get_drainage_status:956` | source-verified | `setOutletBlocked` via `manage_water_ops` |

## Complete trace

- **Public tool/action & schema:** `get_drainage_status` (fieldId, drainage reads), `repair_tile` (fieldId), tile install work order, `manage_water_ops` block/unblock outlet.
- **Registration & availability predicate:** `registry/infrastructure.ts:956/1088`, `registry/field-work.ts:1422`; cash/field-state gates; single registrations.
- **Handler:** `get_drainage_status.invoke` reads persisted `field.drainage`; repair calls `repairTileBlowout`; block/unblock calls `setOutletBlocked`.
- **Engine mutation:** `field.drainage` (water mm, condition, blowout, blocked outlet, trafficability gain) and `field.soil` water via flux.
- **Scheduler/Night caller:** `automation.ts#advanceDrainageNight` → `drainageNightEffects`; blowout roll in `agronomy-field-weather.ts:188`.
- **Persisted state & invariants:** `FieldState.drainage`; `assertDrainageState` (design envelope, gain 0..0.25).
- **Observation/alert:** `get_drainage_status` and night failure notices carrying asset ids/kinds and repair tool (`infrastructure-service.ts#infrastructureFieldGate`).
- **Ledger/NAV settlement:** install and repair costs posted once via work-order settlement; drainage affects yield/trafficability, not a separate NAV bucket.
- **Exact source symbols:** `tile-drainage.ts#installTile`, `#DEFAULT_TILE_SYSTEM`, `#tileDrainageForSoilWater`, `#drainedWaterloggingFactor`, `#drainageTrafficabilityGain`, `#tileBlowoutProbability`, `#applyTileBlowout`, `#repairTileBlowout`, `#drainageNightEffects`; `registry/infrastructure.ts#get_drainage_status`.
