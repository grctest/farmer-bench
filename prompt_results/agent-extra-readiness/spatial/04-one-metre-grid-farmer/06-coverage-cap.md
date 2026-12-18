# Stage 6 — Coverage cap

**Question:** push a pass past `WORK_ORDER_MASK_CELL_CAP`; does coverage return null with a logged fallback
rather than silently claiming full cover?

## What works (source-verified — engine path)

- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP = 100_000` (:896),
  `#WORK_ORDER_MASK_RUN_CAP = 512` (:899), `#MAX_COVERAGE_COLS = floor(sqrt(cap))` (:905) and
  `#WORK_ORDER_MASK_FALLBACK_NOTE` (:909). This matches `lat.md/scheduler.md#Coverage and zones` and
  `#Coverage encoding and zone commits`.
- `#coverageGridForOrder` (:930–978) returns `null` when `grid.cells > cap` (:976). `advanceWorkOrder`
  (:1146–1329) then keeps acres-exact `doneAcres`, emits permille bands (`permilleBandsForProgress`), sets
  `maskDetail = 'cell-cap'` (:1301–1304) and calls `noteMaskFallback` (:917–923) with the reason.
  It also falls back on run-cap (:1283–1287) and unsupported resolution (:1298–1300). It never silently
  claims a full cell mask.
- **Live note sink:** `src/farmbench/engine/scheduler/index.ts:1119–1133` passes an `onNote` callback that
  pushes `{ type: 'emit', code: 'WORK_ORDER_MASK_FALLBACK', message }`; `effects.ts#applyEffects` case
  `'emit'` (:165–182) turns it into a state notice. This was added since the earlier audit's "only tests
  passed the sink" seam.
- **Committed test:** `tests/unit/engine/work-orders-zones.test.ts:716–763` builds a 40-acre two-zone order
  with `cellM: 1`, asserts `coverageGridForOrder(...) === null`, a fallback note, `maskDetail ===
  'cell-cap'`, `workOrderCoverageNote` = `{mapState:'unavailable', reason:'cell-cap', capValue:100000}`,
  acres-exact progress and passing invariants. (Test file read statically, not run.)

## What is broken / missing for an AI agent

- **The agent cannot set `cellM: 1`, so the cap is unreachable through the public surface.** The handler
  reads `input['cellM']` in `src/farmbench/tools/registry-work-order-zones.ts#planForZoneRequest`
  (:262–264, defaults to 10) and `registry-work-orders.ts` stamps `cellM` onto zoned orders (:1285), but:
  - `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` (:1168–1191),
    `#COMMON_TOOL_ARG_KEYS` (:1199+) and `#TOOL_ARG_KEYS_BY_NAME` (:297+) contain no `cellM`/`cell_m`;
  - work-order creation tools use closed hand-written schemas via
    `src/farmbench/tools/registry/field-work.ts#ZONE_SCOPE_PROPERTIES` (:240–278) +
    `registry/schema-extras.ts#schemaWithExtraArgs` (:17–43, `additionalProperties: false`), and those
    properties are `zoneId`/`zones`/`zoneAcres` only — no `cellM`;
  - dispatch validation uses `tool.validationInputSchema ?? tool.inputSchema`
    (`runner/tool-validation.ts:290`) and `registry.ts#VALIDATION_ARG_KEYS` (:638–649) likewise omits
    `cellM`.
  Therefore a native `plant_field`/`spray_field`/`harvest_field`/etc. call carrying `cellM` is rejected as
  an unknown argument; the agent cannot reproduce the test's `cellM: 1` order.
- **Even ignoring the cap, coverage truth is not 1 m.** `createWorkOrder` defaults `coverage.cellM = 10`
  (`work-orders.ts:634`) and `coverageGridForOrder` synthesizes a *square* from `order.acres`
  (:956–967), not the field's real 200×809 m geometry. For the 40-acre field that is ~402.3 m per side:
  - at 10 m: 41×41 ≈ 1,681 cells (60× under the 100,000 cap);
  - at 1 m (if it were reachable): 403×403 ≈ 162,409 cells (over the cap).
  So on the benchmark's canonical farm the cap and run-cap can never fire through the agent, and coverage
  masks never describe the same 1 m raster cells as the grid world.
- `src/farmbench/engine/run-config.ts#coverageGeometryFromFieldEnabledFor` / polygon masking flags exist,
  but `lat.md/spatial-internals.md#Coverage masks` states they are "not passed by any live
  `advanceWorkOrder` caller" — confirmed: `scheduler/index.ts:1119` passes no `coverageOptions`.

## How to fix

- Expose `cellM` (and `cell_m` alias) in `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` for the
  field-work/work-order creation tools and add it to `field-work.ts#ZONE_SCOPE_PROPERTIES` as a bounded
  enum `[1,5,10]` (default 10). Then add it to `registry.ts#VALIDATION_ARG_KEYS` via the per-tool table.
- Pass the field's real `widthM`/`lengthM` into `advanceWorkOrder` through `coverageOptions.geometry` from
  `scheduler/index.ts` (the flag `coverageGeometryFromFieldEnabled` already exists), so work-order
  coverage and the grid world share geometry.
- Add a fixed-seed end-to-end assertion (operator permitting) that a zoned `cellM: 1` order on the 40-acre
  field returns `maskDetail: 'cell-cap'` and a `WORK_ORDER_MASK_FALLBACK` notice through the dispatcher.

## Evidence chain

`cellM` absent from `input-schema-fallbacks.ts` + closed `field-work.ts#ZONE_SCOPE_PROPERTIES` →
`registry-work-order-zones.ts#planForZoneRequest:262` (handler reads it) →
`work-orders.ts#coverageGridForOrder:949/976` → `tests/.../work-orders-zones.test.ts:716` (test-only
`cellM: 1`). **source-verified**; cap numbers arithmetic from `scenario.ts:711–712` and
`parcels.ts#STARTING_LEASED_ACRES`.
