# Stage 5 - Cell-cap boundary

Past `WORK_ORDER_MASK_CELL_CAP`, does the path silently return null?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Fallback effect (via `advanceWorkOrder`). |
| Reachable | Yes | Large order at fine `cellM`. |
| Executed | Yes | `coverageGridForOrder` returns null (957); `advanceWorkOrder` else branch notes (1268-1271). |
| Effective | Yes | Permille bands used. |
| Observable | Yes at live caller | `noteMaskFallback(order.id, '... cells over cap', onNote)`. |
| Settled/durable | Partial | Bands persisted; note transient. |
| Repeatable | Yes | Deterministic. |

## Trace

- **Constant:** `WORK_ORDER_MASK_CELL_CAP = 100_000` (`work-orders.ts`, 875).
- **Helper:** `coverageGridForOrder` returns `null` when `grid.cells > WORK_ORDER_MASK_CELL_CAP` (957) - silently to its direct caller.
- **Live caller:** `advanceWorkOrder` (1219-1222) handles `grid === null`: it recomputes `cells = areaSqM / (cellM*cellM)` and, when over cap, emits the note (1263-1271). So the live path is **not** silent.
- **Scheduler/Night caller:** effect stream (`index.ts`, 1038-1052).
- **Source symbol:** `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder`, `#WORK_ORDER_MASK_CELL_CAP`.
- **Evidence class:** source-verified.

## Result

Functional at the live caller; the suspected "silent cell-cap null" is refuted for `advanceWorkOrder`. Caveats: (a) the helper itself is silent to any future direct caller; (b) the note for an unsupported `cellM` (not 1/5/10, line 931) is not emitted because cells may be under cap - a resolution-driven silent fallback for direct engine callers (finding F12-4). The public zone tool restricts `cellM` to 1/5/10.
