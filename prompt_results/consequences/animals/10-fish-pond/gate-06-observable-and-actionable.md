# Gate 6 - Observable and actionable

`get_fish_pond_status`, the pond notices and observation rows must disclose cause,
ids, deadline and enabling tool in time.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `get_fish_pond_status`; `get_observation`; `manage_fish_pond` |
| Registration/availability predicate | Always for status; notices derive from pond state |
| Handler | `fishPondStatus`; `advanceAquacultureNight` notices; observation pond rows (`observe-alerts.ts` :1800-1890, :2356-2388) |
| Engine mutation | None (read-only) |
| Scheduler/Night caller | Notices from Night pass |
| Persisted state | Pond fields; notice ids keyed on year/day/code |
| Observation/alert | `POND_WATER_SHORTAGE`, `POND_OXYGEN_ALERT` (aerate), `POND_DISEASE_ALERT` (treat), `POND_MORTALITY`, `POND_HEALTH_ALERT`, `POND_CARE_DUE` (care), `POND_HARVEST_READY` (harvest); observation rows for grade, harvest ready, health, oxygen, disease, with enabling tools |
| Recovery action | Each alert names the action in its message; observation rows carry `enablingTool` |
| Buyer/disposal gate | Grade-C pond alert directs recovery before harvest |
| Ledger/NAV settlement | None |
| Exact source symbol | `animal-enterprises.ts#fishPondStatus` (:375-426); `observe-alerts.ts#fishOutletRefusalAlerts` (:2356-2388) |
| Evidence class | source-verified |

## Assessment

**Partial.** Oxygen, disease, mortality, care-due and harvest-ready conditions are all observable with a matching tool. Two disclosure gaps: the status object omits the persisted `waterDeliveredLToday`/`waterShortagePct` and reports demand as if delivered (F5), and the fish-outlet refusal readout uses the generic `lotConsumptionBlock`, so a harvested grade-C lot refused at sale is not reported (F2).
