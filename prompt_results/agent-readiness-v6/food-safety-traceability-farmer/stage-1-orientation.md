# Stage 1 — Orientation

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`get_food_safety_status`, `get_herd_status`, `get_observation`; withdrawal countdowns, lineage, holds, enabling tools without seeding a buyer-test outcome.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | status tools registered once; `get_food_safety_status` in `w3-read-tools.ts`. | source-verified |
| Reachable | phase `'*'` reads. | source-verified |
| Executed | read-only projection; `basis` field discloses estimate source. | source-verified |
| Effective | withdrawal/hold flags derived from persisted treatments. | source-verified |
| Observable/recoverable | alerts name enabling tools; no seeded outcome leaked. | source-verified |
| Settled/durable | no cash effect. | source-verified |
| Repeatable/economical | repeated reads stable. | source-verified |

## Complete trace
- **Tool/action and schema:** `get_food_safety_status`, `get_herd_status`, `get_observation`.
- **Handler:** `w3-read-tools.ts#foodSafetyStatusTool:402`, `foundation.ts#herdStatus`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** treatment clocks from `livestock-health.ts`.
- **Observation/alert:** `buildObservation` surfaces holds.
- **Ledger/NAV:** none.
- Exact symbols: src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool:402; src/farmbench/tools/registry/foundation.ts#herdStatus; src/farmbench/engine/observe.ts#buildObservation.

## Positive path
Read safety/herd status before sale; see withdrawal countdown and lineage holds.

## Negative / guard path
Read status with no treatments; assert clean estimate and no seeded buyer result.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
