# Gate 6 - Observable and actionable

Verdict: **Functional.** Crust/replant, shatter, wet-holding and silo-heating signals exist with resolving tools and, for crusting, a deadline day.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_field_status`, `get_notices`; recovery `plant_field`, `harvest_field`, `manage_storage` |
| Registration and availability predicate | read tools `'*'`; recovery `M/A/E` |
| Handler | `observe.ts#buildObservation`; `observe-alerts.ts`; `work-order-planning.ts#plantingWindowDeadlines` |
| Engine mutation | none (observation) |
| Scheduler/Night caller | `market-system.ts` Night notices |
| Persisted state | `notices[]` |
| Observation/alert | `crop:canola_crust:` (high, deadline `canolaCrustAlertDeadlineRunDay`, `plant_field`, 0.65 baseline and 270,000 floor), `crop:crust:` (>=10%, `get_replant_advice`), `crop:shatter:` (>=5%, `US No. 2` ceiling), `WET_HOLDING_LIMIT`, `SILO_HEATING`, planting-window deadlines |
| Recovery action | see tools above |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | informational |
| Source symbols | `observe-alerts.ts#CANOLA_CRUST_ALERT_LOSS_PCT` 10, `#canolaCrustAlertDeadlineRunDay`, canola crust block, shatter block; `market-system.ts` silo notice |
| Evidence class | source-verified |

The canola-specific crust alert is intentionally narrower than the generic crust alert: it fires only when the seedbed is below the 5 C canola gate, while the generic `crop:crust:` alert covers a warm crusted field at >=10% loss. Both name a recovery tool, so warm crusting is not silent.
