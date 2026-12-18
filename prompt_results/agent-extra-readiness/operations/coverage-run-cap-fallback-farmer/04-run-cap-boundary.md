# Stage 4 — Run-cap boundary

**Question:** at `WORK_ORDER_MASK_RUN_CAP` merged runs, is the permille fallback note logged?

**Verdict: the code would log it, but the boundary is structurally unreachable through the live
public tool/dispatcher path.** The prior audit recorded "no real execution test"; this re-run
escalates that to a live-reachability defect.

## What works (source-verified)

- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_RUN_CAP` is `512` (:899). In
  `advanceWorkOrder`, after encoding (:1282): `if (encoded.length > WORK_ORDER_MASK_RUN_CAP)`
  (:1283) → `noteMaskFallback(order.id, '<n> runs over cap', onNote)` (:1284),
  `doneRuns = permilleBandsForProgress(...)` (:1285), `maskDetail = 'run-cap'` (:1286). Exactly
  512 runs stay `maskDetail: 'full'`.
- `assertCoverageInvariants` rejects any persisted `doneRuns` longer than the cap (:1472–1474),
  so fallback is the only legal outcome past it.
- Live note chain: scheduler `onNote` (`scheduler/index.ts:1124–1130`) pushes an `emit` effect
  `{ code:'WORK_ORDER_MASK_FALLBACK', message }` → `effects` → `applyEffects` (:1557–1559) →
  `effects.ts#applyEffect` `case 'emit'` (`src/farmbench/engine/effects.ts:165–182`) appends a
  `state.notices` row → `get_notices` / `get_observation`. So *if* the branch fires, an agent sees
  it and the state seals it.

## Gaps — F1 [High]

The branch's precondition cannot be satisfied by a live order:

1. The live caller passes no geometry/polygon options (`scheduler/index.ts:1120–1123`), so the grid
   is the square synthesis from `coverageGridForOrder(order)` (`work-orders.ts:956–960,1244–1247`).
2. `gridGeometryFor` uses `cols = rows = ceil(side/cellM)` (`grid.ts:64–65`) and
   `coverageGridForOrder` returns `null` once `grid.cells > WORK_ORDER_MASK_CELL_CAP = 100_000`
   (:976). A square grid that survives the cell cap therefore has `cols ≤ 316 < 512`.
3. Even below the cell cap, `advanceWorkOrder` fills zones sequentially in array order
   (:1199–1211), so at any advance the completed zones are a contiguous column prefix at 100%
   and at most one trailing zone is partial. `rasterizeOrderCoverage` builds rectangles anchored
   at row 0 (:1024–1050), and `encodeMaskRuns` merges rows with identical spans (:1108–1123), so
   the mask has at most two horizontal bands, each a single contiguous run.
4. `zoneProgress` has no live tool writer other than `advanceWorkOrder` and `createWorkOrder`
   (single-sourced in `work-orders.ts`; `registry-work-order-zones.ts`, `registry/grid.ts` and
   observe views only read it). A many-height staircase therefore cannot be produced through the
   public tool surface.

Committed artifacts confirm the boundary was never driven: `tests/unit/engine/work-orders-zones.test.ts:412–423`
stamps `maskDetail: 'run-cap'` on a hand-built view, and
`tests/unit/engine/p2-capacity-night-controls.test.ts` uses an unsupported `cellM` to force a
note. (These files were inspected as source artifacts; no test was run.)

## Fix

- Make the run cap reachable *and* testable at the tool surface: add a live path that supplies
  `coverageOptions.geometry` (real field rectangle, e.g. 200×809 m at `cellM: 5`) and an opt-in
  polygon, or add a policy that advances zones proportionally rather than sequentially so a
  multi-band mask (and >512 runs) can be produced by a public order.
- Alternatively, if 512 is only a defensive ceiling, publish it as such and replace the agent's
  "run cap" expectation with the reachable cell-cap contract; do not claim two live cap
  boundaries in `lat.md/scheduler.md#Coverage encoding and zone commits`.

**Evidence:** source-verified (`work-orders.ts:899,1282–1289,956–976,1199–1211,1024–1050,1108–1123`;
`scheduler/index.ts:1120–1123`; `grid.ts:64–65`; committed test inventory).
