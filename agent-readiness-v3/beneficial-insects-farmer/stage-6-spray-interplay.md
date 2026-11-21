# Stage 6 — Spray interplay

Are avoided REI, drift, resistance, and coverage costs realized where releases replace sprays?

## Intended behavior

`lat.md/compliance-trade.md#Application label checks` defines what spraying costs and risks: re-entry intervals, drift buffers, and same-mode resistance; `lat.md/crop-operations.md#Interventions` covers spray efficacy and REI outcomes; `lat.md/precision-agronomy.md#Beneficial insects` frames releases as an alternative to spraying. The persona skips the sprays that beneficials replace, so the spray-side costs should disappear and the biologicals should not be killed by a spray the agent did not mean to book.

## What works now

- Skipping a spray is genuinely possible and has no hidden fee: the release tool is independent of `spray_field` (`src/farmbench/tools/registry/field-work.ts:1187`), and a no-spray run simply never books the work order, never pays product/coverage cost, never opens an REI, and never increments spray resistance.
- **Broad-spectrum chemistry kills active beneficials** as designed: `applySprayWorkOrder` filters field releases, removing same-year records whose `untilDay >= spray day` (`src/farmbench/engine/crop-operations.ts:625-642`). This makes the chemical/biological trade-off real rather than additive.
- REI and resistance machinery exists on the spray side (`reiUntilTickFromHours` at `src/farmbench/engine/application-constraints.ts`, `resistanceFactorAfterSpray` at `src/farmbench/engine/application-constraints.ts`, `sprayApplications` bookkeeping at `src/farmbench/engine/crop-operations.ts:634`), so a skipped spray really does avoid those costs.

## What is broken or missing now

- **The scout advisory ignores active beneficials.** `scout_field` computes `quality` via `fieldPestQuality` with only ten arguments (`src/farmbench/tools/registry/field-work.ts:495-504`), leaving `beneficialFactor` (12th) and `weedSeedbank` (11th) at defaults. It then derives `pressure = 1 - quality` and feeds `pestTreatmentDecision` (`src/farmbench/tools/registry/field-work.ts:1423-1432`). With a live release the advisory therefore overstates pressure and can return `treatment.treat === true`, actively nudging the agent to spray and thereby kill the beneficials it just paid for. The stored `scoutingEntry.treatment` (`src/farmbench/tools/registry/field-work.ts:605`) repeats that stale verdict. (BIF-03)
- **`spray_field`'s low-pressure guard reads that same biased history.** `sprayThresholdBlock` (`src/farmbench/tools/registry/field-work.ts:181`) keys off scouting below the economic threshold; an inflated beneficial-free pressure can unblock a spray that a biologically controlled field should refuse. (BIF-03)
- **No avoided-cost accounting.** A release always debits `crop_protection` (`src/farmbench/engine/beneficials.ts:106`); there is no ledger credit, resistance-trajectory credit, or REI/drift saving attributed to the biological choice. This is defensible by design, but it means the "spray interplay" is only the absence of spray costs, never a positive reward — see Stage 7.

## Exact fixes

1. Pass the active beneficial factor into the scouting quality calculation at `src/farmbench/tools/registry/field-work.ts:495`: append `beneficialFieldFactor(field, state.clock)` (and the optional wildlife/greenhouse factors used by settlement) so `pressure`, `expectedLoss`, and `pestTreatmentDecision` reflect biological control. If BIF-01 lands first, pass the pest-specific map instead and select by the chosen profile's `targetPestIds`.
2. Recompute (rather than persist) `scoutingEntry.treatment` whenever a release becomes active, or store the factor used so `sprayThresholdBlock` can re-evaluate against current biological pressure.
3. Optionally expose an `avoidedSprayCents` estimate on `release_beneficials` result data using the scout's `treatment.treatmentCostCentsPerAcre` and field acres, so the persona can see the trade it is making.
