# Stage 6 — LOD estimate

**Question:** reconcile the estimate layer count with the actual allocation, noting the
documented deliberate divergence. Is `LAYER_NAMES.length + QUALITY_CHANNELS.length + 3 + 2`
only for the LOD estimate, not the real persisted inventory?

## Contract (docs)

- `lat.md/spatial-internals.md#Level of detail` (line 41): `GRID_ESTIMATE_LAYERS` supplies
  the count for the pre-alloc estimate — "18 SoA layers + 6 accumulators + 3 weight/quality
  arrays" — while `spatial-realism.md#Grid truth` (line 29) says LOD downgrades are
  visible via `GRID_LOD_DOWNGRADE` notices.
- `lat.md/design-decisions#Resource discipline` (line 81) and
  `lat.md/design-decisions#Realism behind data presence` (line 51): estimate is
  `cells × layers × 4 / 1,048,576` against a 256 MB cap; the count is a memory projection,
  not a persisted-field authority.

## What works (source-verified)

`src/farmbench/engine/spatial/grid-tick.ts#GRID_ESTIMATE_LAYERS:125–126`:

```ts
export const GRID_ESTIMATE_LAYERS =
  LAYER_NAMES.length + QUALITY_CHANNELS.length + 3 + 2;   // 18 + 6 + 3 + 2 = 29
```

The code comment (118–124) names the two extra arrays: `thermalUnweighted` and
`thermalCount` on `GridFieldEntry` (188–189), which are persisted in `GridTickSnapshot`
(`grid-tick.ts:1946–1957`, written at 1977–1978, restored at 1995–2002). So the number 29
matches the complete resident/persisted array set when those two entry-local arrays are
counted; the doc's "18 + 6 + 3" (27) is the *persisted GridSnapshot* array count.

- **Estimate-only use:** `ensureFieldGrid` builds `lodInput.layers = GRID_ESTIMATE_LAYERS`
  (`grid-tick.ts:747–754`) and passes it to `decideLOD`/`enforceLOD`
  (`parallel/lod.ts#decideLOD`) at 755–758. No hash, snapshot, IO loop or tool uses this
  constant. `gridMemoryMBForEstimate` (1931–1937) uses it only when no resident field is
  available; otherwise it uses exact `gridMemoryBytes(field)`.
- **Deterministic geometry:** both the estimate and allocation derive cells from
  `grid.ts#gridGeometryFor` (43–76), so LOD decisions and allocation never round
  differently (`spatial-internals.md#Cell addressing and hashing:21`).
- **Visible downgrade:** `ensureFieldGrid` stores a warning and `applyGridTickToState`
  emits a `GRID_LOD_DOWNGRADE` notice once per field (1614–1630); `get_grid_status`
  surfaces `lod.degraded`, `lod.warning`, `lod.estMB` (`grid.ts:105–121`).

**Live-caller chain:** `applyGridTickToState:1603` → `ensureFieldGrid:747–758` →
`decideLOD`/`enforceLOD` → `lodBriefingWarning` → notice at `1614–1630` →
`get_grid_status#liveGridSummary.lod`.

## What is broken or missing

- The doc is imprecise rather than wrong: `spatial-internals.md:41` omits the `+2` thermal
  arrays and `grid-tick.ts:122–123` says "Bench docs count logical layers differently".
  The divergence is intentional and harmless at the 256 MB default cap; only tight caps
  change the decision. No functional defect found.
- L3 note: `layers.ts#resampleFieldGridToCellM` (344–413), the LOD resampler, has no
  non-test caller (see stage 7). Out of scope for LOD *policy* per the prompt's guardrail,
  but recorded as a named-helper liveness defect.

## How to fix

Clarify `spatial-internals.md#Level of detail` line 41 to read
"18 SoA layers + 6 accumulators + 3 weight/quality arrays (+2 entry-local thermal arrays
for the resident estimate = 29)" and cross-reference `grid-tick.ts#GRID_ESTIMATE_LAYERS`.
No code change needed.

## Evidence

source-verified; no LOD downgrade was triggered or probed at runtime.
