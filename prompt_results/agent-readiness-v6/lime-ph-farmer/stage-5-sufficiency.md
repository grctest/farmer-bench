# Stage 5 — Sufficiency

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | observe registry; schema: read-only | source-verified |
| Reachable | Partially functional | * | source-verified |
| Executed | Partially functional | phQualityFactor/nutrientSufficiency (engine/soil.ts) via createAgronomySystem (engine/agronomy.ts); Night caller: Night agronomy settlement | source-verified |
| Effective | Partially functional | pH changes alter persisted soil and production | source-verified |
| Observable and recoverable | Partially functional | Observation + NAV; source symbols: observe registry | source-verified |
| Settled and durable | Partially functional | Yield via computeNav; state/invariants: Soil + production persisted | source-verified |
| Repeatable and economical | Partially functional | phQualityFactor and nutrientSufficiency feed growth/yield through createAgronomySystem; reads show persisted soil change rather than only a recommendation response. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | get_nutrient_status (*), get_field_status (*) | source-verified |
| Exact schema (aliases / required / alternatives) | read-only | source-verified |
| Registration entry (exactly one) | observe registry | source-verified |
| Availability predicate | * | source-verified |
| Handler | phQualityFactor/nutrientSufficiency (engine/soil.ts) via createAgronomySystem (engine/agronomy.ts) | source-verified |
| Engine mutation | pH changes alter persisted soil and production | source-verified |
| Scheduler / Night caller | Night agronomy settlement | source-verified |
| Persisted state and invariants | Soil + production persisted | source-verified |
| Observation / alert | Observation + NAV | source-verified |
| Ledger / NAV settlement | Yield via computeNav | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

phQualityFactor and nutrientSufficiency feed growth/yield through createAgronomySystem; reads show persisted soil change rather than only a recommendation response. source-verified.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
