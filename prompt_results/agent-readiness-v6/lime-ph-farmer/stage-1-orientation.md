# Stage 1 — Orientation

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/observability.ts + w3-read-tools.ts; schema: read-only field id | source-verified |
| Reachable | Partially functional | observe domain; * | source-verified |
| Executed | Partially functional | createSoil (engine/soil.ts), soilGradingQualityFactor/soilClassYieldMultiplier (soil-grading.ts); Night caller: None (reads) | source-verified |
| Effective | Partially functional | Read-only; stale-lime and pH reads come from persisted field state | source-verified |
| Observable and recoverable | Partially functional | buildObservation + fieldDecisionProjection; source symbols: tools/registry/observability.ts + w3-read-tools.ts | source-verified |
| Settled and durable | Partially functional | None; state/invariants: Field soil pH/lime history persisted | source-verified |
| Repeatable and economical | Partially functional | Stale-lime reads are persisted truth; limeStaleStatus now defaults to LIME_STALE_DAYS_WITHIN_HORIZON=274 days (soil-grading.ts:312-314,358), so the correction cycle is reachable within 365 days (LP-01 resolved). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | get_field_status (*), get_soil_report/get_soil_status (*), get_nutrient_status (*) | source-verified |
| Exact schema (aliases / required / alternatives) | read-only field id | source-verified |
| Registration entry (exactly one) | tools/registry/observability.ts + w3-read-tools.ts | source-verified |
| Availability predicate | observe domain; * | source-verified |
| Handler | createSoil (engine/soil.ts), soilGradingQualityFactor/soilClassYieldMultiplier (soil-grading.ts) | source-verified |
| Engine mutation | Read-only; stale-lime and pH reads come from persisted field state | source-verified |
| Scheduler / Night caller | None (reads) | source-verified |
| Persisted state and invariants | Field soil pH/lime history persisted | source-verified |
| Observation / alert | buildObservation + fieldDecisionProjection | source-verified |
| Ledger / NAV settlement | None | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Stale-lime reads are persisted truth; limeStaleStatus now defaults to LIME_STALE_DAYS_WITHIN_HORIZON=274 days (soil-grading.ts:312-314,358), so the correction cycle is reachable within 365 days (LP-01 resolved). source-verified.

## Findings touching this stage

- **LP-01 [High, RESOLVED]** — Lime staleness cycle is now reachable inside the 365-day horizon

## Now-fixed items recorded here

- **LP-01 [RESOLVED]** — Lime staleness cycle is now reachable inside the 365-day horizon

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
