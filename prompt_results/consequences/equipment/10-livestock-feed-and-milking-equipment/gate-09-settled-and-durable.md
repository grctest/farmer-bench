# Gate 9 — Settled and durable

Feed/milk removal, repair, dump, receivables, liabilities and NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | All removals flow through validated invocations | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` |
| Registration/availability | Duplicate scheduler completion guarded | `src/farmbench/engine/herd-work.ts#herdWorkCompletionGate` |
| Handler | Ledger entries keyed and single-applied | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Engine mutation | Fire damage stamped per event, no double debit | `src/farmbench/engine/machinery.ts#applyMachineFireDamage` |
| Scheduler/Night caller | Spill settlement per-spill `onceKey` | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Persisted state | Tank/health/machine history persists across ticks | `src/farmbench/engine/dairy-operations.ts#dairyTankTick` |
| Observation/alert | Settlement visible in rebuilt observations | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery | Health/shop completions settle once | `src/farmbench/engine/shop.ts#completeRepairJob` |
| Buyer/disposal | Auction settlement posts once per disposal | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Invariants asserted after every tick | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass
Evidence class: source-verified
