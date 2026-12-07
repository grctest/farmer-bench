# Stage 6 — Quiet hint

Confirm `quietDayHint` is null whenever a warn-or-worse alert or near deadline exists.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `quietDayHint` (zone-observation.ts:94) |
| Reachable | Pass | dispatcher sets `quietDay` (dispatcher.ts:1569) |
| Executed | Not re-probed | — |
| Effective | **Partial** | checks only zone alerts (line 119) + 3-day deadlines + work orders |
| Observable/recoverable | Pass | boolean in sleep result |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | pure |

- Non-zone warn/high alerts (cash flow, herd-health, wildlife, security) do **not** suppress the hint (F07-1).
- Near-deadline check is wrap-aware for obligations and uses due-year for scheduled items (lines 104-117).
- Source symbol: `src/farmbench/engine/realism/zone-observation.ts#quietDayHint`.
- Evidence class: source-verified.
