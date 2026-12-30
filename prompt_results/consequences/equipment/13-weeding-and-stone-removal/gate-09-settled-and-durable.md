# Gate 9 — Settled and durable

**Result:** Functional.
**Evidence class:** `source-verified` (no runtime probe).

## Gate contract fields

| Field | Value |
|---|---|
| Public tool / action | `repair_machine`, `clean_implement`, `sell_machine`, `settle_elevator`, `sell_spot`, `harvest_field`, `complete_upkeep` |
| Availability predicate | phase `M/A/E` for mutations |
| Handler | repair/clean/sell invokes; `applyFieldOperationCompletion`; harvest settlement |
| Engine mutation | ledger postings, `finance.cashCents`, `inventory`, `machinery.machines[].condition` |
| Scheduler / Night caller | `machinery` (`completeReadyRepairs`, `settleMachineFireLoss`, `settleMachineSpills`), `finance` tick |
| Persisted state | ledger postings with `onceKey`, lot records, `machine.readyTick/outOfService/repairResumeWorkOrderIds` |
| Observation / alert | `ALREADY_SETTLED`, `REPAIR_ALREADY_PENDING`, `MACHINE_AT_FULL_CONDITION` |
| Recovery action | see [gate-07](gate-07-recoverable-at-real-cost.md) |
| Buyer / disposal gate | `MACHINE_IN_USE`, `SALE_REQUIRES_LIEN_RELEASE`, `LEASED_MACHINE`, `PRECONDITION_FAILED` (spill/contamination) |
| Ledger / NAV | `postLedgerEntry` (`ledger.ts:150`), `postOnceKeyedLedgerEntry` (283), `hasLedgerOnceKey` (270), `repairLedgerOnceKey` (301) |
| Exact source symbols | `machinery-repair.ts#repairToolEntries`, `machinery.ts#auctionSettlement` (2218), `#recordMachineSpill` (2458), `#cleanMachineSpill` (2495), `#applyMachineFireDamage` (2619), `machinery-system.ts#settleMachineSpills` (2097), `#settleMachineFireLoss` (~1837), `scoring.ts#computeNav` (1141) |
| Evidence class | `source-verified` |

## Once-only and replay behaviour

| Effect | Guard |
|---|---|
| Repair cash + condition | `repairLedgerOnceKey(machineId, jobId)`; second claim while `readyTick > clock.ticks` returns `REPAIR_ALREADY_PENDING`; a repaired machine at 100 returns `MACHINE_AT_FULL_CONDITION` |
| Stone strike at harvest | `stoneDamageProbability` roll seeded on `stones.damage` plus `(year, phase='harvest', field)` coordinate — same order id and day reproduce the same draw; the repair debit is inside the harvest completion, so a duplicate completion cannot loop the lot settlement |
| Stone pick / weed pass | field mutation lives in the order completion; `effectData` is the audit trail; the scheduler only calls completion on the transition to `complete`; zoned commits are idempotent via the `committedZones` bit and return identical state (`scheduler/zone-commit.ts` header) |
| Machine fire | per-fire once-key (`machine-fire-loss:<nightFireEventId>`), condition write-out and cash posted together |
| Spill | `recordMachineSpill` keeps one active spill per machine; `settleMachineSpills` posts the cleanup quote once and clears the stamp |
| Auction sale | `auctionSettlement(gross)` applies 3 % commission + 15,000 ¢ transport; the machine is removed from `machinery.machines` at the same step, so a retry finds `UNKNOWN_MACHINE` |
| Upkeep completion | `complete_upkeep` refuses `status === 'done'` with `ALREADY_SETTLED` |

## Replay / retry / year-rollover assertions (source-derived)

1. A reapplied completion for the same `order.id` is not reachable through the dispatcher because the completion branch runs only on `progressed.order.status === 'complete'`; `tool` idempotency (`dispatcher.ts#invokeTool`) hashes tool+args+phase+round.
2. `assertStateInvariants` runs at the tick boundary (`tick.ts:runTick`), checking `stoneLoad ∈ 0..3` (`invariants-foundation.ts:59`), `weedSeedbank ∈ 0..1` and `weedResistance.mode ∈ {weeder, hoe}` (`invariants.ts:750-780`).
3. `postLedgerEntry` rejects a duplicate `onceKey` (`hasLedgerOnceKey`) so replay cannot double-post repair, fire loss or cleanup.
4. Year rollover changes only the clock: no writer resets the field or machine scalars (gate 5).

## Caveats

- The stone strike condition loss is written by `withRecomputedResale` outside any explicit once-key; it is safe only because the completion is idempotent by order id. A direct engine caller replaying completion on the same order would subtract the condition again — this is an existing engine pattern across the harvest completion and is noted as a residual, not a new defect.
- `computeNav` includes each machine's `resaleValueCents` a single time (`scoring.ts:863`), so repair cost and resale gain cannot compound.

## Result

Functional: settlement is integer-cent, once-keyed and survives replay and the year boundary; the reflection/replay invariants hold on the source path.
