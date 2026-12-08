# Verification: frozen-ground-variance farmer

## Fixed setup

Seed 42, current ruleset (`realism_v1`), "standard diversified farm", 365 days. **Runtime: not re-probed.** No model provider, dispatcher probe or `lat` CLI was run.

## What was verified

- A caller `emergency_dnr_variance` is echoed as ignored (`manure.ts:470-476`) and only `manureVarianceActive(state, yearIndex)` is passed to the winter assessment (`477-488`).
- `manureVarianceActive` matches only a persisted `emergency_dnr_variance` for the crop year (`manure-application.ts:183-193`).
- No writer of `manureVariances` exists (`grep` finds only reads).
- Setback and incorporation breaches cut efficacy (`manure.ts:583-604`; `manure-application.ts:646-740`).
- Soil nutrients are credited from `scaleNutrientsByEfficacy(calculation, efficacyFactor)` (`manure.ts:641`, `695-703`), and the record is invariant-checked (`invariants.ts:569-572`).

## What was not verified

- No live spread was executed, so the exact efficacy product for a specific weather day is not measured; it follows from the multiplicative factors in source.
- Whether `snow_cover_cm`/`ground_frozen` were intended to be authoritative is a documentation question; the code both advertises and discards them.

## Queries used

- `grep "manureWinterSpreadAssessment|manureVarianceActive|manureSetbackCheck|manureIncorporationTiming" src/farmbench`.
- `grep "manureVariances" src/farmbench`.
- `grep "snowCoverCm|groundFrozen|animalUnitCapacity" src/farmbench/tools/registry/manure.ts`.
- `grep "manureApplicationRecords|manureVariances|vaccinations" src/farmbench/engine/state`.

## Evidence summary

| Claim | Class |
|---|---|
| Caller variance cannot lift the winter ban | source-verified |
| State variance exemption is unreachable (no writer) | source-verified |
| Setback and incorporation cut efficacy | source-verified |
| Omitted incorporation hours default to on-time | source-verified |
| Credited nutrients are efficacy-scaled | source-verified |

## Enhancement pass

Re-verified against current source (no runtime, no `lat` CLI):

- **Variance authority:** `manureVarianceActive` (`manure-application.ts:183-193`) reads `extendedSystems.manureVariances`; repo-wide grep finds only type reads (`manure-application.ts:168-175`, `manure-storage.ts:55,1036`) - no writer (`FGV-1`).
- **Incorporation timing:** `manureIncorporationTiming` (`manure-application.ts:717-740`) uses `hoursToIncorporation ?? 0` at `:731`; `calculateManureNutrients` (`:493-499`) instead uses the worst-case surface-broadcast volatilization fraction when hours are omitted (`FGV-2`).
- **Caller snow/ground:** validated at `tools/registry/manure.ts:310-320,373-394`, shadowed at `:466-469`, absent from the `ignoredArgs` loop at `:533-548` (`FGV-3`).
- **Multiple violations:** `manure.ts:489-526,583-604`; `recordViolation` always appends (`compliance.ts:906-939`) (`FGV-4`).
- **New boundary bug:** `manure.ts:460-462` selects the calibrated path at `>= 500` AU, while `manureWinterSpreadAssessment` is applicable only at `> 500` (`manure-application.ts:234-238`); the provisional `else if` (`manure.ts:498-506`) is then skipped. `manure-storage.ts:1049-1051` does it correctly (`NEW-01`).

Not re-verified: actual efficacy products for a specific weather day, and whether exactly 500.0 AU is reachable at runtime.

Queries used: `manureVariances`, `manureVarianceActive|manureIncorporationTiming|manureSetbackCheck`, `recordViolation|isWithinProvisionalWinterManureBan`, `ProvisionalWinterManureBan` over `src/farmbench`; reads of `src/farmbench/tools/registry/manure.ts`, `engine/manure-application.ts`, `engine/manure-storage.ts`, `engine/compliance.ts`, `engine/state/invariants.ts` and `lat.md/environmental-systems.md`.

Evidence classes: every enhancement claim is source-verified; runtime was not re-probed.
