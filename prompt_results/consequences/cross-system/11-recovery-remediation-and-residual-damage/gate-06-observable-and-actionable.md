# Gate 06 — Observable and actionable

Status, alerts, and enabling tools disclose damage, cost, withdrawal countdown, drying need, parts delay, replant window, and relief deadline before the recovery window closes.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Observation, soil, and withdrawal read tools disclose damage and cost | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` |
| Registration/availability predicate | Severity-first prompt slice keeps critical recovery hints visible | `src/farmbench/providers/prompt.ts#buildDayPrompt` (committed-artifact: enabling tools lead) |
| Handler | Large results keep critical previews under the char cap | `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`, `src/farmbench/runner/limits.ts#MAX_CRITICAL_RESULT_PREVIEW_CHARS` |
| Engine mutation | Observation reads the same treatment/hold/residue truth the gates use | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe.ts#observationDelta` |
| Scheduler/Night caller | Named deadlines pair each recovery with its last actionable tick | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Persisted state | Unique notice ids dedupe repeated damage/recovery warnings | `src/farmbench/core/ids.ts#uniqueNoticeId` |
| Observation/alert | Enabling tool names resolve against the installed registry | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` |
| Recovery action | Quotes, fees, withdrawal countdowns, and delays disclosed before commitment | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` |
| Buyer/disposal gate | Residue and withdrawal blocks disclosed before a refused sale attempt | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock` |
| Ledger/NAV settlement | NAV breakdown exposes the residue bucket and recovery cash distinctly | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: source-verified + committed-artifact (`lat.md/remediation-state.md#Agent observability`)
