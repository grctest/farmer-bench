# Gate 8 — Valued and refused correctly (dry bean)

Verdict: **Partial (settlement gate source-verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | `spot_elevator` / `coop_contract` / `food_hub`. |
| Handler | `settledLotPriceCents` (`market-sale-paths.ts:474`). |
| Engine mutation | Severe moisture default (`market-sale-paths.ts:502`); split/foreign-material dock (`:661`). |
| Scheduler/Night caller | Sale tool (not traced). |
| Persisted state | Lot grade, moisture, splits. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | Zero payable + disposal on refusal. |
| Ledger/NAV | `buildSettlementTicket`. |
| Source symbol | `settledLotPriceCents`, `dryBeanDockCentsPerLb`. |
| Evidence class | source-verified. |

A wet or split lot is docked/sampled from persisted state, not from a caller label.
