# Stage 7 — Live caller

**Question:** find live callers of the layer inventory; are any layers declared but never
advanced or read? For every helper the docs name, find its live callers — a published
function with no caller is a defect to record.

## Contract (docs)

- `lat.md/spatial-realism.md#Grid truth` (line 25): reserved kernels are opt-in via
  `run-config.ts#reservedRasterKernelsEnabled`; absent flags leave the default tick and
  every hash byte-identical.
- `lat.md/spatial-internals.md#Cell kernels` (line 15): `sprayDepositCell` "is advisory-only
  — no live engine system calls it"; `advanceReservedKernels` "the shared default path
  never calls".
- `lat.md/spatial-internals.md#Shards and reference close` (line 33):
  `verifyNightCloseParity` "has no live caller in `engine/` or `scripts/`".
- `lat.md/spatial-internals.md#Level of detail` (line 43):
  `resampleFieldGridToCellM` "has no live caller in `engine/` or `scripts/`".
- `lat.md/spatial-internals.md#Delta encoding` (line 51) names `encodeFieldDelta` as the
  phase-snapshot `grid-chunk-delta-v1` encoder.

## Verified caller map (grep across `src/`, callers included)

| Symbol (definition) | Live callers | Status |
|---|---|---|
| `layers.ts#LAYER_NAMES` | `allocFieldGrid`, `readCell`, `resampleFieldGridToCellM`, `gridMemoryBytes`; `grid-tick.ts` hash lists (778, 814, 305–311, 1522); `io.ts` (66, 85, 112, 153, 185); `grid-snapshots.ts#assertRestoredGridChecksum:168` | **live** |
| `layers.ts#QUALITY_CHANNELS` | `allocFieldGrid`, `gridMemoryBytes`, `resampleFieldGridToCellM`; `grid-tick.ts` (309, 1200–1212, 1493, 1756); `io.ts` (71, 89, 168) | **live** |
| `kernels.ts#sprayDepositCell` | `grid-tick.ts#updateDirtyChunks:1146` (called from `applyGridTickToState` → `runCellKernels`), `reserved-kernels.ts:106` | **live** — doc stale (L2) |
| `reserved-kernels.ts#advanceReservedKernels` | `grid-tick.ts#updateDirtyChunks:1224`, gated by `enableReservedKernels` from `reservedRasterKernelsEnabled(state.runConfig)` at 1582 | **live only under opt-in with no public producer** (H2) |
| `grid-tick.ts#encodeFieldDelta` | none outside tests (`tests/unit/engine/grid-audit-fixes.test.ts:604`, `grid-tick-wiring.test.ts:438`, `p1-spatial-realism.test.ts:220`) | **no live caller** (L3) |
| `grid-tick.ts#encodeRecordFieldDelta` | `grid-snapshots.ts#encodeAllLayerDeltas:78` → `persistGridSnapshots:51` | **live** — the actual phase encoder |
| `grid-tick.ts#decodeFieldDelta` | `grid-snapshots.ts#restoreGridSnapshotsForReplay:246` | **live** |
| `grid-tick.ts#gridSnapshotStatus` / `getGridStatus` | `tools/registry/grid.ts:172` → `get_grid_status` | **live** |
| `persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay` | `cli/commands/replay.ts:356` | **live** |
| `pool.ts#verifyNightCloseParity` | definition only (`pool.ts:164`) | **no live caller** (L3; docs acknowledge) |
| `layers.ts#resampleFieldGridToCellM` | definition only (`layers.ts:344`) | **no live caller** (L3; docs acknowledge) |
| `grid.ts#hashCells` | `grid-tick.ts` (4 sites), `io.ts` (2 sites) | **live** |
| `grid-tick.ts#gridQualityFactorFor` | `crop-completion-harvest.ts:658`, `crop-completion.ts:1429`, `observe-views.ts:3003` | **live** |

## What is broken or missing

- **H2:** the eight rasters advanced only by `advanceReservedKernels` have no public
  producer: `run-config.ts#resolveRunConfig:244–246` sets the flag only from a caller
  selection, and no CLI flag, tool, smoke driver or scripted driver supplies it. Declared,
  allocated, hashed, snapshotted — never advanced or read by the default loop.
- **L2:** `lat.md/spatial-internals.md#Cell kernels:15` says no live engine system calls
  `sprayDepositCell`, and `authority-map.ts:104–110` says "called at grid-tick.ts:712"
  (actual line 1146) while classifying it `advisory-with-caller`. Its deposit/damage feed
  `physicalQuality` (grid-tick.ts:1156–1158) → `runningDayQ.physical` → `qDay` →
  `gridQualityFactorFor` → harvest value, so the "no live caller" doc is simply wrong.
- **L3:** three published helpers have no non-test caller: `encodeFieldDelta`,
  `verifyNightCloseParity`, `resampleFieldGridToCellM`. The first is actively misleading
  because the doc names it as the phase-snapshot encoder while persistence uses
  `encodeRecordFieldDelta`.

## How to fix

1. H2: add a public producer for `enableReservedRasterKernels` (default-on in
   `resolveRunConfig` for realism, plus a CLI switch) or delete the dormant layers from
   the inventory; see stage 3.
2. L2: correct `spatial-internals.md:15` and `authority-map.ts:104–110` (line reference and
   rationale) to name `grid-tick.ts#updateDirtyChunks:1146` and its quality/NAV path.
3. L3: wire `encodeFieldDelta` into `snapshotFieldGrid`/`session-commit.ts#snapshotSessionGrid`
   for live-row snapshots, or amend `spatial-internals.md#Delta encoding` to name
   `encodeRecordFieldDelta` as the live encoder. Leave the other two documented as
   test-only or remove them.

## Evidence

source-verified grep with explicit callers; no runtime probe.
