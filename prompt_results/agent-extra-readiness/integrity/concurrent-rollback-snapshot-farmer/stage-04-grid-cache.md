# Stage 4 - Grid and cache

Is the grid deep-copied rather than aliased, and is the roll-up cache cleared on restore?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Field grid deep-cloned | Yes | `src/farmbench/runner/session-snapshot.ts:44` | source-verified |
| Dirty chunks cloned with prototype | Yes | `src/farmbench/runner/session-snapshot.ts:39-40` | source-verified |
| Thermal arrays copied | Yes | `src/farmbench/runner/session-snapshot.ts:46-47` | source-verified |
| Zone index cache cloned | Yes | `src/farmbench/runner/session-snapshot.ts:48-50` | source-verified |
| Roll-up cache cleared on restore | Yes | `src/farmbench/runner/session-snapshot.ts:147` | source-verified |
| Restored grid still ticks | Yes | `tests/unit/runner/invoke-batch-rollback.test.ts:61-102` | committed-artifact |

## Per-stage trace

- **Tool/schema**: `Map<string, GridFieldEntry>`.
- **Registration/availability**: internal.
- **Handler**: `cloneGridStore` -> `cloneGridEntry` per entry.
- **Engine mutation**: on restore the live store is cleared and refilled with the clones.
- **Scheduler/Night caller**: rollback path.
- **Persisted state/invariants**: `GridFieldEntry` is outside canonical state (`src/farmbench/engine/spatial/grid-tick.ts:161`), so no state invariant applies.
- **Observation/alert**: `sessionSpatialTelemetry` exposes a live checksum and cache stats.
- **Ledger/NAV**: n/a.
- **Source symbol**: `src/farmbench/runner/session-snapshot.ts#cloneGridStore`.
- **Evidence class**: source-verified; committed-artifact.

## What works

The clone is genuinely non-aliasing for every mutable array/typed array and preserves the `DirtyChunks` prototype (which a raw `structuredClone` would lose). The spec proves a restored world can still be ticked. The roll-up cache clear prevents stale rasters.

## What is broken or missing

Minor aliasing residual: `cloneGridEntry` spreads `...entry`, so `lastNightClosed` (an object) is shared by reference (`src/farmbench/runner/session-snapshot.ts:41-50`, type at `src/farmbench/engine/spatial/grid-tick.ts:169`). It is treated as an immutable value and reassigned rather than mutated, so this is Low and not raised as a separate finding.

## Fix

Optional: clone `lastNightClosed` explicitly (`{...entry.lastNightClosed}` when non-null) for defensive completeness.
