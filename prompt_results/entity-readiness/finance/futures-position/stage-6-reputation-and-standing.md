# Stage 6 — Reputation and standing (futures)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Standing widens the floor | `#futuresMaintenanceFloorCents` multiplies the 6% baseline by `1 + (50 − score)/500`, so a low score raises the floor | Pass |
| Caller cannot set score | `deposit_futures_margin` and `buy_futures` read no score argument | Pass |
| Correct counterparty | The score is read from `COUNTERPARTY.processor` | **Gap (FUT-B)** |
| Default remembered | A liquidated loss posts to `accounts_payable`; no counterparty default record is written | Partial |

Finding **FUT-B** (Medium): futures terms are tied to the processor's standing, not a futures broker/exchange; processor defaults change margin requirements and futures trading never affects that score. Fix: add a broker counterparty key and use it. Positive regression: broker score 15 raises the floor; negative: processor score changes nothing.
