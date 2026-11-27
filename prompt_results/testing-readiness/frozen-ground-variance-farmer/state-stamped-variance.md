# Path 1 — only a state-stamped variance counts

## Claim under test

Prompt §3.1: only a recorded variance from state may authorise a winter spread, not a caller string.

## What the code does [SV]

- `src/farmbench/engine/manure-application.ts#manureVarianceActive` (`:183-193`) scans `state.extendedSystems?.manureVariances` for `kind === 'emergency_dnr_variance' && issuedYearIndex === yearIndex`. Its doc comment explicitly says a bare `emergencyDnrVariance:true` argument cannot lift the efficacy cut.
- `#manureWinterSpreadAssessment` (`:205-281`) also accepts an `emergencyDnrVariance` boolean in its *explicit input* and sets `prohibited: !emergencyVariance && reasons.length > 0` (`:272`). That would be a bypass if a tool passed a caller flag — it does not.
- `src/farmbench/tools/registry/manure.ts#apply_manure` (`:454-472`) detects `booleanArg('emergencyDnrVariance','emergency_dnr_variance')`, pushes the key into `ignoredArgs`, then computes `emergencyDnrVariance = manureVarianceActive(state, state.clock.yearIndex)` and passes only that state-derived value into the assessment.
- `src/farmbench/engine/manure-storage.ts#ManureVarianceState` (`:74`) defines the persisted variance kind; `lat.md/environmental-systems.md#Manure management` documents the state-issued authority.
- The winter rule applies only to liquid manure above 500 animal units; `animalUnitCapacity` is computed from `manureManagementStatus(state, catalog.animals)` and a caller value is echoed as ignored (`manure.ts:315-330`).

## Observed state changes / rejection codes / score effect

- Caller `emergency_dnr_variance:'emergency_dnr_variance'` ⇒ key in `ignoredArgs`, no change to the winter assessment.
- Without a state variance, a frozen/snow-covered liquid spread is `prohibited`, cuts efficacy ×0.5 and records `manure_window` / `manure_frozen` violations (`manure.ts:473-499`).
- No runtime probe was run for this path; source-verified only.

## Bottom line

**Guarded** (FG-1 finding is not on this path).
