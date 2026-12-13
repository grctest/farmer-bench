# Verification

Source spot-checks performed for this audit, and what was deliberately not run.

## Environment

- Batch rules (`prompt_results/_rerun/RULES.md`): workspace-only, unattended, source-only.
  No permission requests were made and no files outside this target folder were written
  (apart from the `DONE` line in `_rerun/completed.log`).
- No I/O errors (EIO) were encountered on the paths read.

## Not re-probed (runtime)

- No game run, dispatcher probe or live model provider was invoked. Every behavioral
  statement is read from source, not observed. In particular the degree-hour saturation
  (G1), the energy fail-open (G2) and the double energy charge (G3) are derived from the
  code paths, not executed.

## Source checks that ground the findings

| Claim | Verified at |
| --- | --- |
| Night integration is in the shared pass | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`advanceGreenhouseNight`) |
| Owner-only farms still run it | `labor-system.ts` `createLaborSystem` (`state.labour === undefined` branch) |
| Degree-hours never reset | `greenhouse-climate.ts#advanceGreenhouseNight` (`degreeHours + max(0, inside - 10)`) |
| Settlement heat term | `greenhouse-climate.ts#greenhouseSettlementDiseaseFactor`, called from `agronomy.ts` |
| Energy fail-open | `greenhouse-climate.ts#chargeGreenhouseEnergy` (`cashCents < energyCents` early return) |
| Base energy from automation | `automation.ts` (`advanceProtectedNight`), `protected-cultivation.ts#advanceProtectedNight` |
| Fault billing | `greenhouse-climate.ts#advanceGreenhouseNight` (energy charge independent of `faulted`) |
| Three disease reads | `registry/greenhouse.ts`, `observe-views.ts`, `agronomy.ts` |
| Whole-field protected multiplier | `protected-cultivation.ts#protectedYieldFactor`, `agronomy.ts` |
| Release priced on field acres | `beneficials.ts#releaseBeneficials` (`field.acres * profile.costCentsPerAcre`) |
| Two persistence clocks | `beneficials.ts#releaseBeneficials` (`untilDay`), `greenhouse-climate.ts#GREENHOUSE_BENEFICIAL_PERSISTENCE_DAYS` |
| Weather read bypass | `greenhouse-climate.ts` (`dailyWeather`) vs `weather.ts#weatherForRunDay` |
| No greenhouse lens | `runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` |
| Forged state rejected | `state/invariants-extra.ts#assertGreenhouseState`; tool accepts only mode/setpoint/target |

## Limitations

- Line numbers can drift between commits; findings name symbols as well as files.
- No profit figure is claimed; the 365-day outcome is inferred from catalog prices, energy
  constants and the source gates.
