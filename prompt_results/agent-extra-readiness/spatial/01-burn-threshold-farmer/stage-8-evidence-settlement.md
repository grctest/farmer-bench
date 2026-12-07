# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that the per-cell burn guarantee holds, or is the mechanic cosmetic?

Verdict: **Not verifiable without a probe; source evidence says partially functional.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | `get_grid_status` exposes `qDayByZone`. |
| Reachable | Yes | Phase `'*'` grid tool. |
| Executed | Not re-probed | No dispatcher probe authorised. |
| Effective | Partial | Quality changes are real but not attributable to application. |
| Observable/recoverable | Partial | `nutrientQByZone` is never surfaced. |
| Settled/durable | Yes | `gridQuality` persisted; harvest/NAV consume it. |
| Repeatable/economical | Yes | Seeded, chunk-sorted, deterministic (`grid-tick.ts` header). |

## Per-stage trace

- Tool/schema: `get_grid_status`.
- Registration/availability: `gridToolEntries` order 1.7.
- Handler: `liveGridSummary` (`grid.ts:48-131`).
- Engine mutation: none.
- Scheduler/Night caller: stats refreshed by `applyGridTickToState`.
- Persisted state/invariants: snapshot/delta codecs (`grid-tick.ts:1359-1600`).
- Observation/alert: `qDayByZone`, `fieldQDay`, LOD warning; **not** `nutrientQByZone`.
- Ledger/NAV: via harvest and zone NAV.
- Source symbol: `tools/registry/grid.ts#liveGridSummary`.
- Evidence class: source-verified; runtime not re-probed.

## Assessment

The guarantee "per-cell thresholds match legacy scalars" is provable from source because both paths call one function. The guarantee "never mean-dilute partial coverage" is only partly true (stage 4). The guarantee "a burn caused by the agent's pass is observable and settles" is not provable from source: the deposit and the burn read different stores. A `--seed 1`/42 probe comparing a half-field 2x pass against a whole-field 1x pass would be the decisive evidence, and was not run under this audit's constraints.
