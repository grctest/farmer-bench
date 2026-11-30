# Gate 09 — Settled and durable (barley)

Gate statement: seed, N, fuel, drying, freight, sale, receivable, liability and NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Idempotent lot and work-order ids | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Duplicate completion guarded | Sale once-keys |
| Handler | Invariants asserted per commit | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Engine mutation | Harvest, nutrient, drying, straw income mutate once | `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `src/farmbench/engine/market-sale-paths.ts#strawIncomeOnceKey` |
| Scheduler/Night caller | Night postings once-keyed | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Inventory, cash, receivables persist | Ledger state |
| Observation/alert | Ticket auditable | Settlement ticket path |
| Recovery action | Recovery fee once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Buyer/disposal gate | Fallback applied once | `src/farmbench/engine/market-sale-paths.ts#contractFallbackPriceCents` |
| Ledger/NAV settlement | NAV from persisted state | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |
| Gap | No barley-specific duplicate-hook proof for shrink/spoilage/grade | MISSING — barley duplicate-scheduler settlement hook |

Verdict: Partially functional
Evidence class: source-verified
