# Gate 7 - Recoverable at real cost

Thinning, water restore, ration correction, litter management, heat mitigation,
treatment, pickup and disposal must be reachable, bounded and charged once.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `manage_livestock` feed/water/treat/microclimate/shelter/depopulate; `perform_species_chore` (check_brooder, manage_litter, mortality_pickup); `manage_predation action=hygiene/dispose`; `remediate_pen` (`manage_livestock action=pen_cleaning`); `manage_water` / `heat_trough`; `clean_incident` |
| Registration/availability predicate | Herd exists; species detail registered for chores; workers for some actions |
| Handler | `performSpeciesChore`, `cleanIncidentLivestock`, `remediatePenLivestock`, `predation` hygiene/disposal handlers |
| Engine mutation | Chore patch (`litterConditionPct +20`, `brooderTempC`, `healthPct +delta`, care task), pen remediation `beddingConditionPct` 100, treatment records + withdrawal, water reserve refill |
| Scheduler/Night caller | Actions are agent-driven; Night applies consequences
| Persisted state | `speciesDetail`, `care`, `treatments`, `predation`, `healthPct`, ledger |
| Observation/alert | Chore due/missed, `CARE_OVERDUE`, withdrawal countdown on sell |
| Recovery action | Listed above; once per phase/day by stamp (`lastChorePhase`, `ALREADY_CARED`-style guards) |
| Buyer/disposal gate | A treated bird is blocked by `WITHDRAWAL_BLOCKED` until the course lapses |
| Ledger/NAV settlement | Chore posts `labor`/`cash`; remediation posts its published charge; disposal posts compounding fines |
| Exact source symbol | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (:275-580); `src/farmbench/tools/livestock/registry-livestock.ts#remediatePenLivestock` |
| Evidence class | source-verified |

## Assessment

**Partial.** Recovery actions exist and are once-guarded, and treatment carries a real withdrawal. Two recovery seams are disconnected: the litter chore cannot clear ammonia (M4), and the brooder chore can set a temperature that the same system grades as cold (H2), so the paid "recovery" is itself a damage source for 17 of the first 21 days. No broiler thinning action exists beyond head removal via sale/processing.

