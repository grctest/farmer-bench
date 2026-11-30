# Gate 9 — Settled and durable

Water/energy use, repairs, fines, crop sales, receivables, liabilities and NAV post once and survive replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | All use/repair flows through validated invocations | `src/farmbench/tools/registry/water.ts#waterToolEntries` |
| Registration/availability | Duplicate completion guarded by event/stamp keys | `src/farmbench/engine/water-rights.ts#applyBurstToField` |
| Handler | Ledger entries keyed and single-applied | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Engine mutation | Burst/winterize apply bounded debits once per event | `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion` |
| Scheduler/Night caller | Night settlement idempotent under replay | `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` |
| Persisted state | Field water, burst debt and right expiry persist | `src/farmbench/engine/water-rights.ts#winterisationStatus` |
| Observation/alert | Settlement visible in rebuilt observations | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery | Recovery charges post once alongside bounded gain | `src/farmbench/engine/shop.ts#completeRepairJob` |
| Buyer/disposal | Auction settlement posts once per disposal | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Invariants asserted after every tick | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass
Evidence class: source-verified
