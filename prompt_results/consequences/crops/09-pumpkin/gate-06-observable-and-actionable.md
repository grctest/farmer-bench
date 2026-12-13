# Gate 6 - Observable and actionable

Verdict: **Partially functional.** Planting-window, crust, bloom hive-hazard, frost/heat and holding notices exist with resolving tools; there is no pumpkin-specific harvest-deadline alert for the Oct 1-20 hand-pick and no holding-temperature alert naming a re-cool tool.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_field_status`, `get_notices`; recovery `harvest_field`, `manage_storage`, `spray_field`, `plant_field` |
| Registration and availability predicate | read `'*'`; recovery `M/A/E` |
| Handler | `observe.ts#buildObservation`; `observe-alerts.ts`; `work-order-planning.ts#plantingWindowDeadlines` |
| Engine mutation | none |
| Scheduler/Night caller | Night notices |
| Persisted state | `notices[]` |
| Observation/alert | planting-window deadline; crust; bloom hive hazard; wet-limit; produce holding/rot notices |
| Recovery action | see tools |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | informational |
| Source symbols | `observe-alerts.ts` crust block, bloom hive block (`spray_field`), infection block; `market-system.ts` wet-limit and silo notice; `harvestQualityOverlay` grade is visible in field status |
| Evidence class | source-verified |

## Alert matrix

| Hazard | Alert | Deadline | Enabling tool |
|---|---|---|---|
| Planting deadline | Yes (`planting_window:<field>:<crop>`) | Due day | `plant_field` |
| Crusting | Yes (`crop:crust:`) | - | `get_replant_advice` |
| Bloom spray beside hives | Yes | - | `spray_field` |
| Wet holding | Yes (`WET_HOLDING_LIMIT`) | Limit hours | `manage_storage` |
| Chilled/warm holding | Only through Night storage loss and the lot grade; no dedicated "re-cool now" alert was found | - | `manage_storage` |
| Hand-pick deadline Oct 1-20 | No crop-specific deadline; the generic harvest-window status exists | - | `harvest_field` |

The missing alerts are observation gaps, not settlement gaps: the consequences still price.
