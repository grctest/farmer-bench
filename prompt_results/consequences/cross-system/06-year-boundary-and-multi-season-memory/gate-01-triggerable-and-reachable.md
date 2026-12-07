# Gate 01 — Triggerable and reachable

A public tool or Night path can create a late-season failure that the boundary could erase.

| Legacy | Public trigger | Evidence |
|---|---|---|
| Weed escape / herbicide carryover | plant/spray tools, then Night | source-verified `agronomy.ts:1425,1437` |
| Wet compaction | tillage/planting traffic work orders | source-verified `crop-operations.ts:1821-1829`, `crop-completion.ts:1187` |
| Perennial care debt | unpruned block across season | source-verified `perennial-blocks.ts#perennialBlockFactor`, `observe-alerts.ts:1007` |
| Disease / quarantine | animal sickness, treatment, movement | source-verified `state/herd-state.ts#HerdState`, `livestock-sale-gate.ts#livestockSaleGate` |
| Unpaid obligation | leave a payable unpaid at year end | source-verified `finance/obligations-night.ts:289`, `transfers-night.ts:211` |
| Buyer default / neighbour standing | failed delivery / bad gift | source-verified `marketing-contracts.ts:316,1002`, `community.ts:570` |

The clock itself is reachable via `end_phase`/`runTick`; day 365 rolls to year+1
(`clock.ts:122-130`). Verdict: **pass** (source-verified reachability).
