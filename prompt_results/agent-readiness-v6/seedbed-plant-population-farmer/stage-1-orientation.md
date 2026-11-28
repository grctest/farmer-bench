# Stage 1 — Orientation

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/observability.ts#observabilityToolEntries, tools/registry/w3-read-tools.ts#w3ReadToolEntries; schema: read-only field id | source-verified |
| Reachable | Partially functional | observe domain; * | source-verified |
| Executed | Partially functional | isTrafficable/soilTrafficabilityReason (engine/soil.ts), buildObservation; Night caller: None (reads) | source-verified |
| Effective | Partially functional | Read-only | source-verified |
| Observable and recoverable | Partially functional | fieldDecisionProjection + advice naming enabling ops; source symbols: tools/registry/observability.ts#observabilityToolEntries, tools/registry/w3-read-tools.ts#w3ReadToolEntries | source-verified |
| Settled and durable | Partially functional | None; state/invariants: Soil water/pore space/stand state | source-verified |
| Repeatable and economical | Partially functional | Blocked fields name the enabling operation. get_replant_advice derives from persisted stand state independently of any advisory target population (SP-01). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | get_field_status (*), get_soil_status/get_soil_report (*), get_replant_advice (*) | source-verified |
| Exact schema (aliases / required / alternatives) | read-only field id | source-verified |
| Registration entry (exactly one) | tools/registry/observability.ts#observabilityToolEntries, tools/registry/w3-read-tools.ts#w3ReadToolEntries | source-verified |
| Availability predicate | observe domain; * | source-verified |
| Handler | isTrafficable/soilTrafficabilityReason (engine/soil.ts), buildObservation | source-verified |
| Engine mutation | Read-only | source-verified |
| Scheduler / Night caller | None (reads) | source-verified |
| Persisted state and invariants | Soil water/pore space/stand state | source-verified |
| Observation / alert | fieldDecisionProjection + advice naming enabling ops | source-verified |
| Ledger / NAV settlement | None | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Blocked fields name the enabling operation. get_replant_advice derives from persisted stand state independently of any advisory target population (SP-01). source-verified.

## Findings touching this stage

- **SP-01 [Medium, OPEN]** — Target population is advisory and not observable as an achieved value

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
