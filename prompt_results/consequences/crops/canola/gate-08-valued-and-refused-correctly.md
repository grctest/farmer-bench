# Gate 8 — Valued and refused correctly (canola)

Verdict: **Partial (settlement gate source-verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Spot / contract / specialty-oil / donation / crush. |
| Handler | `settledLotPriceCents` (`market-sale-paths.ts:474`). |
| Engine mutation | Persisted moisture/grade override caller labels (`market-sale-paths.ts:509`). |
| Scheduler/Night caller | Sale tool (not traced). |
| Persisted state | Lot grade, moisture, refusal. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | Zero payable + disposal on refusal (`market-sale-paths.ts:583`). |
| Ledger/NAV | `buildSettlementTicket`. |
| Source symbol | `settledLotPriceCents`. |
| Evidence class | source-verified. |

No canola-specific credit can raise the lot: the +2% legume successor credit is explicitly excluded
(`crop-quality.ts:629`), and no oilseed-category match exists.
