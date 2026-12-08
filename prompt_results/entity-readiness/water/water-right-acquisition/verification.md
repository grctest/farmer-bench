# Verification — water-right acquisition and feasibility

## Fixed evidence setup

- Seed 42 · current ruleset · "standard diversified farm" · 365 days.
- Runtime: **not re-probed** (no dispatcher probe, no `bun test`, no provider; lat CLI unavailable).

## Verified in source

- Catalog sources and shape: `src/farmbench/catalog/data/water/water.json`; `src/farmbench/catalog/water.ts:10`, `:17`, `:41`, `:49`, `:63`, `:82`, `:101`, `:118`.
- Acquisition: `src/farmbench/tools/registry/water.ts:246-443`; engine `src/farmbench/engine/water-rights.ts:222`, expiry `:249`, use reset `:119`.
- Feasibility: `src/farmbench/engine/water-rights.ts:640-771`; shared order gate `src/farmbench/tools/registry/field-work-irrigation-gates.ts:32-143`.
- Settlement/energy/stage: `src/farmbench/engine/water-rights.ts:774`, `:785`, `:800`, `:819`, `:1594`.
- Hazards and Night: `src/farmbench/engine/water-rights.ts:927`, `:991`, `:1093`; `src/farmbench/engine/agronomy-field-weather.ts:253`; `src/farmbench/engine/agronomy-charges.ts:11`.
- Setbacks: `src/farmbench/engine/water-rights.ts:1363`, `:1410`; `src/farmbench/engine/scenario.ts:694`; `src/farmbench/tools/registry/water.ts:521`.
- NAV: `src/farmbench/engine/scoring.ts:243`.

## Not verified

- Whether a purchased right is profitable on one seed.
- Whether a 365-day run reaches terminal state without harness faults.
- Runtime drought severity for seed 42.

## Queries used (grep tool / grep; `rg` not installed)

- Export lists over `engine/water-rights.ts`.
- Caller searches for `acquireWaterRight`, `checkIrrigationFeasibility`, `selectWaterSource`, `frostGuardActiveOn`, `fieldWaterBudgetView`, `burstPipeOutcome`, `applyBurstToField`, `winterisationStatus`.
- `distanceToWellM`, `energyCostCentsPerKwh`, `waterStressFactor`.

## WF-01 re-verification

Caller `acres` is validated then listed in `ignoredArgs` (`tools/registry/water.ts:289-295`) and the price/right use `field.acres` (`:299`, `engine/water-rights.ts:245`). A caller cannot understate acres to buy a full-field right cheaply. WF-01 is **resolved** in current source (contra the prompt's "still OPEN" note).

## Evidence-class summary

- source-verified: WA-01..WA-10.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.

## Enhancement pass

Re-derived every finding against current source (no runtime probe; fixed setup would be seed 42, current ruleset, "standard diversified farm", 365 days).

- **Re-verified (source-verified):** WA-01 `engine/water-rights.ts:195-198`; WA-02 `:242-269`; WA-03 `catalog/water.ts:82-92` + `engine/water-rights.ts:785-797`; WA-04 `engine/water-rights.ts:640-771`, `:1101-1105`; WA-05 `engine/scenario.ts:694-701`, `tools/registry/water.ts:527-635`; WA-06 `engine/water-rights.ts:199-204`, `:249`; WA-07 `engine/scoring.ts:243-249`; WA-08 `tools/registry/observability.ts:597`, `engine/water-operations.ts:434`, `tools/registry/water-operations.ts:321`; WA-09 `tools/registry/water.ts:267-300`; WA-10 `tools/registry/water.ts:214-223`.
- **Corrected:** WA-06 severity Low -> Medium (1-year right valid in two crop years, each with a fresh annual allocation).
- **Invalidated:** none.
- **New:** NEW-01 (Medium) - a purchased right bypasses the parcel irrigation-capability gate (`buy_water_right` has no feature check; `ensureFieldWater` accepts any existing right).
- **Could not re-verify:** economics of one right on one seed, drought severity for seed 42, and terminal-state completion - these need a dispatcher probe, which was not authorized.

Queries used (read/grep/glob only, no shell): `ensureFieldWater`, `acquireWaterRight`, `checkIrrigationFeasibility`, `irrigationEnergyCostCents`, `fieldWaterBudgetView|frostGuardActiveOn`, `parcelSupportsIrrigation`, `setbackDistances`, `waterRightCapitalCents`, `DEFAULT_WELL_FLOW_LPM`.

Evidence-class summary for this pass: source-verified 11 (10 original + NEW-01); runtime-probed none; committed-artifact none; historical none.
