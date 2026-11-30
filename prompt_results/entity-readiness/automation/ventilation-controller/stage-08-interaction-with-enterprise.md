# Stage 8 — Interaction with the enterprise it serves (`ventilation_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Ventilation scope is confinement/herd | `automation-effects.ts#autoVentilation` (284–289) | source-verified |
| Health delta is persisted herd state | `#autoVentilation` (293–302) | source-verified |
| Control Night is a no-op | `automation.ts#runNightAutomations` (384–391, 627–641) | source-verified |

## Complete trace

- **Control case (source-derived):** with no assets, no enabled rules, no power seam and no drainage/waste/infrastructure state, `advanceSuccessionNight`, `advanceInfrastructureNight`, `advanceDrainageNight`, `advanceWasteInspectionNight`, `chargeAutomationAnnualMaintenance`, `chargeAutomationLabourNight` and `advancePowerNight` each return state unchanged; `runNightAutomations` produces no execution for the controller.
- **Named downstream read:** the persisted `healthPct` delta is consumed by herd health/welfare reads (the `healthPct` field is the shared signal; `+0.5` is added in `autoVentilation`). Unlike the feeder (`inventory −2 kg/head` → `feedReserveKg +2 kg/head`) and milker (`missedMilkings:0`/`lastMilkDay`) seams, ventilation's effect is a health-signal delta, which is the published effect for this asset.
- **Failed/unpowered:** `assetForRule` excludes worn assets (304) and the loops gate on power (547/601), so a failed or unpowered controller emits a specific reason (`no_execution_seam`, `power_unavailable`) and does not leave the herd silently treated — the advisory notice names the enabling tool.
- **Evidence:** source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 8 — Interaction with the enterprise it serves (`ventilation_controller`)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `useAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoVentilation`, `power-system.ts#GENERATOR_REGISTRATION_KW`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
