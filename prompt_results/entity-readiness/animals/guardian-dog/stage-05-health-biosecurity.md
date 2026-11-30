# Stage 5 — Health and biosecurity (guardian dog, rerun3)

Verified current: treatment, withdrawal and disease paths are generic herd seams; a sick/dead dog stops contributing through `guardianWalkReduction` (health floor/head factor); no reproduction state can be created. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Treatment | `livestock-health.ts#recordTreatment/#withdrawalTicksRemaining` | source-verified | pass |
| Sick/dead stops protection | `species-husbandry.ts#guardianWalkReduction` (health <40% → 0; head 0 → 0) | source-verified | pass |
| No self-certification | risk reads persisted walk/health, not caller flag | source-verified | pass |
| No reproduction state | `BREEDING_WINDOWS`/growth have no guardian entry | source-verified | pass |

## Full trace

- **Tool/action:** `manage_livestock action:treat`, species chores.
- **Handler:** persists treatment; risk recomputes on next Night from persisted health/head.
- **Night:** `advancePredationNight` clears walk stamp if a kill empties the dog herd.
- **Ledger:** no receivable for a dog.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 5 — Health and biosecurity (guardian dog, rerun3)** is **mostly functional** against current source. Live symbols for this path include `buyLivestock`, `assignGuardian`, `assignedGuardianReduction`, `guardianWalkReduction`, `predationRisk`, `species-husbandry.ts#SPECIES_CHORES`, `perform_species_chore`, `herdWelfare`, `livestockSaleGate`, `assertStateInvariants`. Mostly functional: GD-04 leaves no dedicated working-dog health/thermal model; GD-05 is a redundant legacy refresh. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
