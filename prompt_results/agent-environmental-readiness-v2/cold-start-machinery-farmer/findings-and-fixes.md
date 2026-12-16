# Findings and fixes — cold-start machinery

Verdict **READY-WITH-GAPS**: freezing weather is live in breakdown probability and wear, but
coverage is tank-only and the mitigation surface is incomplete.

## F1 [High] Cold risk excludes machines without a fuel tank

- **Where:** `src/farmbench/engine/machinery-system.ts:369-374` (`coldRisk` branch requires
  `fuelTankL > 0` unless `winterExposureEligible`).
- **Why:** a cold-stiff implement or a machine with an empty/none tank takes no cold-start risk, so the hazard depends on a fuel record rather than on the machine being cold.
- **Fix:** extend `coldStartFailureRisk` consumption to every machine with residual fluids,
  reusing `sprayerWaterFreezeRisk` for tank-less cases.
- **Evidence:** source-verified.

## F2 [Medium] The advertised 4× wear is actually 8×

- **Where:** `src/farmbench/engine/machinery-system.ts:439-441`
  (`(freezing ? COLD_WEAR_MULTIPLIER : 0.5)`); `COLD_WEAR_MULTIPLIER = 4`
  (`src/farmbench/engine/machinery.ts:164`).
- **Why:** the ratio against warm work is 4/0.5 = 8. A reader (or the prompt note) believes 4×.
- **Fix:** name the warm factor as a constant and publish the true relative multiplier.
- **Evidence:** source-verified.

## F3 [Medium] Winter diesel cannot be chosen through the tool surface

- **Where:** `winterDiesel` is a `MachineState` field; no registered machinery/logistics action sets it.
- **Why:** the main mitigation for the cold-start risk is unreachable for the agent.
- **Fix:** add `winterize_machine` to `src/farmbench/tools/registry/machinery-logistics.ts`
  with a priced blend, and clear it in spring.
- **Evidence:** source-verified.

## F4 [Medium] Flat cold-start probability, temperature-blind

- **Where:** `src/farmbench/engine/machinery.ts#coldStartFailureRisk`.
- **Fix:** scale within a published band from 0 °C to the 0.25 cap and pass the live temperature.
- **Evidence:** source-verified.

## F5 [Medium] No paired cold-readiness lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Why:** the profit consequence is unproven; the prompt notes a 1-day condition proxy.
- **Fix:** add `machine_winterized` vs `machine_summer_diesel` on a multi-day winter horizon
  with a NAV metric and regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F6 [Low] No breakdown cause attribution

- **Where:** `src/farmbench/engine/machinery-system.ts` breakdown path.
- **Fix:** stamp `breakdownCause` on the machine and notice.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `COLD_START_UPSET_PCT` is exported (0.25).
- **source-verified** `COLD_WEAR_MULTIPLIER` is exported and applied in the wear factor.
- **source-verified** breakdown hazard consumes the cold risk in the live Night pass.
- **source-verified** lay-up and winter diesel change the outcome.
