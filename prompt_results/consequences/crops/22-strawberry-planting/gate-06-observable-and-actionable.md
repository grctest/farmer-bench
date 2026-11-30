# Gate 06 — Observable and actionable (strawberry)

Overdue prune, thin, frost injury, unharvested-bearing, and provisional-issue states disclose cause, severity, windows, affected block, and enabling tool before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action and schema | `get_perennial_profiles` discloses the provisional issue, haircut constant, windows, and costs | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` profiles entry |
| Registration/availability predicate | Both status tools are read-only and mutate nothing | `get_perennial_status` and `get_perennial_profiles` invoke handlers |
| Handler | Status handler attaches salvage, cost-vs-realizable value, and horizon flags | `get_perennial_status` invoke: `paybackBeyondHorizon`, `horizonWarning` |
| Engine mutation | Alerts are pure views over persisted block state | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` |
| Scheduler/Night caller | Alert slices flow into field status and the observation payload | `src/farmbench/engine/observe-views.ts` alert spread, `src/farmbench/engine/observe.ts#buildObservation` |
| Persisted state | Compact block view exposes age, years-to-bearing, load, stamps, and next tool | `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` |
| Observation/alert | Prune alert id `perennial:prune:<fieldId>` with expected window, next open day, late-over-30 severity | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` prune branch |
| Recovery action | Frost and harvest alerts name `prune_perennial_block` and `harvest_perennial_block` | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` frost/harvest branches |
| Buyer/disposal gate | Care rejections attach `expectedWindow`, `windowOpen`, and `nextOpenDay` disclosure | `src/farmbench/tools/registry/perennial-blocks.ts#careWindowData` |
| Ledger/NAV settlement | Payback alerts carry establishment cost and realizable value for the capital decision | `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts` |

Verdict: Fully functional
Evidence class: source-verified.
