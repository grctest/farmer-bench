# Gate 8 — Valued and refused correctly

**Verdict: pass.**

Downgraded grade, stressed herd and damaged assets price through the same sale/insurance gates; caller labels cannot recover premium value.

| Field | Trace |
|---|---|
| Public tool/action and schema | sell, insurance and harvest tools |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `#rootFrostExposureLossPct`, `#applyRootFrostExposure`; `src/farmbench/engine/market-sale-paths.ts` |
| Scheduler/Night caller | harvest completion |
| Persisted state | grade, quality, stand, herd health |
| Observation/alert | grade/quality notices |
| Recovery action | dry, replant, treat |
| Buyer/disposal gate | sale paths consume persisted grade |
| Ledger/NAV settlement | settlement at the persisted grade |
| Exact source symbol | `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` |
| Evidence class | source-verified |

Notes: `callerAttestationIgnoredArgs` discards caller weather/grade overrides on
attested tools, so a relabelled lot cannot recover premium value.
