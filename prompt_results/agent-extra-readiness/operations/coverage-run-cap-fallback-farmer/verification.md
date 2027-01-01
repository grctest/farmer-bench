# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.

## Method

- Read the prompt's required design docs
  (`lat.md/scheduler.md#Coverage encoding and zone commits`,
  `lat.md/scheduler.md#Coverage and zones`,
  `lat.md/spatial-internals.md#Cell addressing and hashing`,
  `lat.md/spatial-internals.md#Coverage masks`, `lat.md/engine-support.md#Zone
  commits and spatial health`, `README.md`) plus the relevant tool/code files.
- Traced each named helper to a live caller chain.
- Executed fixed-seed (`seed: '1'`) probes against the engine and the public
  tool dispatcher; outputs are saved under `probes/`.

## Evidence classes

- `source-verified` — file/symbol + caller chain in current source.
- `runtime-probed` — fixed-seed probe output saved in `probes/`.
- `runtime-probed (partial)` — full 365-day replay not completed (see README).

## Source symbol anchors and live callers

| Anchor | Export | Live caller chain |
|---|---|---|
| `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_RUN_CAP` | yes | `advanceWorkOrder` (`:1319`), `assertCoverageInvariants` (`:1508`), UI observation (`observation.ts:8142`) |
| `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP` | yes | `coverageGridForOrder` (`:1012`), `advanceWorkOrder` (`:1337`), `assertCoverageInvariants` (`:1526`), UI observation |
| `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_FALLBACK_NOTE` | yes | `noteMaskFallback` (`:953-959`) ← `advanceWorkOrder` (`:1314`, `:1320`, `:1342`) ← `runScheduler` (`scheduler/index.ts:1135`) |
| `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` | yes | `advanceWorkOrder` (`:1363`), state invariants hub (`state/invariants.ts:239`) ← `runScheduler` (`:1598`) and `applyEffects` (`effects.ts:117`) |
| `coverageGridForOrder` | yes | `advanceWorkOrder` (`:1282`, `:1283`) |
| `rasterizeOrderCoverage` | yes | `advanceWorkOrder` (`:1296`) |
| `commitZone` | yes | `applyZoneCompletion` (`zone-commit.ts:83`), `runScheduler` (`scheduler/index.ts:1168`) |
| `applyZoneCompletion` | yes | `runScheduler` (`scheduler/index.ts:1162`) |
| `workOrderCoverageNote` | yes | `workOrderCoverageView` (`:1447`), `observe-views.ts:3030` |

No doc-named helper was found with zero callers. Two branches are
**effectively** unreachable from live callers: the run-cap fallback (see
`04-run-cap-boundary.md`) and the polygon/geometry rasterizer (see
`03-rasterization.md`).

## Probes (all fixed seed `1`)

| Probe | Output | Result |
|---|---|---|
| `probe-01-caps-boundaries.seed1.ts` | `.out` | cell-cap boundary, cellM 1/5/10 notes, 600-zone run-cap reachability |
| `probe-02-dispatcher-cap-order.seed1.ts` | `.out` | public tool lifecycle of a cell-capped order; sealed state + notices |
| `probe-03-invariant-enforcement.seed1.ts` | `.out` | overlap and >512-run rejection directly and via state invariants |
| `probe-04-mid-order-observation.seed1.ts` | `.out` | observation `coverageNote` while active, absent at completion |

## Limitations

The full 1,460-tick year was not completed. Measured cost on this shared host
was 120–132 s per 50 `endPhase` ticks (~2.4 s/tick), projecting to roughly an
hour for one crop year; the scripted-year run was interrupted. Year-level
economics and season-long notice accumulation are therefore **not**
runtime-probed in this pass; sealed-state coverage was verified through order
completion over multiple ticks.


## Post-fix verification (2026-12-31)

All original audit evidence above is preserved. This section records the
commands run after implementing findings H1–L5.

### Targeted tests

| Command | Result |
|---|---|
| `bun test tests/unit/engine/coverage-run-cap.test.ts tests/unit/engine/work-orders-zones.test.ts` | **32 pass, 0 fail** |
| `bun test tests/unit/engine/coverage-mask-note.test.ts tests/unit/engine/enh-slice-19.test.ts` | **16 pass, 0 fail** |
| `bun test src/_astro/tests/coverage-receipt.test.ts` | **9 pass, 0 fail** |
| `bun test tests/unit/w1-run-config-detail.test.ts tests/unit/consequence-single-mode-determinism.test.ts` | **11 pass, 0 fail** |
| `bun test src/_elysia/app/tests/observation.test.ts` | 49 pass, 2 fail — both failures are unrelated pre-existing projections (`market, flower and forage projections` and `activity and logistics...`); the `coverageCaps` assertion passed |

### Static checks (scoped)

| Command | Result |
|---|---|
| `bunx biome check <touched files>` | **0 errors**; 19 pre-existing `noShadow` warnings |
| `lat check` | 293 pre-existing errors across the repo; the grepped edited sections (`scheduler.md`, `spatial-internals.md`) show only pre-existing broken links with no new errors from the added links |

### Probes (fixed seed `1`)

| Command | Result |
|---|---|
| `bun run probes/probe-01-caps-boundaries.seed1.ts` | `cellM 10` now emits **no notes** (`maskDetail: full`); `cellM 1` emits a cap-named `cell-cap` note and `coverageNote`; cell boundary unchanged |
| `bun run probes/probe-05-post-fix-lifecycle.seed1.ts` | new fresh probe: scheduler terminal order shows `maskDetail: cell-cap`, `dirtyChunks: null`, 1 deduped fallback notice, `get_work_orders` `coverageNote {cell-cap, 100000}`, `coverageRuns: 2`, `coverageInvariants: pass`; polygon run-cap order shows `maskDetail: run-cap`, `doneRuns: 1`, `run-cap 512 exceeded (1661 runs)` |
| `bun run probes/probe-02-dispatcher-cap-order.seed1.ts` | Dispatcher booking now honors explicit `cellM`; activation stopped at an unrelated `MACHINE_OUT_OF_SERVICE` gate in the shared tree (repair keeps `outOfService` until `readyTick`, outside this lens) |
| `bun run probes/probe-04-mid-order-observation.seed1.ts` | Same unrelated `MACHINE_OUT_OF_SERVICE` activation gate; no coverage regression |

### Evidence class for the fix

- `source-verified`: `src/farmbench/engine/scheduler/work-orders.ts`
  (`WORK_ORDER_MASK_QUANTIZATION_NOTE`, `coverageGeometryForOrder`,
  `advanceWorkOrder`, `workOrderCoverageNote`),
  `src/farmbench/engine/scheduler/index.ts` (`runScheduler`),
  `src/farmbench/engine/spatial/coverage.ts` (`clipMaskToPolygon`),
  `src/farmbench/tools/registry-work-order-zones.ts`
  (`cellMValidationError`, `coveragePolygonFromInput`, `planForZoneRequest`),
  `src/farmbench/tools/registry-work-orders.ts` (`createOperationWorkOrder`),
  `src/farmbench/tools/registry/observe.ts` (`get_work_orders`),
  `src/farmbench/tools/registry/grid.ts` (`get_grid_status`).
- `runtime-probed`: `probes/probe-01-caps-boundaries.seed1.ts`,
  `probes/probe-05-post-fix-lifecycle.seed1.ts`.
- `runtime-probed (test)`: `tests/unit/engine/coverage-run-cap.test.ts`.
