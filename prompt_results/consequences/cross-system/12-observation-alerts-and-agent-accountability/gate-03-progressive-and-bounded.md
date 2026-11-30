# Gate 03 — Progressive and bounded

Severity and deadlines mature under clamps; alerts dedupe without silently dropping critical items.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Paged reads bound result size; cursors cap at 200 | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (committed-artifact in `lat.md/tool-catalog.md`) |
| Registration/availability predicate | Severity-ranked slice keeps the highest-severity alerts first | `src/farmbench/providers/prompt.ts#buildDayPrompt` (committed-artifact) |
| Handler | Result bounding fronts critical previews under the char cap | `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`, `src/farmbench/runner/limits.ts#MAX_CRITICAL_RESULT_PREVIEW_CHARS` |
| Engine mutation | Pest, postharvest, weed, and environmental alerts accrue under their own bounds | `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts`, `src/farmbench/engine/observe-alerts.ts#postharvestAlerts`, `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts`, `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` |
| Scheduler/Night caller | Deadlines mature with the clock; dedup keeps the newest unique notice | `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `src/farmbench/core/ids.ts#uniqueNoticeId` |
| Persisted state | Severity and progression persist in alert state across ticks | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` |
| Observation/alert | Perennial-payback, value-added, and labour-compliance alerts join the same aggregate | `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts`, `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts`, `src/farmbench/engine/observe-alerts.ts#labourComplianceObservation` |
| Recovery action | No enabling hint is dropped without its alert; tools lead the name slice | `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` |
| Buyer/disposal gate | Maturing severity never changes gate truth, only urgency | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | No deadline or alert posts cash on maturation | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Fully functional**

Evidence class: source-verified + committed-artifact (`lat.md/remediation-state.md#Agent observability`)
