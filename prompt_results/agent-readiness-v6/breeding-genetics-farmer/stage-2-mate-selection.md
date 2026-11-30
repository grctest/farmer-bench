# Stage 2 — Mate selection — breeding and genetics farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Settlement | Evidence class |
|---|---|---|---|---|
| `manage_livestock action=genetics\|mating_plan`, `get_genetics` | `tools/livestock/registry-livestock-depth.ts#manageLivestockDepth/#getGeneticsStatus` | `engine/livestock-genetics.ts#selectMatings/#selectionIndex/#inbreedingCoefficient/#pedigreeInbreedingPct` | `ledgerBreedingCandidates` hypothetical-only; recommendations do not mutate breeding state | source-verified |

## Complete trace

Ledger-derived versus caller-supplied candidates, selection-index weights, pedigree coefficient, ceiling rejection, species/age/condition gates and read-only recommendations are source-supported. No stage-2 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`. Historical stage analysis above is retained; no runtime probe was run.
