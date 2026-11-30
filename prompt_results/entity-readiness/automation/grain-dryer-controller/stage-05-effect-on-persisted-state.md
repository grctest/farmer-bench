# Stage 5 — Effect on persisted state (`grain_dryer_controller`)

**Gate: pass with Low gap D-F1.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Dryer branch executes | `automation-effects.ts#applyAutomationEffect` (526–527) | source-verified |
| `planDryerBatch`, target moisture 15, bushel cap | `#autoGrainDrying` (382–503), `AUTO_DRYER_TARGET_MOISTURE_PCT` (313), `MAX_DRYER_BUSHELS_PER_CALL` (via drying.ts) | source-verified |
| Fuel priced by `dryerBatchFuelGallons` / `fuelDeliveryCostCents` | `#autoGrainDrying` (417–440, 473–481) | source-verified |
| Provisional fallback with no dryer seam | `#autoGrainDrying` (388–393) | source-verified |

## Complete trace

`autoGrainDrying` plans bounded batches toward the catalog safe-max (fallback `AUTO_DRYER_TARGET_MOISTURE_PCT = 15`) using `planDryerBatch` with night-window hours and `MAX_DRYER_BUSHELS_PER_CALL`; fuel gallons come from `dryerBatchFuelGallons` and are priced by `fuelDeliveryCostCents` (no invented per-night rate or per-point fee). It mutates real lot `moisturePct` (via `clearWetClockIfDry`) and posts a balanced `utilities`/`cash` energy entry (466–495). Guards: insufficient tank → `AUTOMATION_NO_DRYER_FUEL` (441–454); insufficient cash → `AUTOMATION_NO_CASH` (455–465).

**Gap D-F1 [Low]:** capacity and fuel rate read `state.dryer?.capacityBuPerHour ?? PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` and `state.dryer?.fuelLitresPerBu ?? DRYER_FUEL_GALLONS_PER_BU_PER_POINT` (388–393). A controller bought with no `state.dryer` still dries at provisional values; the capability is not tied to a persisted dryer seam. See `findings-and-fixes.md`.

Evidence: source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 5 — Effect on persisted state (`grain_dryer_controller`)** is **mostly functional** against current source. Live symbols for this path include `drying.ts#MAX_DRYING_AIR_TEMP_C`, `automation-effects.ts#autoGrainDrying`, `planDryerBatch`, `dryerBatchFuelGallons`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. Fully functional now: `autoGrainDrying` emits `AUTOMATION_NO_DRYER`, closing D-F1. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
