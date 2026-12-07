# Stage 1 — Orientation

Under a fixed seed, does the agent see grid geometry, per-cell quality channels and the last
closed day before it acts?

**Verdict: Partially functional.** Geometry, `cellM`, checksum and `lastNightClosed` are exposed;
per-cell/per-zone closed quality is exposed only transiently through the global stats.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `get_grid_status`: `cellM`, `checksum`, `liveChecksum`, `lastNightClosed`, `lod.*` (`tools/registry/grid.ts:97-120`). |
| Reachable | observe domain, phase `*`, read-only. |
| Executed | Live summary needs `gridWorld`/`seed`/`rollupCache`; dispatcher supplies them (`dispatcher.ts:1446-1447`). |
| Effective | Reads the live entry (`grid-tick.ts:487-493`). |
| Observable | Per-zone qDay from `lastGridTickStats` only (F11-02). |
| Settled | `entry.lastNightClosed` persists; stats do not. |
| Repeatable | Deterministic. |

## Stage trace

- **Tool/schema:** `get_grid_status`.
- **Registration/availability:** observe, order 1.7.
- **Handler:** `liveGridSummary` (`registry/grid.ts:48-131`).
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** `GridFieldEntry` world state.
- **Observation/alert:** `lastNightClosed`, checksum, qDay stats.
- **Ledger/NAV:** none directly.
- **Source symbols:** `tools/registry/grid.ts#liveGridSummary`, `grid-tick.ts#lastGridTickStats`.
- **Evidence class:** source-verified.

Per-zone closed means come from `stats.qDayByZone` (`registry/grid.ts:118`), and `lastStats` is
replaced on every tick (`grid-tick.ts:1273`), so the value is only fresh in the phase right after
Night.
