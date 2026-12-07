# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that geometry is correct, or is it
only asserted in tests?

**Verdict: Functional.** The geometry is observable in every session through `get_grid_status`
(strip ranges, covered-cell counts, headland rows), and its effect on settlement is traceable to
`qDayByZone` → `zoneCropValues`. Unit tests are additional, not the only evidence.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | strip ranges + headland in `get_grid_status`. |
| Reachable | observe, phase `*`. |
| Executed | every read. |
| Effective | zone means feed field quality (`qDayRollup`) and NAV (`zone-nav.ts:54`). |
| Observable | yes. |
| Settled | `gridQuality`. |
| Repeatable | deterministic. |

## Stage trace

- **Tool/schema:** `get_grid_status`.
- **Handler:** `liveGridSummary`, `closeNightChunks`.
- **Engine mutation:** grid quality seam.
- **Scheduler/Night caller:** Night.
- **Persisted state/invariants:** zone index cache, `gridQuality`.
- **Observation/alert:** strips, headland, qDay per zone.
- **Ledger/NAV:** zone crop values scaled by `qDayByZone`.
- **Source symbols:** `grid-tick.ts#zoneStripsForField`, `realism/zone-nav.ts#zoneCropValues`.
- **Evidence class:** source-verified; no runtime probe.

The prompt's `bun test tests/unit/engine/crop-zones.test.ts` and
`tests/unit/engine/grid-tick-wiring.test.ts` probes were not run under this audit's no-runtime
constraint.
