# Stage 8: Evidence and settlement

Does the probe show per-cell weather changing grid state and downstream outcomes, or is the field advisory-only?

Verdict: **Partially functional; not runtime-probed.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | `get_grid_status` zone moisture and `qDayByZone`. |
| Reachable | Yes | Observe tools. |
| Executed | Not re-probed | No probe authorised. |
| Effective | Partial | Water/thermal/hail affect `qDay`; drift does not. |
| Observable/recoverable | Partial | `nutrientQByZone` and deltas not exposed. |
| Settled/durable | Yes | `gridQuality` persisted. |
| Repeatable/economical | Yes | Seeded. |

## Per-stage trace

- Tool/schema: `get_grid_status`.
- Registration/availability: `gridToolEntries`.
- Handler: `liveGridSummary` (`grid.ts:48-131`).
- Engine mutation: none.
- Scheduler/Night caller: `applyGridTickToState`.
- Persisted state/invariants: `GridQualityState` (`grid-tick.ts:208-217`).
- Observation/alert: zone moisture, `qDayByZone`, LOD warning.
- Ledger/NAV: `zone-nav.ts`, harvest.
- Source symbol: `spatial/grid-tick.ts#applyGridTickToState`.
- Evidence class: source-verified; runtime not re-probed.

The per-cell weather is real and affects grid state. It is not advisory-only. But the agent's view is limited to a post-Night zone mean, and the drift/spray branch has no live input.
