# Findings and fixes

Audit of the narrow coverage-cap / permille-fallback lens. Re-derived from the
current tree on 2026-12-29 with fixed-seed (`seed: '1'`) probes in `probes/`.

## Findings (severity-ranked)

### H1 — The cap-fallback note fires on a resolution-driven quantization mismatch

**Severity: High.** Violates the core lens: the permille fallback must be
cap-driven, not resolution-driven.

- **Observed** (`probes/probe-01-caps-boundaries.seed1.out`, `resolution`):
  the same 40-acre F-001 order, same 2 hours, at `cellM: 10` emits
  `[work-orders] mask cap exceeded; falling back to permille bands: WO-R10
  (mask 24.771 acres disagrees with 24.000 worked acres)`, while
  `maskDetail` is `'full'` and `doneAcres` is unaffected (24.0 at all
  resolutions). At `cellM: 5` the same order emits no note. So the note varies
  by resolution and claims a cap fallback that did not happen.
- **Root cause:** `advanceWorkOrder` runs
  `Math.abs(impliedAcres - doneAcres) > Math.max(cellAcres * 4, order.acres * 0.01)`
  and calls the same `noteMaskFallback(..., 'mask ... disagree ...')`
  (`src/farmbench/engine/scheduler/work-orders.ts:1310-1317`) used for cap
  fallbacks (`:1319-1344`). The mask is a synthetic square:
  `coverageColumnSlices` rounds the 40-acre order to `ceil(402.3/10)=41`
  columns (`:1020-1048`), so the mask covers 41.55 acres for a 40-acre order —
  3.9% error versus a 1% tolerance.
- **Fix:** (a) give the mask/acres disagreement its own note code/string and do
  not reuse `WORK_ORDER_MASK_FALLBACK_NOTE` when `maskDetail` stays `'full'`;
  (b) size the tolerance to the ceil-rounding error of the grid (e.g.
  `cols*rows*cellM²/ACRES_TO_SQM - order.acres`) or build the grid from the
  real field `widthM/lengthM` so the residual stays within one cell; (c) emit
  `WORK_ORDER_MASK_FALLBACK_NOTE` only when `doneRuns` really became permille
  bands.

### H2 — `WORK_ORDER_MASK_RUN_CAP` has no live producer; the run-cap fallback is dead

**Severity: High.** The documented guarantee cannot be exercised through the
public tool surface or the scheduler.

- **Observed** (`probes/probe-01-caps-boundaries.seed1.out`, `runCap`): a
  40-acre order with **600 explicit zones** at `cellM: 5` reaches completion
  with `maxRunsObserved: 2` (cap 512). `reachableFromLiveStripRasterizer:
  false`.
- **Root cause:** `advanceWorkOrder` fills zones sequentially and
  `encodeMaskRuns` merges vertically identical spans
  (`src/farmbench/engine/scheduler/work-orders.ts:1129-1160`), so the mask is
  at most a prefix rectangle plus one partial rectangle (≤2 runs). The
  >512-run branch at `:1319-1324` is only reachable with a polygon mask or
  pre-built checkerboard; `order.coverage.polygon` has no tool setter and no
  live caller passes `polygonCoverageMaskingEnabled` (see M4). Tests only call
  `assertCoverageInvariants` directly (`tests/unit/engine/enh-slice-19.test.ts`).
- **Fix:** wire a real complex-mask producer (field geometry / field polygon
  passed into `advanceWorkOrder` from `runScheduler`) and add a test that
  drives `advanceWorkOrder` past 512 encoded runs; or remove the run-cap claim
  from `lat.md/scheduler.md#Coverage encoding and zone commits` and treat it
  as a defensive guard.

### M1 — No agent-facing coverage contract before booking

**Severity: Medium.** The agent cannot see how coverage is encoded, what
`cellM` means, or the caps before creating an order.

- **Observed** (`probes/probe-02-dispatcher-cap-order.seed1.out`, `orientation`):
  the F-001 observation has no coverage/mask/cell keys and no work orders.
- **Root cause:** the `start_work_order` description contains no coverage text
  (`src/farmbench/tools/registry/scheduler.ts:347-357`); `cellM` enters only
  through the generated schema fallback (`src/farmbench/tools/input-schema-fallbacks.json`)
  with no description; the caps are published only to the UI session
  (`src/_elysia/app/src/sessions/observation.ts:8142-8144`) and `lat.md`.
  `get_grid_status` (`src/farmbench/tools/registry/grid.ts`) reports no caps.
- **Fix:** document `zones`/`cellM` and both caps in the tool description; add
  a bounded `coverageCaps` block to `get_grid_status` or `get_observation`.

### M2 — Terminal orders lose the bounded `coverageNote`

**Severity: Medium.** After completion the agent cannot read the bounded
reason/cap value.

- **Observed** (`probes/probe-04-mid-order-observation.seed1.out`, step 2):
  on completion `observationHasOrder: false`, `observationCoverageNote: null`.
  Raw `get_work_orders` still holds `coverage.maskDetail` + `doneRuns`
  (`probe-02` `rawMaskDetail: 'cell-cap'`), but no bounded
  `reason`/`capValue`, and `doneRuns` can be long.
- **Root cause:** `get_observation` filters terminal work orders
  (`src/farmbench/engine/observe-views.ts:7333-7335`).
- **Fix:** add a read-only single-order/archival view (or include a bounded
  terminal coverage summary in `get_work_orders`) that publishes
  `coverageNote` and `coverageRuns`.

### M3 — Whole-field orders get no coverage; invalid `cellM` silently becomes 10

**Severity: Medium.**

- **Source:** `createWorkOrder` attaches `coverage` only when `zones` is
  present (`src/farmbench/engine/scheduler/work-orders.ts:644-655`), and the
  tool forwards `cellM` only with zones
  (`src/farmbench/tools/registry-work-orders.ts:1334`). An agent passing
  `cellM: 1` without zones silently gets the legacy path (no mask, no note).
  `planForZoneRequest` maps any non-1/5/10 `cellM` to 10
  (`src/farmbench/tools/registry-work-order-zones.ts:262-265`).
- **Fix:** initialise an implicit whole-field zone or reject `cellM` without
  zones; reject invalid `cellM` instead of coercing it.

### M4 — Polygon/geometry/dirty-chunk seams have no live producer

**Severity: Medium (dead seam / perf).**

- **Source:** `polygonCoverageMaskingEnabled` and
  `coverageGeometryFromFieldEnabled` are resolved flags
  (`src/farmbench/engine/run-config.ts:320-329`) but no `advanceWorkOrder`
  caller passes `coverageOptions` (`src/farmbench/engine/scheduler/index.ts:1135`
  passes none); `zoneStepPolygon` is therefore unreachable from live play.
  `persistCoverageDirtyChunks` has no setter in any tool, so
  `coverage.dirtyChunks` is never persisted and
  `src/farmbench/engine/spatial/grid-tick.ts:1806-1820` always marks all chunks.
- **Fix:** wire the flags into the scheduler's `advanceWorkOrder` call (and
  persist dirty chunks for zoned orders), or delete the published seam.

### L1 — Newly created orders report `coverageNote: { mapState: 'unknown' }`

**Severity: Low.** `workOrderCoverageNote` falls through to `unknown` when
`maskDetail` is undefined (`work-orders.ts:1479-1481`); `probe-04` step 0 and
`probe-02` show this on a fresh order. Fix: return `undefined` until an advance
records a mask detail, or set an explicit `pending` state.

### L2 — Fallback notice repeats on every advance

**Severity: Low.** `probe-02` shows 2 identical notices for 2 advances
(`capNoticeCount: 2`). The scheduler pushes a fresh `emit` each time
(`src/farmbench/engine/scheduler/index.ts:1133-1148`). Fix: dedupe by
orderId+cap (e.g. one notice per order).

### L3 — Published `maxCols` cap is not enforced

**Severity: Low.** `coverageCaps.maxCols = MAX_COVERAGE_COLS` is reported in
the UI session observation (`src/_elysia/app/src/sessions/observation.ts:8144`),
but `assertCoverageInvariants` applies the cell cap directly and no longer
constrains columns to `MAX_COVERAGE_COLS` (see the comment at
`src/farmbench/engine/scheduler/work-orders.ts:937-942`). Fix: drop `maxCols`
from the published caps or relabel it as legacy.

### L4 — Agent tools do not publish `coverageInvariants`

**Severity: Low.** The UI computes `coverageInvariants: 'pass'|'fail'` and
`coverageRuns` (`src/_elysia/app/src/sessions/observation.ts:9294-9321`), but
no agent-facing tool returns them. Fix: add the same fields to the
observation work-order rows or a read-only work-order view.

### L5 — No test drives the run-cap branch or the quantization note

**Severity: Low.** `tests/unit/engine/work-orders-zones.test.ts` covers the
cell cap; `tests/unit/engine/enh-slice-19.test.ts` covers
`assertCoverageInvariants` with hand-built runs. No test advances an order
through `encoded.length > 512` or checks the `cellM: 10` mismatch note. Fix:
add both regressions.

## What works (not findings)

- Cell cap is detected and logged on the advance path; progress stays
  acres-exact and `assertCoverageInvariants` passes (`probe-01`, `probe-02`).
- The note sink from `runScheduler` through `WORK_ORDER_MASK_FALLBACK` notices
  is live and agent-readable via `get_notices` (`probe-02`, `probe-04`).
- `assertCoverageInvariants` rejects overlaps, >512 runs, out-of-range cells
  and invalid zone progress, directly and through `assertStateInvariants`
  (`probe-03`).
- Zone commits are idempotent and commit both zones for the capped order
  (`probe-02` `committedZones: ['Z-01','Z-02']`).


## Implementation status (post-fix, 2026-12-31)

Every finding below is **Implemented and verified** against the current tree.
The original audit evidence above is preserved unchanged.

### H1 — Quantization note no longer masquerades as a cap fallback (High) — Implemented and verified

- **Files/symbols:** `src/farmbench/engine/scheduler/work-orders.ts`
  (`WORK_ORDER_MASK_QUANTIZATION_NOTE`, `noteMaskQuantization`,
  `advanceWorkOrder`), `src/farmbench/engine/scheduler/work-orders.ts`
  (`WORK_ORDER_MASK_FALLBACK_NOTE` unchanged).
- **What changed:** the mask-vs-acres disagreement now emits the distinct
  `WORK_ORDER_MASK_QUANTIZATION_NOTE`; `WORK_ORDER_MASK_FALLBACK_NOTE` is used
  only when `doneRuns` actually becomes permille bands (run-cap/cell-cap/
  unsupported-resolution). The tolerance now includes the grid's ceil-rounding
  overshoot (`grid.cols*grid.rows*cellAcres - order.acres + cellAcres`), so the
  coarse-resolution drift is no longer flagged at all.
- **Evidence:** `tests/unit/engine/coverage-run-cap.test.ts` ("a
  resolution-driven mask drift is not reported as a cap fallback"); re-run of
  `probes/probe-01-caps-boundaries.seed1.ts` now shows `notes: []` at `cellM 10`
  and a cap-named note at `cellM 1`.

### H2 — Run-cap fallback has a live producer (High) — Implemented and verified

- **Files/symbols:** `src/farmbench/engine/scheduler/work-orders.ts`
  (`createWorkOrder` accepts `coveragePolygon`, stores `coverage.polygon`),
  `src/farmbench/engine/spatial/coverage.ts` (`clipMaskToPolygon`),
  `src/farmbench/tools/registry-work-order-zones.ts`
  (`coveragePolygonFromInput`), `src/farmbench/tools/registry-work-orders.ts`
  (`createOperationWorkOrder`), `src/farmbench/tools/registry/scheduler.ts`
  (`start_work_order` schema exposes `coveragePolygon`/`coverage_polygon`).
- **What changed:** a caller-supplied field-shape polygon clips the progress
  mask; a complex (checkerboard) polygon produces >512 encoded runs on the 5 m
  grid, driving the real run-cap fallback from the public tool surface.
- **Evidence:** `tests/unit/engine/coverage-run-cap.test.ts` ("a complex
  coverage polygon exceeds the run cap and falls back to permille bands")
  asserts `maskDetail: 'run-cap'`, permille `doneRuns`, a fallback note naming
  `run-cap 512`, and passing `assertCoverageInvariants`.

### M1 — Agent-facing coverage contract (Medium) — Implemented and verified

- **Files/symbols:** `src/farmbench/tools/registry/scheduler.ts` (`start_work_order`
  description + `zoneId`/`zones`/`cellM`/`coveragePolygon` schema entries),
  `src/farmbench/tools/registry/grid.ts` (`get_grid_status` publishes
  `coverageCaps` and per-order `coverageNote`).
- **Evidence:** `probes/probe-02-dispatcher-cap-order.seed1.ts` booking now shows
  the order accepted with the documented cellM; `tests/unit/engine/coverage-run-cap.test.ts`
  verifies `get_work_orders`; `get_grid_status` `coverageCaps` verified via the
  script run recorded in `verification.md`.

### M2 — Terminal orders keep bounded coverageNote (Medium) — Implemented and verified

- **Files/symbols:** `src/farmbench/tools/registry/observe.ts` (`get_work_orders`
  maps each row to include bounded `coverageNote`, `coverageRuns`,
  `coverageInvariants`), `src/farmbench/engine/observe-views.ts`
  (`workOrderCoverageSlice`).
- **Evidence:** `tests/unit/engine/coverage-run-cap.test.ts` ("observation and
  get_work_orders publish bounded coverage summary") asserts a completed
  `cell-cap` order still returns `coverageNote` `{mapState:'unavailable',
  reason:'cell-cap', capValue:100000}`, `coverageRuns: 1`, `coverageInvariants:
  'pass'`.

### M3 — Whole-field coverage and invalid cellM (Medium) — Implemented and verified

- **Files/symbols:** `src/farmbench/tools/registry-work-order-zones.ts`
  (`cellMValidationError`, `planForZoneRequest` now throws on invalid cellM
  instead of coercing, and honors an explicit `cellM` verbatim instead of
  coarsening it away), `src/farmbench/tools/registry-work-orders.ts`
  (`createOperationWorkOrder` rejects invalid `cellM` and rejects
  `cellM`/`coveragePolygon` without `zoneId`/`zones`).
- **Evidence:** `tests/unit/engine/coverage-run-cap.test.ts` ("invalid cellM is
  rejected instead of coerced to 10", "cellM without zone scoping is rejected",
  "an explicit cellM is honored on the tool create path", "coveragePolygon
  without zone scoping is rejected"). `probes/probe-05-post-fix-lifecycle.seed1.out`
  confirms an explicit `cellM: 1` on 40 acres reaches the `cell-cap` fallback.
- **Intentional behavior change:** callers that previously relied on silently
  coercing an invalid `cellM` to 10 now receive `VALIDATION_ERROR`; an explicit
  `cellM` above the cell cap now really falls back to permille bands (matching
  lat.md's documented contract) instead of being silently coarsened.

### M4 — Polygon/geometry/dirty-chunk seams wired (Medium) — Implemented and verified

- **Files/symbols:** `src/farmbench/engine/scheduler/index.ts` (`runScheduler`
  now passes `coverageOptions` with real scaled field geometry and the
  `polygonCoverageMaskingEnabled`/`coverageGeometryFromFieldEnabled` flags, and
  persists `dirtyChunks` for zoned orders),
  `src/farmbench/engine/scheduler/work-orders.ts` (`coverageGeometryForOrder`),
  `src/farmbench/engine/run-config.ts` (`coverageGeometryFromFieldEnabledFor`
  on by default; explicit `false` opts out).
- **Evidence:** scheduler harness run (in `verification.md`) shows a 5 m zoned
  order on the 200×809 m F-001 persists 3 chunks (real geometry, not the 4-chunk
  square) and `maskDetail: 'full'`; a 1 m order still reports `cell-cap`.

### L1 — Fresh orders no longer report `unknown` (Low) — Implemented and verified

- **Files/symbols:** `src/farmbench/engine/scheduler/work-orders.ts`
  (`workOrderCoverageNote` returns `undefined` while `maskDetail` is absent).
- **Evidence:** `tests/unit/engine/coverage-run-cap.test.ts` ("a fresh order has
  no coverage note until the first advance"); updated
  `tests/unit/engine/work-orders-zones.test.ts` expectation.

### L2 — Fallback notices deduped (Low) — Implemented and verified

- **Files/symbols:** `src/farmbench/engine/scheduler/index.ts` (`runScheduler`
  seeds a `fallbackNoticeSeen` set from existing notices and suppresses
  duplicates).
- **Evidence:** scheduler harness in `verification.md` shows one
  `WORK_ORDER_MASK_FALLBACK` notice for a cell-capped order across repeated
  ticks.

### L3 — `maxCols` dropped from published caps (Low) — Implemented and verified

- **Files/symbols:** `src/_elysia/app/src/sessions/observation.ts`,
  `src/_elysia/app/src/protocol.ts`,
  `src/_astro/src/components/game/coverage-receipt.tsx`; updated
  `src/_elysia/app/tests/observation.test.ts` and
  `src/_astro/tests/coverage-receipt.test.ts`.
- **Evidence:** `bun test src/_astro/tests/coverage-receipt.test.ts` (9 pass);
  the coverageCaps assertion in `observation.test.ts` passed.

### L4 — `coverageInvariants` and `coverageRuns` published to agents (Low) — Implemented and verified

- **Files/symbols:** `src/farmbench/engine/observe-views.ts`
  (`workOrderCoverageSlice`), `src/farmbench/engine/observe.ts`
  (`WorkOrderObservation`), `src/farmbench/tools/registry/observe.ts`
  (`get_work_orders`).
- **Evidence:** `tests/unit/engine/coverage-run-cap.test.ts` (agent-facing
  observability test).

### L5 — Run-cap / quantization regressions (Low) — Implemented and verified

- **Files/symbols:** new `tests/unit/engine/coverage-run-cap.test.ts` (7 tests).
- **Evidence:** `bun test tests/unit/engine/coverage-run-cap.test.ts` → 7 pass.

## Stale golden/reference artifacts (not regenerated)

Network/API manifest and golden-hash regeneration commands (`bun run
golden:update`, `bun run reference:year`, `bun run api:manifest`) were
intentionally not run. The following artifacts are stale relative to the
behavior changes and need regeneration in a dedicated pass:
- `docs/reference/tools/field-work-*.json` — `start_work_order` schema gained
  `zoneId`/`zones`/`cellM`/`coveragePolygon` descriptions; `get_grid_status`
  gained `coverageCaps`; `get_work_orders` rows gained `coverageNote`,
  `coverageRuns`, `coverageInvariants`.
- Any golden/reference hash covering a zoned work-order scenario, because live
  coverage masks now use scaled field geometry instead of a synthetic square
  and `dirtyChunks` are persisted on zoned orders.
