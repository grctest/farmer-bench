# Stage 5 — Compaction pricing

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry-work-orders.ts + scheduler; schema: compactionUplift is a state increment, not a price | source-verified |
| Reachable | Partially functional | M/A/E mutation | source-verified |
| Executed | Partially functional | compactionUplift, compactionYieldFactor, soilGradingQualityFactor (engine/soil-grading.ts), applyCropWorkOrderCompletion (engine/crop-completion.ts); Night caller: Work-order completion | source-verified |
| Effective | Partially functional | Implement weight/tyre pressure/traffic lane/wetness increment persisted compaction; yield drag via compactionYieldFactor | source-verified |
| Observable and recoverable | Partially functional | Observation + NAV; source symbols: tools/registry-work-orders.ts + scheduler | source-verified |
| Settled and durable | Partially functional | Actual operation/fuel/wear settlement only; state/invariants: Compaction persisted on field | source-verified |
| Repeatable and economical | Partially functional | compactionUplift mutates state; any cost comes from real operation/fuel/wear settlement, not a synthetic price. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | no direct 'buy compaction' tool; compaction arises from field operations | source-verified |
| Exact schema (aliases / required / alternatives) | compactionUplift is a state increment, not a price | source-verified |
| Registration entry (exactly one) | tools/registry-work-orders.ts + scheduler | source-verified |
| Availability predicate | M/A/E mutation | source-verified |
| Handler | compactionUplift, compactionYieldFactor, soilGradingQualityFactor (engine/soil-grading.ts), applyCropWorkOrderCompletion (engine/crop-completion.ts) | source-verified |
| Engine mutation | Implement weight/tyre pressure/traffic lane/wetness increment persisted compaction; yield drag via compactionYieldFactor | source-verified |
| Scheduler / Night caller | Work-order completion | source-verified |
| Persisted state and invariants | Compaction persisted on field | source-verified |
| Observation / alert | Observation + NAV | source-verified |
| Ledger / NAV settlement | Actual operation/fuel/wear settlement only | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

compactionUplift mutates state; any cost comes from real operation/fuel/wear settlement, not a synthetic price. source-verified.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
