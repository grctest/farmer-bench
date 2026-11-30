# Stage 1 — Identity and prerequisite

**Stage verdict:** Functional
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Field lookup | `water-operations.ts#setDrainageOutlet 546-558` | source-verified |
| Tile prerequisite | `water-operations.ts 548-558 / 588-598` | source-verified |
| Tool mode validation | `tools/registry/water-operations.ts 142-151` | source-verified |

## Complete trace

- **Exposed:** one `water_operations` outlet/block/unblock family
- **Reachable:** tile-drained field required; `install_tile` named as enabling tool
- **Executed:** `UNKNOWN_FIELD`/`NOT_FOUND` returned before any write
- **Effective:** no state change on a bare field
- **Observable:** specific rejection with enabling tool
- **Settled:** no cash posting
- **Repeatable:** field id validated, coefficient never caller-supplied

## Fix / next step

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `water-operations.ts#controlledDrainageRetention`, `outletControl`. No dispatcher probe, live provider, `bun test` or full suite was run.
