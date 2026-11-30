# Gate 9 — Settled and durable (potato)

Seed pieces, N, fuel, cure/cellar, freight, sale, receivable, liability and NAV post once and survive replay and rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Harvest settlement | Harvest posts inventory + costs | src/farmbench/engine/harvest.ts#harvestToInventory (source-verified) |
| Nutrient settlement | N uptake posts | src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake (source-verified) |
| Settlement ticket | Receivable/cash once | src/farmbench/engine/elevator.ts#buildSettlementTicket (source-verified) |
| Ledger posting | Single entry per event | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| NAV scoring | NAV from persisted state | src/farmbench/engine/scoring.ts#computeNav (source-verified) |
| Forced liquidation | Terminal NAV path | src/farmbench/engine/scoring.ts#forcedLiquidationNav (source-verified) |
| Run scoring | Full-run aggregation | src/farmbench/engine/scoring.ts#scoreFarmRun (source-verified) |
| Invariants | Post-tick assertion | src/farmbench/engine/state/invariants.ts#assertStateInvariants (source-verified) |
| Carry-over | Rollover preserves receivables | src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision (source-verified) |
| Completion guards | Harvest completion vs double-post | src/farmbench/engine/crop-completion-harvest.ts (source-verified) |

Verdict: **Pass** — settlement once-only and durable on static reading.
Evidence class: **source-verified**.
