# Stage 5: Physics gating

Does an explicit standard flag allocate rasters or enable zone/cell physics reserved for
realism?

| Gate | Status |
| --- | --- |
| Exposed | n/a (no standard flag) |
| Reachable | n/a |
| Executed | Source-verified |
| Effective | Grid physics gated by data presence |
| Observable | Yes |
| Settled | Yes |
| Repeatable | Yes |

## Trace

- Tool/schema: none.
- Registration/availability: `gridTickEnabled` (`grid-tick.ts:328-332`).
- Handler: returns true only when some field has both a grid ref and zones. There is **no**
  `standard` branch in current source (corrected: `lat.md/spatial-realism.md:5` still says
  "returns false for `standard`", but that is stale - the gate is pure data presence).
  `applyGridTickToState` returns the state by
  reference when the gate is false (`grid-tick.ts:1067`), so no rasters are allocated.
- Engine mutation: none when gated off.
- Scheduler/Night caller: agronomy tail.
- Persisted state/invariants: no grid state written when gated off.
- Observation/alert: n/a.
- Ledger/NAV: none.
- Source symbol: `grid-tick.ts:1067`.
- Evidence class: source-verified.

Because there is no separate standard flag, there is nothing that could switch on
realism-only physics: the gate is the presence of grid ref + zones, and the default run is
already the realism mode.
