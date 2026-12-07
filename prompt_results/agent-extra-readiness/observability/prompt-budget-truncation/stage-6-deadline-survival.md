# Stage 6 - Deadline survival

Confirm the only approaching deadline still appears in the final prompt text.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| `deadlines` never trimmed by `trimSteps` | Pass | no deadline step in `prompt.ts:688-859` | source-verified |
| Deadlines preserved through floor truncation | Pass | `truncatePromptToFloor` embeds `observation.deadlines.slice(0,8)` (`:459-466`) |
| Nearest dropped deadlines preserved | Pass | `nearestDeadlines` (`:424-435,468`) |
| Deadline alert floor | Pass | `MAX_PROMPT_DEADLINE_ALERT_FLOOR` (`:217-218,702-713`) |
| Deadline id evidence on drop | Partial (cap 8) | `MAX_DROPPED_DEADLINE_ALERT_IDS` (`:222-223,726-730`) |

## Trace

- The only approaching deadline survives because the `deadlines` array is part of the observation body and is never a trim target; even the final floor-truncation payload re-embeds the first eight deadlines and any nearest dropped deadline alerts.
- Therefore the suspected defect - "deadlines are not a protected slice, so the only deadline can be dropped" - is **not** present on the traced path. The residual Low risk is that >8 deadline-bearing *alerts* lose their richer alert record (F-12-04); the deadline itself remains in `deadlines`.
- No fixed-seed busy day was captured to display the literal prompt text (runtime not re-probed).
