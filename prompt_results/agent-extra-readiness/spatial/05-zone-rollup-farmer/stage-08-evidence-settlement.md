# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that the rollup guarantee holds,
or is the mechanic cosmetic?

| Gate | Status |
| --- | --- |
| Exposed | Yes |
| Reachable | Yes |
| Executed | Not re-probed this audit |
| Effective | Yes (source-verified) |
| Observable | Partially (tool, not briefing) |
| Settled | Yes |
| Repeatable | Yes (seeded) |

## Trace

- Tool/schema: `get_grid_status` (`tools/registry/grid.ts`).
- Registration/availability: registered; live summary needs session grid context.
- Handler: reads `lastGridTickStats()` and `cachedZoneMean` (`grid.ts:95-119`).
- Engine mutation: Night close writes `gridQuality`; `qDay` persists in snapshots
  (`engine/spatial/io.ts:107`, `:171`).
- Scheduler/Night caller: `grid-tick.ts:1137`.
- Persisted state/invariants: `qDay`/`qDayByZone` are snapshot fields; `qDay` is clamped.
- Observation/alert: not in `buildObservation`; only via the grid tool. `lastGridTickStats`
  is a module-global array overwritten by the last tick, so concurrent sessions can read
  another run's stats (ZR-02, Medium).
- Ledger/NAV: quality reaches NAV through stages 5–6.
- Source symbol: `grid-tick.ts:274`, `tools/registry/grid.ts:95`.
- Evidence class: source-verified; runtime **not re-probed**.

The mechanic is not cosmetic: it is written into canonical state and consumed by harvest and
NAV. The weakness is observability scoping, not settlement.
