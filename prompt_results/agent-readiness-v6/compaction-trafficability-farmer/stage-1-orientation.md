# Stage 1 — Orientation

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/observability.ts + observability/water registry; schema: read-only field id | source-verified |
| Reachable | Partially functional | observe domain; * | source-verified |
| Executed | Partially functional | isTrafficable/soilTrafficabilityReason/fieldCapacityMmForTexture/wiltingPointMmForTexture/infiltrationCapacityMm/hydraulicConductivityMmPerHour (engine/soil.ts); Night caller: None (reads) | source-verified |
| Effective | Partially functional | Read-only; dynamic water-filled pore space and frozen-ground thresholds | source-verified |
| Observable and recoverable | Partially functional | buildObservation + fieldDecisionProjection; source symbols: tools/registry/observability.ts + observability/water registry | source-verified |
| Settled and durable | Partially functional | None; state/invariants: Field water/trafficability persisted | source-verified |
| Repeatable and economical | Partially functional | Observation and scheduler share the trafficability read, but spray_field uses its own label/window gates rather than the same gate (CT-01). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | get_field_status (*), get_drainage_risk (*), get_field_microclimate (*) | source-verified |
| Exact schema (aliases / required / alternatives) | read-only field id | source-verified |
| Registration entry (exactly one) | tools/registry/observability.ts + observability/water registry | source-verified |
| Availability predicate | observe domain; * | source-verified |
| Handler | isTrafficable/soilTrafficabilityReason/fieldCapacityMmForTexture/wiltingPointMmForTexture/infiltrationCapacityMm/hydraulicConductivityMmPerHour (engine/soil.ts) | source-verified |
| Engine mutation | Read-only; dynamic water-filled pore space and frozen-ground thresholds | source-verified |
| Scheduler / Night caller | None (reads) | source-verified |
| Persisted state and invariants | Field water/trafficability persisted | source-verified |
| Observation / alert | buildObservation + fieldDecisionProjection | source-verified |
| Ledger / NAV settlement | None | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Observation and scheduler share the trafficability read, but spray_field uses its own label/window gates rather than the same gate (CT-01). source-verified.

## Findings touching this stage

- **CT-01 [Medium, OPEN]** — Trafficability gate is not uniform across field operations

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
