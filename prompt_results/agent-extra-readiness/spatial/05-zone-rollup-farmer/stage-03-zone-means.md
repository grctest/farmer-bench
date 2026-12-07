# Stage 3: Zone means

Are zone means weighted by worked area/acreage rather than a plain arithmetic mean of cells?

| Gate | Status |
| --- | --- |
| Exposed | Yes (`qDayRollup` exported) |
| Reachable | Yes |
| Executed | Yes, every cropped Night close |
| Effective | Yes |
| Observable | Yes (`qDayByZone`) |
| Settled | Yes (`state.gridQuality`) |
| Repeatable | Yes |

## Trace

- Tool/schema: none; engine helper.
- Registration/availability: `qDayRollup` at
  `src/farmbench/engine/spatial-nutrients-spray-health.ts:1198`.
- Handler: per zone it computes the arithmetic mean of that zone's cells
  (`:1209-1213`), then sums `mean * zoneAcres` and divides by total zone acres for the field
  (`:1214-1220`). Empty inputs default to 1.
- Engine mutation: none (pure).
- Scheduler/Night caller: `closeNightChunks` → `qDayRollup({cellsByZone, zoneAcres})` at
  `src/farmbench/engine/spatial/grid-tick.ts:996`, in the `clock.phase === 'night'` branch
  (`:1135-1153`).
- Persisted state/invariants: result stored as `qDay`/`qDayByZone` in `gridQuality`
  (`grid-tick.ts:1147-1153`, `:1274`).
- Observation/alert: `get_grid_status` reads `qDayByZone` (`tools/registry/grid.ts:117-118`).
- Ledger/NAV: `zoneCropValues` uses `qDayByZone` (stage 5); `gridQualityFactorFor` uses
  `qDay` (stage 6).
- Source symbol: `spatial-nutrients-spray-health.ts:1198`, `grid-tick.ts:996`.
- Evidence class: source-verified.

Within a zone the cells are area-uniform (rows of full width), so the arithmetic cell mean is
an area mean; across zones the mean is explicitly acreage-weighted. The suspected
"acreage weighting replaced by arithmetic mean" seam is **not** present at the zone level.
