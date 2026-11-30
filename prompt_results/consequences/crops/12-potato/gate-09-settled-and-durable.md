# Gate 09 — Settled and durable (potato)

Gate statement: seed pieces, N, fuel, cure/cellar, freight, sale, receivable, liability and NAV post once and survive replay and rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Idempotent lot/work-order ids | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Duplicate completion guarded | Sale once-keys |
| Handler | Invariants asserted | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Engine mutation | Harvest, cure, cellar, sale mutate once | `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` |
| Scheduler/Night caller | Night postings once-keyed | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Inventory (cwt), cash, receivables persist | `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt` |
| Observation/alert | Ticket auditable | Settlement ticket path |
| Recovery action | Recovery fee once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Buyer/disposal gate | Fallback once | `src/farmbench/engine/market-sale-paths.ts#contractFallbackPriceCents` |
| Ledger/NAV settlement | NAV from persisted state | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |
| Gap | No potato-specific duplicate-hook proof for cure/cellar/grade | MISSING — potato duplicate-scheduler hook |

Verdict: Partially functional
Evidence class: source-verified
