# Stage 7 — Visible degradation

**Question:** is the cap fallback observable to the agent through state or observation, not only in an
internal log?

## What works (source-verified)

- `work-orders.ts#WorkOrderCoverage.maskDetail` (:413–425, written at :1315) persists the cap reason on the
  work order itself. `#workOrderCoverageNote` (:1426–1452) projects it to
  `{mapState:'full'|'simplified'|'unavailable'|'unknown', reason?: 'run-cap'|'cell-cap'|
  'unsupported-resolution', capValue?}`.
- **Projection chain:** `observe-views.ts#workOrderCoverageSlice` (:2077–2082) attaches `coverageNote` to
  each `WorkOrderObservation` (:4856); `engine/observe.ts#WorkOrderObservation` declares the field
  (:1983–1988). `tools/registry/scheduler.ts#get_work_order_resume` also publishes
  `coverage: workOrderCoverageView(prior)` (:1156). So an agent reading `get_observation` or
  `get_work_orders` sees `mapState`/`reason` rather than a silent "full cover".
- **Notice chain:** `scheduler/index.ts:1124–1130` → `effects.ts#applyEffects:165–182` → `state.notices`
  with code `WORK_ORDER_MASK_FALLBACK` → `observe#buildObservation` notice slice. `lat.md/scheduler.md#Coverage
  encoding and zone commits` explicitly requires the stable fallback note through a caller-supplied sink.
- LOD degradation is separately visible: `grid-tick#applyGridTickToState` emits `GRID_LOD_DOWNGRADE`
  notices (:1614–1629) and `get_grid_status.lod.degraded/warning` reports it; `lat.md/spatial-internals.md#Level
  of detail` says a downgrade can never be silent.

## What is broken / missing for an AI agent

- **Two unrelated "degradation" channels with no combined view (prior F5, unchanged).** The mask-cap
  fallback surfaces on the *work order* (`coverageNote`, `WORK_ORDER_MASK_FALLBACK` notice) while grid
  fidelity loss surfaces in the *grid status/briefing* (`GRID_LOD_DOWNGRADE`, `lod.degraded`). An agent
  under the 1 m lens must query both and correlate them; `get_grid_status` rows include `dirtyZones` but not
  `maskDetail`, and `get_observation` work orders do not include a grid LOD flag. The two fidelity losses
  have different vocabularies (`mapState: 'unavailable'` vs `lod.degraded: true`).
- **Neither channel fires in the canonical 1 m season through the tool surface.** As shown in
  `06-coverage-cap.md`, `cellM` is unpassable and the 40-acre field at 10 m is far below both caps; at the
  default 256 MB LOD cap `lat.md/validity.md:39` says a 1 m grid fits, so `lod.degraded` stays false. The
  agent can *see* the fields that would report degradation, but the benchmark never produces an observation
  demonstrating it. This is the central gap for the "degrades visibly past the mask cap" lens.
- `lat.md/spatial-internals.md#Level of detail` notes `resampleFieldGridToCellM` has no live caller; that is
  an engine helper gap, outside the agent surface.

## How to fix

- Add a single `degradation` block to `get_grid_status` rows summarising both `lod.degraded` and any
  active work-order `coverageNote` (`reason`, `mapState`, `capValue`) for that field, so the agent sees one
  combined fidelity statement.
- Once `cellM` is exposed (fix in `06-coverage-cap.md`), ensure the resulting
  `WORK_ORDER_MASK_FALLBACK` notice survives the bounded notice cap in `buildObservation` (it is a normal
  notice with a generated id; no special dedupe), and add a briefing alert naming `get_grid_status`.
- Keep the LOD notice and mask notice codes distinct but document both under one "fidelity loss" section in
  `lat.md/scheduler.md` / `lat.md/tool-plumbing.md`.

## Evidence chain

`work-orders.ts#workOrderCoverageNote:1426` → `observe-views.ts:2080/4856` → `observe.ts#WorkOrderObservation`;
`scheduler/index.ts:1124` → `effects.ts:165` → `state.notices`. **source-verified**.
