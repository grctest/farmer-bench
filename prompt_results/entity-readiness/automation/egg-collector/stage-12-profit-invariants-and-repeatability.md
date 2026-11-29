# Stage 12 — Profit, invariants and repeatability (`egg_collector`)

**Gate: technical pass; economics not verifiable.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Capital/maintenance/labour figures | `automation-profiles.ts` (136–147), `automation.ts#chargeAutomationLabourNight` (151–194) | source-verified |
| Egg lot value basis | `automation-effects.ts#autoEggCollection` (168) | source-verified |
| Invariants | `invariants.ts:133` → `assertLeverageState` | source-verified |

## Complete trace

Technical support: purchase posts 3,200,000¢ once; annual maintenance 200,000¢ posts once (`automation.ts:390`); 0.5 h/day hands booked nightly; 2 kW power-gated; the collector produces a real graded egg lot with a balanced ledger (E-F1 caveat on the valuation basis). `assertStateInvariants` validates cap, condition and rule kinds. Economic viability: not verifiable — no authorized fixed-seed 365-day run; source-derived costs do not establish profitability. Repeatability designed via year stamps, not re-run. Evidence: source-verified; runtime not probed.
