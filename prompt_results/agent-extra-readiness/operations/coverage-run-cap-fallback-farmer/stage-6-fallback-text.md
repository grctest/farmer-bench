# Stage 6 - Fallback text

Does `WORK_ORDER_MASK_FALLBACK_NOTE` state the permille deterministically, independent of resolution?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Effect message. |
| Reachable | Yes | On either cap. |
| Executed | Yes | `noteMaskFallback` (`work-orders.ts`, 895-901). |
| Effective | Partial | Text is fixed; reason is appended. |
| Observable | Partial | No permille value in the text. |
| Settled/durable | No | Not stored on the order. |
| Repeatable | Yes | Fixed prefix. |

## Trace

- **Constant:** `WORK_ORDER_MASK_FALLBACK_NOTE = '[work-orders] mask cap exceeded; falling back to permille bands'` (887-888).
- **Emission:** `onNote(\`${WORK_ORDER_MASK_FALLBACK_NOTE}: ${orderId} (${reason})\`)` (900).
- **Reasons:** `"${encoded.length} runs over cap"` (1258), `"${Math.round(cells)} cells over cap"` (1269), or a mask/acre disagreement (1250-1254). The first two are resolution-dependent counts; none reports the committed permille.
- **Order view:** `workOrderCoverageView` exposes `doneRuns` but no `fallback` flag (1360-1376).
- **Source symbol:** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_FALLBACK_NOTE`.
- **Evidence class:** source-verified.

## Result

Partial. The note does not state the permille; an agent must inspect `doneRuns` to learn it, and the note disappears from the transient effect stream. Finding F12-1.
