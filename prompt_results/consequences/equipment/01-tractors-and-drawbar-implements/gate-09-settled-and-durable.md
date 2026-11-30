# Gate 9 — Settled and durable (tractors/tillage)

Fuel, repair, storage, crop-sale, receivable, liability and machinery NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | All mutating tools return new immutable state; rejections return codes with unchanged state | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` |
| Registration/availability predicate | Duplicate scheduler completion, reflection retry, shop completion and replay hit idempotency guards (`completeReadyRepairs`, job-state checks) | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (`completeReadyRepairs`), `src/farmbench/engine/shop.ts#completeRepairJob` |
| Handler | `checkMachineConfigure` validates before stamping; failed configuration mutates nothing | `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Engine mutation | Wear, fuel, soil effects and repair gains apply to state copies exactly once per tick/job | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#repairMachine` |
| Scheduler/Night caller | `createSchedulerSystem` completion hooks post fuel/wear/soil effects once per order completion | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Persisted state | Fuel litres, condition, hours, soil seams and ledger lines are append-/accumulate-only | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Observation/alert | Retried completions surface the already-settled state rather than re-posting | `src/farmbench/engine/shop.ts#completeRepairJob` |
| Recovery action | Second repair claims, duplicate parts orders and sale retries cannot double-charge, double-heal or double-remove | `src/farmbench/engine/machinery.ts#repairMachine`, `#auctionSettlement` |
| Buyer/disposal gate | Auction and collateral settlement consume the settled ledger/condition truth | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | `computeNav` / `forcedLiquidationNav` / `scoreFarmRun` read live state; replay reproduces rather than duplicates | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` |

Year rollover adds no phantom postings: clocks, ordinals, debt, compaction and
receivables persist by derivation, and lay-up stays year-scoped.

Verdict: **Fully functional**

Evidence class: source-verified
