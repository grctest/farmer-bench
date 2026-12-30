# 03 Operation

## Scope

Trace `manage_water_ops action=outlet|block|unblock` and the live agronomy soil-water path;
verify controlled-drainage retention, actual drainage, trafficability, and Night effects
rather than stored settings alone.

## Evidence matrix

| Gate | Exact source | Result | Class |
|---|---|---|---|
| Registration | `waterOpsToolEntries` (`water-operations.ts`) order 105.1, domain `water`, action `manage_water`, phase `'M/A/E'`, `WATER_OPS_ACTIONS` = frost/trough/heater/pivot/outlet/block/unblock/status/winterise | one entry, provider-visible (**source-verified**) | source-verified |
| Schema | `schemaWithExtraArgs('manage_water_ops','water',…)`; `action` and `verb` carry the action enum; `mode` accepted as a string; no required-alternative groups | handler validates `mode`/`fieldId` (**source-verified**) | source-verified |
| `outlet` validation | `mode !== 'free' && mode !== 'controlled'` → `VALIDATION_ERROR`; then `setDrainageOutlet(state, fieldId, mode)` | exact modes enforced in handler (**source-verified**) | source-verified |
| `outlet` engine mutation | `water-operations.ts#setDrainageOutlet` writes `drainage.outletControl = mode`, `drainage.outletSetDay = clock.day`; unknown field → `UNKNOWN_FIELD`; missing drainage → `NOT_FOUND` with `enablingTool:'install_tile'` | persisted (**source-verified**) | source-verified |
| `block`/`unblock` | `setDrainageBlocked(state, fieldId, boolean)` → `setOutletBlocked(field.drainage, blocked)`; missing drainage → `NOT_FOUND` + `install_tile` | persisted; returns `enablingTool` for the inverse action (**source-verified**) | source-verified |
| Effective coefficient | `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` = `design × condition × (blowout?0.15:1) × (blocked?0.25:1) × outletControlFactor × assetServiceFactor`; `outletControlFactor` calls `controlledDrainageRetention(field, field.outletSetDay ?? 0)` (age 0 ⇒ 0.35 retention ⇒ ×0.65) | consumed by `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `tileReopensField`, `get_drainage_status`, observation (**source-verified**) | source-verified |
| Live retention | `agronomy-field-weather.ts#settleFieldWeatherAndSoil` calls `controlledDrainageRetention(field.drainage, completedClock.day, {waterMm, fieldCapacityMm})`; wetness at/above field capacity forces retention 0 (release); otherwise `min(0.6, 0.35 + min(age,30)/100)` | live per tick (**source-verified**) | source-verified |
| Live drainage | `tileDrainageForSoilWater({field: drainage, waterMm, fieldCapacityMm, drainageRetentionFactor, hours:6})` → `excess = max(0, water − FC×(1−retention))`, `min(excess, effective × 6/24)`; passed as `tileDrainageMm` to `updateSoilWithFlux`, plus `drainageRetentionFactor` also scales gravity drainage | soil water actually falls; sole writer of tile drainage to soil (**source-verified**) | source-verified |
| Night effects | `automation.ts#runNightAutomations` → `advanceDrainageNight` → `drainageNightEffects` → persists `trafficabilityGain`, `pondDepthMm`, condition decay, annual maintenance; `DRAINAGE_NIGHT` notice emitted from the agronomy flux | live Night caller (resolved TD-03) (**source-verified**) | source-verified |
| Trafficability | `agronomy.ts#createAgronomySystem` computes `trafficable = !flood && (isTrafficable(soil) || tileReopensField(...))` and persists `field.trafficable` | tile state reaches the field trafficability flag (**source-verified**) | source-verified |
| Observation | `get_drainage_status` returns `outletControl`, `outletBlocked`, `outletSetDay`, `retentionPct`, `effectiveDrainageMmPerDay`, `infrastructureServiceFactor`; observation `drainageRetentionReadout` exposes fraction + basis + `enablingTool: manage_water_ops` | visible (**source-verified**) | source-verified |
| Ledger / NAV | outlet/block/unblock post 0 cents; tile NAV priced by `fieldTileValueCents` using effective/design ratio | no extra cash; blocked/blown tiles reduce NAV (**source-verified**) | source-verified |
| Invariants | `assertDrainageState` bounds condition, trafficability gain and tile design | persisted values validated every tick (**source-verified**) | source-verified |

## Trace

`manage_water_ops action=outlet` → dispatcher phase/validation → `setDrainageOutlet` → persisted
`outletControl`/`outletSetDay` → next agronomy tick: `controlledDrainageRetention` computes the
live retention (with current day and wetness) → `tileDrainageForSoilWater` → `updateSoilWithFlux`
removes `tileDrainageMm` → `drainedWaterloggingFactor` and `tileReopensField` read the resulting
soil and drainage → `field.trafficable` and yield stress change → Night `advanceDrainageNight`
persists `trafficabilityGain`. Every link is a live caller; the stored setting alone is not the
only effect. (**source-verified**)

## Findings touching this stage

- **TD-06 (Medium)** — `effectiveDrainageCoefficientMmPerDay` / `outletControlFactor` pass
  `field.outletSetDay ?? 0` as the day, so the published capacity for a controlled outlet is
  always fixed at the day-0 retention (0.35) even though the live agronomy path grows retention
  to 0.6 with age. The readout disagrees with the live threshold. (**source-verified**)
- **TD-07 (Low)** — repair does not clear the persisted `trafficabilityGain`, so
  `tileReopensField` can still see the pre-repair (blown-out) gain until the next Night.
  (**source-verified**)
- **TD-02 (High)** — the live `field.trafficable` this stage produces is not honored by the
  `plant_field` / `start_work_order` booking gates (see 06-field-payoff). (**source-verified**)

## Status

- Evidence class: **source-verified** only
- Runtime probe: not performed
- Outcome: outlet/block/unblock change the live soil-water path; reported effective capacity is
  partly stale (TD-06).

