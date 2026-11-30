# Gate 9 — Settled and durable (irrigation/water)

Water/energy use, repairs, fines, crop sales, receivables, liabilities and NAV post once and survive replay and year rollover; duplicate winterization/burst-repair, duplicate fines and duplicate completion postings fail safe or are idempotent.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | All charging tools route through the ledger with completion guards | `src/farmbench/tools/registry/water.ts#waterToolEntries` |
| Registration/availability predicate | Winterize/burst/fine guards block duplicate application; order gates block duplicate completion | `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion`, `#clearBurstFromField` |
| Handler | Single canonical writers for irrigation settlement, winterization, burst cost, fines | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`, `#totalBurstRepairCostCents`, `src/farmbench/engine/agronomy-charges.ts` |
| Engine mutation | Ledger entries appended once per effect; NAV recomputed from persisted state | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |
| Scheduler/Night caller | `runTick` folds Night effects once; retries/replay re-check guards | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Water/energy ledgers, rights, cash, receivables, liabilities, field/asset state snapshot-persisted | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Observation/alert | Settlement readouts reflect posted entries only | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Recovery action | Repair/winterize post their own entries once; no double-charge or double-heal found | `src/farmbench/engine/water-rights.ts#WINTERISATION_COST_CENTS` |
| Buyer/disposal gate | Sale proceeds settle once through the same ledger | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | This gate's subject: exactly-once posting under retries/replay, invariant-checked | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

No double-pay, double-remove, double-score or duplicate-liability path was found in the traced seams.

Verdict: **Fully functional**

Evidence class: source-verified
