# Stage 7: Observation and alerts

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `get_value_added_status` plus `buildObservation` slices | `src/farmbench/tools/registry/value-added-processing.ts`; `src/farmbench/engine/observe.ts#buildObservation` |
| Reachable | Read-only | same |
| Executed | Profiles, lines, batches, age and shelf life projected from state | same |
| Effective | Pending-spoilage alert driven by `VALUE_ADDED_PENDING_EXPIRY_DAYS` | `src/farmbench/engine/observe-alerts.ts` |
| Observable | Next enabling tools `process_value_added_batch` and a sale | `lat.md/tool-catalog.md` |
| Settled | Read-only | same |
| Repeatable | Pure projection | same |

## Trace and notes

- Alerts read the same batch records the Night writes, so the warning cannot disagree with spoilage.
- The capacity readout is per line and per day (`processedTodayKgByLine`), matching the process gate.

Findings: none.
