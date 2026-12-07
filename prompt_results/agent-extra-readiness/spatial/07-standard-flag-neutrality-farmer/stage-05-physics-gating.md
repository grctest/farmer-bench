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
- Registration/availability: `gridTickEnabled` (`grid-tick.ts`).
- Handler: returns false for `standard`, otherwise requires a field with both a grid ref and
  zones (`lat.md/spatial-realism.md:5`). `applyGridTickToState` returns the state by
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
