# Gate 9 — Settled and durable (dry bean)

Seed, fuel, drying, freight, sale, receivable, liability and NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Harvest settlement | Harvest posts inventory + costs | src/farmbench/engine/harvest.ts#harvestToInventory (source-verified) |
| Drying settlement | Drying estimate feeds fuel/shrink postings | src/farmbench/engine/drying.ts#estimateDrying (source-verified) |
| Settlement ticket | Ticket posts receivable/cash once | src/farmbench/engine/elevator.ts#buildSettlementTicket (source-verified) |
| Ledger posting | Single entry per event | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| NAV scoring | NAV from persisted state | src/farmbench/engine/scoring.ts#computeNav (source-verified) |
| Forced liquidation | Terminal NAV path | src/farmbench/engine/scoring.ts#forcedLiquidationNav (source-verified) |
| Run scoring | Full-run aggregation | src/farmbench/engine/scoring.ts#scoreFarmRun (source-verified) |
| Invariants | Post-tick assertion | src/farmbench/engine/state/invariants.ts#assertStateInvariants (source-verified) |
| Carry-over | Rollover preserves receivables | src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision (source-verified) |
| Completion guards | Harvest completion guarded vs double-post | src/farmbench/engine/crop-completion-harvest.ts (source-verified) |

Verdict: **Pass** — settlement is once-only and durable on static reading.
Evidence class: **source-verified**.
