# Gate 8 — Valued and refused correctly (pumpkin)

Verdict: **Partial (settlement gate source-verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | `processor` / `food_hub` / `direct_csa` / fallback. |
| Handler | `settledLotPriceCents` (`market-sale-paths.ts:474`). |
| Engine mutation | Persisted grade/moisture override caller labels. |
| Scheduler/Night caller | Sale tool (not traced). |
| Persisted state | Lot grade, holding, refusal. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | Zero payable + disposal on refusal (`market-sale-paths.ts:583`). |
| Ledger/NAV | `buildSettlementTicket`. |
| Source symbol | `settledLotPriceCents`. |
| Evidence class | source-verified. |

A bruised or chilled lot cannot be relabelled upward; the grade is resolved from persisted lot state.
