# Gate 10 — Repeatable and economical

**Verdict: partial.**

A second cycle is deterministic and reaches terminal state, but residual economics are skewed by rounded apportionment and a non-decaying compaction term.

| Field | Trace |
|---|---|
| Public tool/action and schema | all recovery tools; Night passes |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `livestock-value.ts#removeHeadAndValue`; `scoring.ts#environmentalQualityBreakdown`; `soil-grading.ts#deepCompactionCarryover` |
| Scheduler/Night caller | Night settlement |
| Persisted state | herd head/value, soil compaction, residue bucket |
| Observation/alert | notices |
| Recovery action | repeat recovery |
| Buyer/disposal gate | sale settlement |
| Ledger/NAV settlement | balanced integer cents |
| Exact source symbol | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` |
| Evidence class | source-verified |

## Findings

- **R10-1 (Low)** `removeHeadAndValue` uses `Math.round(value * removed / head)`, not the largest-remainder apportionment described in the prompt's matrix. Totals are conserved (`valueRemoved + remaining === starting`), so no value is minted, but repeated partial removals can shift value away from the last head.
- **R10-2 (Low)** `environmentalQualityBreakdown` prices `field.deepCompaction`, which is never decayed at rollover (see prompt 10, W1), so the residual NAV drag persists indefinitely instead of following the published 0.9/year persistence.
