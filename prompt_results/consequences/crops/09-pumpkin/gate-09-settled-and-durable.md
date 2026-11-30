# Gate 9 — Settled and durable (pumpkin)

Harvest labour, freight, sale, receivable, liability and NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Harvest settlement | Harvest posts inventory + labour cost | src/farmbench/engine/harvest.ts#harvestToInventory (source-verified) |
| Settlement ticket | Ticket posts receivable/cash once | src/farmbench/engine/elevator.ts#buildSettlementTicket (source-verified) |
| Ledger posting | Single ledger entry per event | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| NAV scoring | NAV derived from persisted state | src/farmbench/engine/scoring.ts#computeNav (source-verified) |
| Forced liquidation | Terminal NAV path defined | src/farmbench/engine/scoring.ts#forcedLiquidationNav (source-verified) |
| Run scoring | Full-run score aggregates ledger | src/farmbench/engine/scoring.ts#scoreFarmRun (source-verified) |
| Invariants | Post-tick invariant assertion | src/farmbench/engine/state/invariants.ts#assertStateInvariants (source-verified) |
| Carry-over | Year-boundary resume preserves receivables | src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision (source-verified) |
| Idempotent completion | Completion hooks guarded against double-post | src/farmbench/engine/crop-completion-harvest.ts (source-verified) |
| Replay safety | Replay re-derives from same persisted truth | src/farmbench/runner/dispatcher.ts#invokeTool (source-verified) |

Verdict: **Pass** — settlement is once-only and durable on static reading.
Evidence class: **source-verified**.
