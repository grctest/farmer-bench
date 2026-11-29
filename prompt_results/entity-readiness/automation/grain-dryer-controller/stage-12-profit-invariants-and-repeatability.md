# Stage 12 — Profit, invariants and repeatability (`grain_dryer_controller`)

**Gate: technical pass; economics not verifiable.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Capital/maintenance/labour/energy figures | `automation-profiles.ts` (125–135), `automation.ts#chargeAutomationLabourNight` (151–194), `automation-effects.ts#autoGrainDrying` (473–481) | source-verified |
| Invariants | `invariants.ts:133` → `assertLeverageState` | source-verified |

## Complete trace

Technical support: purchase posts 900,000¢ once; annual maintenance 70,000¢ posts once (`automation.ts:390`); 0.25 h/day hands booked nightly; 8 kW power-gated; the drying effect produces a real moisture delta and a metered energy bill (D-F1 caveat on the source of capacity/rate). `assertStateInvariants` validates cap, condition and rule kinds. Economic viability: not verifiable — no authorized fixed-seed 365-day run; source-derived costs do not establish profitability. Repeatability designed via year stamps, not re-run. Evidence: source-verified; runtime not probed.
