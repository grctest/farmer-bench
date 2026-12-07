# Gate 8 — Valued and refused correctly (barley)

Verdict: **Partial (settlement gate source-verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | `coop_contract` / `spot_elevator` / `feed_mill`. |
| Handler | `settledLotPriceCents` (`market-sale-paths.ts:474`). |
| Engine mutation | DON ≥ reject risk samples; malting + germination <95 → feed (`market-sale-paths.ts:510`–`513`); barley moisture dock (`:659`). |
| Scheduler/Night caller | Sale tool (not traced). |
| Persisted state | Lot protein, moisture, germination, DON. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | Zero payable + disposal on refusal. |
| Ledger/NAV | `buildSettlementTicket`; malting premium 150¢/bu (`:713`). |
| Source symbol | `settledLotPriceCents`. |
| Evidence class | source-verified. |

A feed or DON lot cannot be paid at the malting price: the persisted truth overrides the label.
