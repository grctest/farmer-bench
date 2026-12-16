# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that isolation holds, or is it only asserted in tests?

## What works

- **source-verified** per-session checksums and cache stats are exposed through the grid tool and session telemetry (`tools/registry/grid.ts:60-115`; `runner/session-commit.ts#sessionSpatialTelemetry`; `runner/dispatcher.ts:650-655`), so cross-world raster leakage would be visible as a checksum change in the innocent session.
- **source-verified** grid identity in the cache key (`gridIdentityFor`) makes memo collisions across worlds impossible while the grids are distinct objects.
- **committed-artifact** `tests/unit/parallel-rollup-cache.test.ts` covers cache scoping.

## Gaps

- **Zone-commit deltas are process-global.** `pendingZoneCommitDeltas` is keyed `${fieldId}::${zoneId}` (`grid-tick.ts:398-436`), queued by `queueZoneCommitDelta` (called from the zone-commit writer) and drained by the next Night tick of *any* session with that field id (`drainZoneCommitDeltas(field.id)`, :1586-1592). Two concurrent sessions share field ids (every run has `F-001` ...), so A's committed soil/deposit delta can be applied to B's raster.
- `lastStats`/`lastGridTickStats` is process-global too, so the grid status readout can show another session's last tick.

## Fix

- Key the pending deltas by world identity (or store them on the `GridWorld`), drain only from the owning world, and scope the last-tick stats per world. Add a two-session test that commits a zone in A and asserts B's raster and checksum are unchanged.
