# Stage 4 - Run-cap boundary

At `WORK_ORDER_MASK_RUN_CAP` merged runs, is the permille fallback note logged?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `WORK_ORDER_MASK_FALLBACK` effect. |
| Reachable | Yes | An order whose encoded mask exceeds 512 runs. |
| Executed | Yes | `if (encoded.length > WORK_ORDER_MASK_RUN_CAP)` (`work-orders.ts`, 1257). |
| Effective | Yes | `doneRuns = permilleBandsForProgress(...)` (1259). |
| Observable | Yes | `onNote` -> effect (`engine/scheduler/index.ts`, 1038-1052). |
| Settled/durable | Partial | Permille bands persisted; the note is transient. |
| Repeatable | Yes | Deterministic mask. |

## Trace

- **Constant:** `WORK_ORDER_MASK_RUN_CAP = 512` (`work-orders.ts`, 877).
- **Handler:** `advanceWorkOrder` (1256-1262).
- **Engine mutation:** `doneRuns` replaced by permille bands.
- **Scheduler/Night caller:** `engine/scheduler/index.ts` passes `onNote` (1043-1049) pushing `{ type:'emit', code:'WORK_ORDER_MASK_FALLBACK', message }`.
- **Observation/alert:** the effect enters the notice stream.
- **Source symbol:** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_RUN_CAP`.
- **Evidence class:** source-verified.

## Result

Functional. The boundary is exclusive (`> 512`), so 512 runs stay on the mask path and 513 falls back with a note `"... (513 runs over cap)"`. The note is reachable by the agent through the effect stream, though not stored on the order.
