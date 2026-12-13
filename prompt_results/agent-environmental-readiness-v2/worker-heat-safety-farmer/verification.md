# Verification

Source spot-checks performed for this audit, and what was deliberately not run.

## Environment

- Batch rules (`prompt_results/_rerun/RULES.md`): workspace-only, unattended, source-only.
  No permission requests were made and no files outside this target folder were written
  (apart from the `DONE` line in `_rerun/completed.log`).
- No I/O errors (EIO) were encountered on the paths read.

## Not re-probed (runtime)

- No game run, dispatcher probe or live model provider was invoked. Behavioral claims are
  read from source. The hot-week probability statements are arithmetic over published
  constants (base rate 0.0002, 8%/C above 32 C, one draw per worker-night), not a played run.

## Source checks that ground the findings

| Claim | Verified at |
| --- | --- |
| Heat factor multiplies the Night injury rate | `labor-system.ts` (`heatInjuryFactor(nightWeather.tMaxC)` -> `rollInjury` -> `safetyIncidentRate × heatFactor`) |
| Heat formula and threshold | `safety-system.ts#heatInjuryFactor`, `#HEAT_STRESS_TEMP_C` |
| Night weather is regime-aware | `labor-system.ts` (`weatherForStateRead`) |
| Injury kind is calendar-driven | `labor-system.ts` (`kinds[day % kinds.length]`) |
| Any cert counts | `safety.ts#isSafetyCertified`, `labor-system.ts#rollInjury` |
| Strain cert discount 0.75 | `safety-system.ts#ergonomicInjuryRate` |
| PPE best-line factor | `labour-compliance.ts#ppeHazardFactor`, `#PPE_PROFILES` |
| PPE purchases are state-only | `labour-compliance.ts#buyPPE`, `registry/compliance.ts` (`buy_ppe`) |
| Spray and CDL gates | `registry-work-order-activation.ts`, `task-assignments.ts#cdlGateForHaul` |
| Incident booking | `safety.ts#recordSafetyIncident` (`professional_fees`, cash, AP) |
| Incidents only from infrastructure | `infrastructure-assets.ts` (storage explosion, bale-fire spread) |
| Status source | `registry/observe.ts` (order 56) |
| Owner wellbeing has no heat term | `wellbeing-system.ts#advanceOwnerWellbeing`, `labor-system.ts#advanceOwnerWellbeingTick` |
| Certifications are earned | `workforce.ts#attemptCertification` |

## Limitations

- Line numbers can drift between commits; findings name symbols as well as files.
- No profit figure is claimed; the 365-day outcome is inferred from rates, prices and gates.
- The prompt's note that "the status heat factor still uses raw `dailyWeather`" was not
  reproduced in this snapshot: both the status read (`weatherForRunDay`) and the Night roll
  (`weatherForStateRead`) are regime-aware.
