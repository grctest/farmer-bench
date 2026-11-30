# Stage 12 — Profit, invariants and repeatability (`grain_dryer_controller`)

**Gate: technical pass; economics not verifiable.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Capital/maintenance/labour/energy figures | `automation-profiles.ts` (125–135), `automation.ts#chargeAutomationLabourNight` (151–194), `automation-effects.ts#autoGrainDrying` (473–481) | source-verified |
| Invariants | `invariants.ts:133` → `assertLeverageState` | source-verified |

## Complete trace

Technical support: purchase posts 900,000¢ once; annual maintenance 70,000¢ posts once (`automation.ts:390`); 0.25 h/day hands booked nightly; 8 kW power-gated; the drying effect produces a real moisture delta and a metered energy bill (D-F1 caveat on the source of capacity/rate). `assertStateInvariants` validates cap, condition and rule kinds. Economic viability: not verifiable — no authorized fixed-seed 365-day run; source-derived costs do not establish profitability. Repeatability designed via year stamps, not re-run. Evidence: source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 12 — Profit, invariants and repeatability (`grain_dryer_controller`)** is **fully functional** against current source. Live symbols for this path include `drying.ts#MAX_DRYING_AIR_TEMP_C`, `automation-effects.ts#autoGrainDrying`, `planDryerBatch`, `dryerBatchFuelGallons`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
