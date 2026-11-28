# Stage 6 — Soil interaction

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/observability.ts + w3-read-tools.ts; schema: read-only field id | source-verified |
| Reachable | Partially functional | observe domain; * | source-verified |
| Executed | Partially functional | soilClassYieldMultiplier, SOIL_CLASS_YIELD_MULT, compactionUplift, compactionYieldFactor, limeStalenessYieldFactor, stoneDamageProbability (engine/soil-grading.ts), yieldPotential/soilMemoryYieldFactor (engine/yield.ts); Night caller: Night yield settlement consumes persisted factors | source-verified |
| Effective | Partially functional | Class ceiling separate from pH sufficiency; advisory vs live split | source-verified |
| Observable and recoverable | Partially functional | fieldDecisionProjection; source symbols: tools/registry/observability.ts + w3-read-tools.ts | source-verified |
| Settled and durable | Partially functional | Yield/grade at harvest; state/invariants: Field soil state persisted | source-verified |
| Repeatable and economical | Partially functional | All named grading helpers exist; soil-class yield ceiling is a fixed multiplier distinct from pH sufficiency and lime staleness. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | get_field_status (*), get_soil_report/get_soil_status (*) | source-verified |
| Exact schema (aliases / required / alternatives) | read-only field id | source-verified |
| Registration entry (exactly one) | tools/registry/observability.ts + w3-read-tools.ts | source-verified |
| Availability predicate | observe domain; * | source-verified |
| Handler | soilClassYieldMultiplier, SOIL_CLASS_YIELD_MULT, compactionUplift, compactionYieldFactor, limeStalenessYieldFactor, stoneDamageProbability (engine/soil-grading.ts), yieldPotential/soilMemoryYieldFactor (engine/yield.ts) | source-verified |
| Engine mutation | Class ceiling separate from pH sufficiency; advisory vs live split | source-verified |
| Scheduler / Night caller | Night yield settlement consumes persisted factors | source-verified |
| Persisted state and invariants | Field soil state persisted | source-verified |
| Observation / alert | fieldDecisionProjection | source-verified |
| Ledger / NAV settlement | Yield/grade at harvest | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

All named grading helpers exist; soil-class yield ceiling is a fixed multiplier distinct from pH sufficiency and lime staleness. source-verified.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
