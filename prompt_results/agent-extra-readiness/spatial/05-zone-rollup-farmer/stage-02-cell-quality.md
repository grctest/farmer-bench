# Stage 2: Cell quality

Does `qDayForCell` produce a bounded, GDD-weighted quality value for each cell?

| Gate | Status |
| --- | --- |
| Exposed | Yes (exported) |
| Reachable | No live engine caller |
| Executed | Not executed in the live tick |
| Effective | Pure function only |
| Observable | Via `qDay` rasters / `get_grid_status` |
| Settled | n/a |
| Repeatable | Yes (pure) |

## Trace

- Tool/schema: none; engine helper.
- Registration/availability: exported from
  `src/farmbench/engine/spatial-nutrients-spray-health.ts:1164`.
- Handler: geometric blend `Π Qc^sc`, clamped to `[0,1]`, throws unless sensitivities sum
  to 1 (`:1176-1189`). With no sensitivities it uses equal weights `1/6`.
- Engine mutation: none (pure).
- Scheduler/Night caller: **none**. `rg qDayForCell src/farmbench` returns only the
  definition. The live Night close uses `closeDayCell` from
  `src/farmbench/engine/spatial/kernels.ts:271`, called at
  `src/farmbench/engine/spatial/grid-tick.ts:969` with `DEFAULT_SENSITIVITIES`.
- Persisted state/invariants: live `qDay` is written to `field.qDay`.
- Observation/alert: `qDay` is rolled up and surfaced (stage 3).
- Ledger/NAV: via rollup.
- Source symbol: `spatial-nutrients-spray-health.ts:1164`, `kernels.ts:271`,
  `grid-tick.ts:969`.
- Evidence class: source-verified.

Result: the cell-quality mechanism is live through `closeDayCell`, but the named
`qDayForCell` helper is dead and would produce a different (equal-weight) blend than the live
kernel. Recorded as finding ZR-01.
