# Gate 07 — Recoverable at real cost

Gate 7 requires that cleanup, ripping, pruning, repayment, treatment and disposal are priced once with history retained.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Rip/cover | Cover crop and ripping bound compaction recovery at cost | `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` |
| Prune | Pruning restores block factor at cost with history retained | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` |
| Repay | Repayment clears payables once with interest | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Treat | Treatment clears health episodes at cost | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Cleanout | Cleanout and disposal are priced once | `src/farmbench/engine/waste-system.ts#chargeWasteDuty` |
| Right purchase | Right purchase restores standing at cost | `src/farmbench/engine/community.ts#adjustNeighbourStanding` |
| Idempotent | Retry after rollover charges once and heals nothing twice | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| History kept | Recovery never erases yield or episode history | `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` |
| Sweeps | Settlement sweeps post carried debt once | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` |
| Distress bound | Overdraft distress bounds penalty accrual | `src/farmbench/engine/credit.ts#applyOverdraftDistress` |

Verdict: Pass

Evidence class: source-verified
