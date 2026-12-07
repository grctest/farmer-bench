# Gate 8 — Valued and refused correctly (sorghum)

Verdict: **Partial (settlement core source-verified; crop-specific outlets not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Spot / contract / feed / donation sale. |
| Handler | `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:474`). |
| Engine mutation | Lot-carried quality overrides caller grade; severe moisture samples the lot (`market-sale-paths.ts:509`). |
| Scheduler/Night caller | Sale tool (not traced). |
| Persisted state | Lot grade, moisture, refusal reason. |
| Observation/alert | n/a. |
| Recovery | n/a. |
| Buyer/disposal gate | Refusal returns zero payable and a disposal fallback (`market-sale-paths.ts:583`). |
| Ledger/NAV | `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:916`). |
| Source symbol | `settledLotPriceCents`, `buildSettlementTicket`. |
| Evidence class | source-verified. |

A caller label cannot upgrade a lot: `resolvedGrade` is derived from persisted DON/germination/bruise/
moisture before pricing. Sorghum's catalog price is 450¢/bu (`sorghum.json:64`), distinct from corn's
460¢/bu.
