# Stage 6: Field quality and NAV

Does changing one zone's quality move field quality and NAV by the correctly weighted
amount in the same seeded run?

| Gate | Status |
| --- | --- |
| Exposed | Yes |
| Reachable | Yes |
| Executed | Every Night close / harvest / score |
| Effective | Yes |
| Observable | Yes |
| Settled | Yes (gridQuality + score) |
| Repeatable | Yes (seeded) |

## Trace

- Tool/schema: none; engine path.
- Registration/availability: `gridQualityFactorFor` (`grid-tick.ts:230`).
- Handler: returns the field `qDay`, or the zone `qDayByZone[zoneId]` when a zone is named,
  clamped to `[0,1]` (`:235-242`).
- Engine mutation: Night close writes `gridQuality` (`grid-tick.ts:1274`).
- Scheduler/Night caller: the agronomy system tail runs `applyGridTickToState`
  (per `lat.md/spatial-internals.md:5`); harvest and completion read the factor.
- Consumers: `engine/crop-completion.ts:1415`, `engine/crop-completion-harvest.ts:426`
  (yield/grade), and `zoneCropValues` (NAV factor, `zone-nav.ts:54`).
- Persisted state/invariants: `gridQuality` is part of `FarmState`; `qDay` is bounded by
  construction.
- Observation/alert: `get_grid_status` shows `fieldQDay`/`qDayByZone`.
- Ledger/NAV: zone quality scales the growing/perennial value, so a lower-quality zone lowers
  NAV proportionally to its stand value (and its acres through the stand).
- Source symbol: `grid-tick.ts:230`, `crop-completion.ts:1415`, `scoring.ts:1197`.
- Evidence class: source-verified.

Because the field mean is acreage-weighted, a small high-quality zone cannot outvote a large
low-quality zone in `qDay`; each zone's own `qDayByZone` is used for its NAV.
