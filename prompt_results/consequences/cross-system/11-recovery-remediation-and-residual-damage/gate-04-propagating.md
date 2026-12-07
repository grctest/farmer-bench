# Gate 4 — Propagating

**Verdict: pass.**

Recovery and residual damage reach sibling lots, cohorts, machines, fields, buyers, insurance and NAV through real callers.

| Field | Trace |
|---|---|
| Public tool/action and schema | sale, insurance, cull, clean tools |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `sprayer-hygiene.ts#contaminationFactor` (per-machine field debit survives cleaning another machine); `food-safety.ts#matchingWithdrawalActive` (lineage-scoped); `livestock-value.ts#removeHeadAndValue` (proportional value across remaining head); `scoring.ts#environmentalQualityBreakdown` |
| Scheduler/Night caller | Night settlement of custom work and prevented planting |
| Persisted state | contaminationByMachine/ByField, herd treatments, lot lineage, herd value, residue bucket |
| Observation/alert | pest/herd/residue alerts |
| Recovery action | clean, treat, cull, dispose |
| Buyer/disposal gate | `settledLotPriceCents`; `lienSaleGuard` |
| Ledger/NAV settlement | residue NAV bucket (signed, capped) |
| Exact source symbol | `src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor`; `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` |
| Evidence class | source-verified |

Notes: `contaminationFactor(state, fieldId, machineId)` returns the per-machine debit first, then the field debit, so cleaning machine A cannot erase machine B's field debit.
