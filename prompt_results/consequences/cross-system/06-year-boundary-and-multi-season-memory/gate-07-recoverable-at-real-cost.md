# Gate 07 — Recoverable at real cost

Cleanup, ripping, pruning, repayment, treatment and disposal are priced once; history remains.

| Recovery | Cost/effect | Evidence |
|---|---|---|
| Deep tillage / ripping | fuel + machinery wear; raises rooting depth, lowers deep compaction | source-verified `crop-operations.ts:1812-1832` |
| Pruning a perennial block | labour/machinery; restores block factor | source-verified `perennial-blocks.ts#perennialBlockFactor` |
| Repay an obligation | cash debit in whole cents | source-verified `finance/obligations-night.ts:289` |
| Treat an animal | treatment cost + withdrawal | source-verified `livestock-sale-gate.ts#livestockLotWithdrawalBlock` |
| Cover crop / residue work | organic matter bump and compaction relief | source-verified `crop-operations.ts:1843-1852,1857-1862` |

Recovery writes bounded gains and keeps the historical stamps (e.g., tillage lowers
`deepCompaction` but does not erase field history). Verdict: **pass** (source-verified).
