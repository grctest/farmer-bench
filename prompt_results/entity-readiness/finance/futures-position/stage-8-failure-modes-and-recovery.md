# Stage 8 — Failure modes and recovery (futures)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Failure | Behavior | Result |
|---|---|---|
| Insufficient cash at open | `INSUFFICIENT_FUNDS` with `requiredCents`; nothing posted | Pass |
| Invalid hedge | `INVALID_HEDGE` with the crop/quantity/side | Pass |
| Unknown position | `UNKNOWN_POSITION` | Pass |
| Margin below maintenance | Call notice, 3-night cure, then forced liquidation | Pass |
| Deposit invalid | `INVALID_DEPOSIT` when not a positive safe integer or above cash | Pass |
| Loss beyond margin | Cash pays what it can, remainder to `accounts_payable`; no mint | Pass |
| Duplicate fee | Once key `futures-exchange-fee:<id>:open|close` | Pass |
| Duplicate id (FUT-A) | No rejection; can corrupt position resolution | **Gap** |

Trace: `depositFuturesMargin`, `futuresSettlementEntries`, `buy_futures`, `close_position`. FUT-A is the one unresolved failure-mode gap.
