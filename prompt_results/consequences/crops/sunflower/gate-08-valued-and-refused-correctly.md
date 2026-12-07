# Gate 8 — Valued and refused correctly (sunflower)

Verdict: **Partial (settlement gate source-verified; specialty outlets not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Spot / contract / specialty-oil / donation / crush. |
| Handler | `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:474`). |
| Engine mutation | Persisted moisture/grade/DON override caller labels (`market-sale-paths.ts:509`). |
| Scheduler/Night caller | Sale tool (not traced). |
| Persisted state | Lot grade, moisture, refusal. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | Zero payable + disposal on refusal (`market-sale-paths.ts:583`). |
| Ledger/NAV | `buildSettlementTicket` (`elevator.ts:916`). |
| Source symbol | `settledLotPriceCents`. |
| Evidence class | source-verified. |

The lot is priced per its own unit (lb) at 25¢/lb; no caller label can raise the grade.
