# Gate 06 — Observable and actionable (grape vineyard block)

`get_perennial_status`, block views, overdue alerts, and observations disclose overdue prune/thin, windows, ids, and enabling tools in time to act.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Status tool reports age, years-to-bearing, stamps, and next tool | `get_perennial_status`; `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` (`nextTool` prune/thin/harvest) |
| Registration/availability | Juvenile horizon warning prevents fake in-year sale expectations | `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` (`yearsToBearing`); bearing gate `NOT_BEARING` |
| Handler | Overdue alerts carry expected window, next open day, and enabling tool | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` (`perennial:prune:<fieldId>`, `perennial:thin:<fieldId>`, severity late > 30 days) |
| Engine mutation | Care-window disclosure attached to successes and rejections | `src/farmbench/tools/registry/perennial-blocks.ts#careWindowData` |
| Scheduler/Night caller | Alerts surface through the shared observation layer | `src/farmbench/tools/registry/perennial-blocks.ts` (`get_perennial_status`); `src/farmbench/engine/observe.ts#buildObservation` |
| Persisted state | Advisory vs real vs skipped history inspectable per year | `src/farmbench/engine/perennial-blocks.ts#recordBlockYield`; `#recordBlockSkippedYear` |
| Observation/alert | Alert ids route to the enabling tool | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` (`enablingTool: prune_perennial_block` / `thin_perennial_fruit` / `harvest_perennial_block`) |
| Recovery action | Failed-care paths (funds, hours, window) name the blocker | `INSUFFICIENT_FUNDS`, `OWNER_HOURS_EXCEEDED`, `PRECONDITION_FAILED` with window data |
| Buyer/disposal gate | Refusal and lien codes name the lawful next step | `QUALITY_REFUSED` (dispose outlet); `SALE_REQUIRES_LIEN_RELEASE` |
| Ledger/NAV settlement | Establishment and care costs disclosed before commitment | `src/farmbench/engine/observe-alerts.ts` establishment/NAV readouts; `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents` |

Verdict: Pass

Evidence class: source-verified.
