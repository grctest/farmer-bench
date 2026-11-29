# Stage 12 — Profit, invariants and repeatability (`irrigation_controller`)

**Gate: technical partial; economics not verifiable.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Capital/maintenance/labour figures | `automation-profiles.ts` (113–124), `automation.ts#chargeAutomationLabourNight` (151–194) | source-verified |
| Real tuning effect absent at runtime | `boundAssetIdsForRules:323`, `applyAutomationEffect` caller only `executeAutomationAsset` | source-verified |
| Invariants | `invariants.ts:133` → `assertLeverageState` | source-verified |

## Complete trace

- **Technical support:** partial. Purchase/maintenance/labour/power post correctly and the work-order path can deliver water after `activate_work_order`, but the controller's own +2 uniformity effect is unreachable (I-F1), so a "standing rule with no executed effect" condition applies to the controller itself.
- **Economic viability:** not verifiable. No fixed-seed 365-day dispatcher run was authorized; source-derived costs (1,200,000¢, 90,000¢/yr, 2 kW, 0.25 h/day hands) do not establish entity profitability.
- **Repeatability:** year stamps and rule state persist by design; not re-run. `assertStateInvariants` validates cap, condition and rule kinds.
- **Evidence:** source-verified; runtime not probed.
