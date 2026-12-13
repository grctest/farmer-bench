# Verification

## Method

- Read the prompt contract and the relevant `lat.md` docs (species-specific husbandry, predation, welfare, housing, poultry lifecycle, labor/scheduler, ledger/Night, scoring, tool catalog/plumbing).
- Traced `register_species_detail`, `perform_species_chore`, `get_species_status`, `dispose_contaminated_eggs`, `manage_predation` and the Night species/predation passes through the registry/schema/validation layers into `registerSpeciesDetail`, `performSpeciesChore`, `speciesChoreAlerts`, `advanceSpeciesChoresNight`, `guardianWalkReduction`, `predationRisk` and `advancePredationNight`.
- Searched every named helper for live callers and re-checked the prior guardian-walk finding at its current owner.
- No source, test, catalog, configuration or `lat.md` file was modified.
- No `bun test`, full check chain, dispatcher probe or live model provider was run.

## Evidence classes

| Class | Count |
| --- | --- |
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prior F1 only |

## Run parameters

None: no run executed. Context: 365 days / 1,460 ticks, sole ruleset `realism_v1`, default livestock detail `individual`. Seed/opening herd/NAV not claimed.

## What was not verified

- Runtime chore payments, egg-lot booking, Night decay and guardian risk reduction: **not re-probed**.
- Persona profitability over 365 days: not established.
- The six unspecified 2026-11-27 findings: only those reconstructable from current source are recorded; others are not re-reported without evidence.

## Environment limits

None; no EIO errors on the paths read.
