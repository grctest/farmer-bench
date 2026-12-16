# Stage 5 — Alerts and Night effects

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `speciesChoreAlerts`, `get_species_status` and `get_observation` agree, and does `advanceSpeciesChoresNight` have every caller needed to run on owner-only and hired-crew farms?

## Trace

| Element | Value |
|---|---|
| Alerts | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` drives due-work alerts; `get_species_status` and observation read the same seam |
| Night | `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` called from `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (line 548) |
| Owner-only vs crew | `runNightDomainPasses` runs on both hired-crew and owner-only farms; the absence of `state.labour` no longer skips domain passes (the species herd pass is a herd pass, not a worker pass) |
| Night effects | litter −2/night, health dock below 40%, brooder expiry after the check interval, missed-chore notices with health penalties, floor-egg degradation, egg cold-chain
| Persisted state | speciesDetail, health, egg buckets
| Ledger/NAV | no direct posting at Night for chores; egg lots carry value
| Invariant | `assertCropAnimalCareState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
