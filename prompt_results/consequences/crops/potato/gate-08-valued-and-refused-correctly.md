# Gate 8 — Valued and refused correctly (potato)

Verdict: **Partial (settlement gate source-verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | `processor` / `food_hub` / `direct_csa` / fallback. |
| Handler | `settledLotPriceCents` (`market-sale-paths.ts:474`). |
| Engine mutation | Persisted bruise/grade/moisture override caller labels (`market-sale-paths.ts:513`–`519`). |
| Scheduler/Night caller | Sale tool (not traced). |
| Persisted state | Lot grade, bruise, refusal. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | Zero payable + disposal on refusal. |
| Ledger/NAV | `buildSettlementTicket`. |
| Source symbol | `settledLotPriceCents`. |
| Evidence class | source-verified. |

A bruised lot is capped to US No.2 or sample from persisted bruise percent; a caller label cannot
clear it.
