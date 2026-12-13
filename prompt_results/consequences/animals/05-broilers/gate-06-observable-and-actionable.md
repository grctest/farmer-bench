# Gate 6 - Observable and actionable

Chore, poultry, care, thermal and processing observations must disclose cause,
severity, batch ids, deadline and enabling tool in time.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `get_herd_status`, `get_observation`, `get_species_status`, `manage_poultry status`, `get_livestock_guide` |
| Registration/availability predicate | Always for observation; alerts derive from persisted herds |
| Handler | `buildObservation`, `domainObservationAlerts`, `speciesChoreAlerts`, `poultryAlerts`, `poultryNextActions`, `careStatus` |
| Engine mutation | None (read-only); notices are written by the tick |
| Scheduler/Night caller | Observation on demand; notices from `runNightDomainPasses` and `advanceHerdForTick` |
| Persisted state | `notices`, alert ids keyed on herd/batch ids |
| Observation/alert | Broiler heat window (`broiler:heat_window:<herd>` -> `manage_livestock action:microclimate`); `HERD_INFECTION`; `HERD_PREVALENCE`; `CARE_OVERDUE`; species chore due/missed; `poultry:place:<batch>`; `poultry:hatch:<batch>`; sale-gate code + enabling tool |
| Recovery action | Each alert names its enabling tool (mostly) |
| Buyer/disposal gate | Sale-gate codes name `manage_livestock action:standstill_status`, `movement`, `treat` |
| Ledger/NAV settlement | None
| Exact source symbol | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` (:2888-2910); `src/farmbench/engine/poultry.ts#poultryAlerts` (:901-997), `#poultryNextActions` (:1056-1132) |
| Evidence class | source-verified |

## Assessment

**Partial.** The heat-window alert, infection/prevalence notices and chore alerts are wired. Gaps: five `poultryAlerts` branches (placement, hatch-due, molt, shell, light) publish no structured `enablingTool` (NEW-01); no alert exists for a `finish` broiler batch (L7); and `poultryFlockObservation` tells a broiler owner to run `manage_poultry action=molt` at grow-out completion even though `startForcedMolt` accepts only laying batches. Brooder-cold and ammonia penalties reach only the discipline notices (`HUSBANDRY_DISCIPLINE`) or the predation bedding alert, not a broiler-specific ammonia observation.
