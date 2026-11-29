# Stage 12 — Profit, invariants and repeatability (`ventilation_controller`)

**Gate: technical pass; economics not verifiable from source.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Capital / maintenance / labour figures are profile-derived | `automation-profiles.ts` (102–112), `automation.ts#chargeAutomationLabourNight` (151–194) | source-verified |
| Real effect exists when bound and powered | `automation-effects.ts#autoVentilation` (280–310) | source-verified |
| Invariants hold across tick | `invariants.ts#assertStateInvariants` (133 → `assertLeverageState`) | source-verified |
| 365-day fixed-seed profitability | — | not re-probed |

## Complete trace

- **Technical support:** the loop reconciles in source: purchase posts 1,800,000¢ once; annual maintenance (120,000¢) posts once per year via `chargeAutomationAnnualMaintenance`; 0.25 h/day of still-required hands is booked nightly by `chargeAutomationLabourNight` at `DIRECT_LABOUR_CENTS_PER_HOUR`; 4 kW is gated by `powerAvailable`; the +0.5 health effect mutates real herd state. `assertStateInvariants` validates asset cap, condition bounds and rule kinds.
- **Economic viability:** not verifiable. No fixed-seed 365-day dispatcher run was authorized; the labour "saved" (0.75 h/day) has no direct revenue posting in the automation loop — it is reported as profile data and folded into schedulable capacity, not cash. Generic reference profitability does not establish entity profitability.
- **Repeatability:** second-season persistence is designed (year stamps, condition, rule binding); not re-run.
- **Evidence:** source-verified figures; runtime not probed.
