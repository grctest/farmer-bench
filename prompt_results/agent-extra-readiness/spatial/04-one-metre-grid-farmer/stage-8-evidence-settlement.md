# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that the 1 m grid guarantee holds, or is the mechanic cosmetic?

Verdict: **Partially functional; not runtime-probed.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | `get_grid_status` cellM, checksum, LOD, `qDayByZone`. |
| Reachable | Yes | Observe domain. |
| Executed | Not re-probed | No probe authorised. |
| Effective | Partial | Grid allocated and ticked 1,460 times; coverage mask at 1 m unreachable. |
| Observable/recoverable | Partial | Live checksum and snapshots (`grid-tick.ts:250-271`, `1359-1600`). |
| Settled/durable | Yes | Snapshot/delta codec with checksum validation. |
| Repeatable/economical | Yes | Chunk-sorted deterministic tick. |

## Per-stage trace

- Tool/schema: `get_grid_status`.
- Registration/availability: `gridToolEntries`.
- Handler: `liveGridSummary`.
- Engine mutation: none.
- Scheduler/Night caller: `applyGridTickToState`.
- Persisted state/invariants: `grid-chunk-delta-v1` records (`grid-tick.ts:1518-1600`).
- Observation/alert: checksums, dirty counts, zone quality.
- Ledger/NAV: `gridQualityFactorFor` at harvest and NAV.
- Source symbol: `spatial/grid-tick.ts#snapshotFieldGrid`, `#gridLiveChecksum`.
- Evidence class: source-verified; runtime not re-probed.

The 1 m grid is not cosmetic: it is allocated, advanced, hashed and snapshotted, and its quality settles. What is not demonstrated is the 1 m *coverage* path: the mask cap plus the default `cellM: 10` mean an agent's 1 m application is represented by permille bands, not the 1 m raster.
