# Gate 9 — Settled and durable

Fuel, repair, labor, violation, asset, crop, cash, receivable, liability and NAV effects post once and survive replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | All mutations flow through validated tool invocations | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` |
| Registration/availability | Duplicate completion hooks guarded by idempotency stamps | `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction` |
| Handler | Ledger posts are keyed and single-applied | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Engine mutation | Fire damage stamped per event id, no double debit | `src/farmbench/engine/machinery.ts#applyMachineFireDamage` |
| Scheduler/Night caller | Spill settlement uses per-spill `onceKey` | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Persisted state | Storm/flood event stamps prevent double condition charge | `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` |
| Observation/alert | Settlement visible in rebuilt observations | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery | Recovery charges post once alongside condition gain | `src/farmbench/engine/shop.ts#completeRepairJob` |
| Buyer/disposal | Auction settlement posts once per disposal | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Invariants asserted after every tick | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass
Evidence class: source-verified
