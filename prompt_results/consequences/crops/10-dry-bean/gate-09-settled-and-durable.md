# Gate 09 — Settled and durable (dry bean)

Gate statement: seed, fuel, drying, freight, sale, receivable, liability and NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Sale and input tools use idempotent lot/work-order ids | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Duplicate completion guarded by posted keys | Sale path idempotency |
| Handler | Dispatcher asserts invariants after each commit | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Engine mutation | Harvest, drying and settlement mutate ledger once | `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/drying.ts#commercialDryingFeeCents` |
| Scheduler/Night caller | Night postings use once-keys; no double shrink | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Inventory, cash, receivables, liabilities persist | Ledger state |
| Observation/alert | Settlement ticket is auditable | Settlement ticket path |
| Recovery action | Recovery fee posts once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Buyer/disposal gate | Fallback price applied once | `src/farmbench/engine/market-sale-paths.ts#contractFallbackPriceCents` |
| Ledger/NAV settlement | NAV recomputed from persisted ledger and inventory | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |
| Gap | No bean-specific double-post regression tied to moisture/spoilage hooks | MISSING — `dry_bean` duplicate-scheduler settlement test hook |

Verdict: Partially functional
Evidence class: source-verified
