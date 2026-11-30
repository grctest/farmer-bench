# Gate 09 — Settled and durable (oats)

Gate statement: Seed bushels, N, fuel, drying, grain/straw inventory, receivables, liabilities, and NAV post exactly once and survive replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Duplicate completion cannot double-post | Idempotent completion handler |
| Registration | Dispatcher invokes each tool once per call | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Availability predicate | Reflection retry safe against double-charge | Retry/idempotency path |
| Handler | Completion handler is single-writer | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Harvest mints grain + at-most-one straw lot | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Scheduler/Night caller | Tick posts Night effects once per night | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Inventory removal, cash, receivables, NAV persisted | Ledger + scoring persisted state |
| Observation/alert | Settlement observable after posting | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Disposal settles once with ticket | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Ledger/settlement | Invariants assert exactly-once durability | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass — exactly-once settlement durable across replay/rollover.
Evidence class: source-verified.
