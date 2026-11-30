# Gate 06 — Observable and actionable (cherry)

Overdue prune, thin, frost injury, and unharvested-bearing alerts disclose cause, severity, windows, affected block, and enabling tool before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action and schema | `get_perennial_status` reports blocks, salvage, years-to-bearing, and payback flags | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` status entry |
| Registration/availability predicate | `get_perennial_profiles` is read-only and discloses windows, costs, and no-monetization path | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` profiles entry |
| Handler | Status handler attaches salvage, cost-vs-realizable value, and horizon warnings | `get_perennial_status` invoke: `paybackBeyondHorizon`, `horizonWarning` |
| Engine mutation | Alerts are pure views; they mutate nothing and cannot mask state | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` |
| Scheduler/Night caller | Alert slices flow into field status and the observation payload | `src/farmbench/engine/observe-views.ts` alert spread, `src/farmbench/engine/observe.ts#buildObservation` |
| Persisted state | Compact block view exposes age, years-to-bearing, load, stamps, and next tool | `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` |
| Observation/alert | Prune alert id `perennial:prune:<fieldId>` with expected window, next open day, severity late-over-30 | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` prune branch |
| Recovery action | Frost and harvest alerts name `prune_perennial_block` and `harvest_perennial_block` respectively | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` frost/harvest branches |
| Buyer/disposal gate | Care rejections attach `expectedWindow`, `windowOpen`, and `nextOpenDay` disclosure | `src/farmbench/tools/registry/perennial-blocks.ts#careWindowData` |
| Ledger/NAV settlement | Payback alerts carry establishment cost and realizable value for the capital decision | `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts` |

Verdict: Fully functional
Evidence class: source-verified.
