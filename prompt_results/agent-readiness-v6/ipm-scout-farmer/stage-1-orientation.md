# Stage 1 — Orientation

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`get_field_status`, `get_scouting_history`, `get_observation`; pest pressure, crop stage, scouting recency, resistance, sensor/subscription precision, bounded history.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | observability/info tools registered once. | source-verified |
| Reachable | phase `'*'` reads. | source-verified |
| Executed | read-only projections. | source-verified |
| Effective | field/scouting truth derived from persisted state. | source-verified |
| Observable/recoverable | `buildObservation` surfaces enabling tools. | source-verified |
| Settled/durable | no cash effect. | source-verified |
| Repeatable/economical | bounded scouting history. | source-verified |

## Complete trace
- **Tool/action and schema:** `get_field_status`, `get_scouting_history`, `get_observation`.
- **Handler:** `tools/registry/observability.ts#observabilityToolEntries`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** scouting history bound; `assertStateInvariants`.
- **Observation/alert:** `buildObservation`.
- **Ledger/NAV:** none.
- Exact symbols: src/farmbench/tools/registry/observability.ts#observabilityToolEntries; src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/scouting.ts.

## Positive path
Read field and scouting status; see pest pressure, stage and resistance.

## Negative / guard path
Read a field with no scouting; assert empty history and enabling tool.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
