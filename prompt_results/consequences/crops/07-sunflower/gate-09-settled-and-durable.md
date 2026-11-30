# Gate 09 — Settled and durable (sunflower)

Gate statement: Seed, N, hive, fuel, drying, inventory (pounds), receivables, liabilities, and NAV post exactly once and survive replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Duplicate completion cannot double-post | Idempotent completion handler |
| Registration | Dispatcher invokes once per call | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Availability predicate | Retry safe | Retry/idempotency path |
| Handler | Single-writer completion | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Pound lot minted from harvest factors | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Scheduler/Night caller | Night effects post once per night | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Cash, receivables, NAV persisted | Ledger + scoring persisted state |
| Observation/alert | Settlement observable after posting | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Disposal settles once | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Ledger/settlement | Invariants assert durability | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass — exactly-once, replay-safe pound settlement.
Evidence class: source-verified.
