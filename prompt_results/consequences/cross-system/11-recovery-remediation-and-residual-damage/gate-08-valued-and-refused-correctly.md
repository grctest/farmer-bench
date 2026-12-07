# Gate 8 — Valued and refused correctly

**Verdict: pass.**

Re-sale and collateral consume post-recovery grade/condition and residual damage; no premium relabel or weaker outlet.

| Field | Trace |
|---|---|
| Public tool/action and schema | sell, pledge, donate, process tools |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `market-sale-paths.ts#settledLotPriceCents`, `#gradeDiscountFromPriceCents`; `drying.ts#effectiveGradeForLot`; `machinery.ts#machineSaleQuoteCents`; `livestock-sale-gate.ts#livestockSaleGate`, `#livestockLotWithdrawalBlock` |
| Scheduler/Night caller | n/a |
| Persisted state | post-recovery grade/condition, hold |
| Observation/alert | refusal notices |
| Recovery action | n/a |
| Buyer/disposal gate | `lienSaleGuard`; withdrawal block; residue refusal |
| Ledger/NAV settlement | settlement at the persisted grade, reputation terms once |
| Exact source symbol | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement` |
| Evidence class | source-verified |

Notes: `settledLotPriceCents` lets a lot's own value only reduce payable cash, never exceed the market quote; `elevatorSettlementWithReputation` throws if reputation is applied twice.
