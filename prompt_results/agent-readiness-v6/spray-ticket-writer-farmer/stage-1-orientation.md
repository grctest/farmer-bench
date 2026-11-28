# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Ticket inputs and stop status are readable before booking | `get_field_status`, `get_spray_stop_status`, `get_observation`, `scout_field` | Published in observability registry | n/a (read-only) | n/a | field weather, neighbours, inventory | `weatherForSprayStop` readout (`observability.ts:2556`) | n/a | spray-ticket-terms.ts#weatherForSprayStop | source-verified |
| Operator/machine prerequisites are discoverable | `get_field_status`, workforce reads | Auto-bound at creation or QUEUED with enabling tool | activation binds qualified operator | scheduler activation | work-order status | `activate_work_order` hint | n/a | registry-work-orders.ts:1604-1611 | source-verified |
| Stop breach is observable but not proactive | `get_spray_stop_status` | Read-only | n/a | n/a | effectData.stopRule | cutoff vs observed weather | priced at completion (T-02) | spray-ticket-terms.ts#sprayStopBreach | source-verified |

## Complete source trace

Orientation reads are live: field status, scouting, weather and stop status are published through the observability registry, and `get_spray_stop_status` reports the ticket cutoff against observed field weather. The enabling path for a queued order (`activate_work_order`) is disclosed. However, the stop status is advisory at booking: the cutoff is not re-evaluated at activation or during scheduler advance (T-02), so its practical effect is a completion-time price rather than a pre-execution stop.

## Stage findings

- T-02: stop status is observable but only priced at completion.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
