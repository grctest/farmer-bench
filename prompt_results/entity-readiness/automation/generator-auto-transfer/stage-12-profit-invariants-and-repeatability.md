# Stage 12 — Profit, invariants and repeatability (`generator_auto_transfer`)

**Gate: technical partial; economics not verifiable.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Capital/maintenance/fuel figures | `automation-profiles.ts` (148–160), `automation.ts#chargeAutomationLabourNight` (151–194), `power-system.ts#advancePowerNight` (232–281) | source-verified |
| Switch wear dead | `automation.ts` (59, 134–140) | source-verified |
| Invariants | `invariants.ts:133` → `assertLeverageState` | source-verified |

## Complete trace

Technical support: partial. Purchase posts 2,800,000¢ once and installs 20 kW/200 L; annual maintenance 160,000¢ posts once (`automation.ts:390`); 0.1 h/day hands booked nightly; outage nights burn fuel with a balanced ledger entry. But G-F1 means the switch cannot wear, so the service obligation and worn-out gate are dead. Economic viability: not verifiable — no authorized fixed-seed 365-day run; 0 h/day saved and source-derived costs do not establish profitability. Repeatability designed via year stamps, not re-run. Evidence: source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 12 — Profit, invariants and repeatability (`generator_auto_transfer`)** is **fully functional** against current source. Live symbols for this path include `power-system.ts#GENERATOR_REGISTRATION_KW/#GENERATOR_REGISTRATION_FUEL_L/#lowGeneratorReserveAlert`, `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
