# Stage 1 — Orientation

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`get_field_status`, `scout_field`, `scout_field_visit focus=weed`, `get_scouting_history`; seedbank, carryover, spray history, resistance, crop stage, scouting precision.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | observability/field-work/info tools registered once. | source-verified |
| Reachable | phase `'*'` reads. | source-verified |
| Executed | read-only projections + scouting writes. | source-verified |
| Effective | seedbank projection now visible in status. | source-verified |
| Observable/recoverable | alerts and enabling tools surfaced. | source-verified |
| Settled/durable | no cash on reads. | source-verified |
| Repeatable/economical | bounded history. | source-verified |

## Complete trace
- **Tool/action and schema:** `get_field_status`, `scout_field`, `scout_field_visit focus=weed`, `get_scouting_history`.
- **Handler:** `tools/registry/observability.ts#observabilityToolEntries:427`; `field-work.ts#fieldWorkToolEntries`.
- **Engine mutation:** scouting records via `engine/scouting.ts`.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** bounded scouting history; `assertStateInvariants`.
- **Observation/alert:** `buildObservation`.
- **Ledger/NAV:** none for reads.
- Exact symbols: src/farmbench/tools/registry/observability.ts:427; src/farmbench/engine/soil.ts#projectWeedSeedbank:1158; src/farmbench/engine/observe.ts#buildObservation.

## Positive path
Read field status with a seedbank projection before planning a pass.

## Negative / guard path
Read a field with no scouting; assert empty history and enabling tool.

## Findings raised in this stage
L-41-3 fixed (projection caller now live).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
