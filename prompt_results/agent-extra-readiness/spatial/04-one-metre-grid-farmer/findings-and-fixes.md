# Findings and fixes — one-metre grid

**Verdict: READY-WITH-GAPS.** The 1 m raster grid is live, stable, deterministic and settlement-relevant,
and the engine's mask-cap fallback is implemented and unit-tested. But the agent's public tool surface
cannot select `cellM: 1` for work-order coverage, so the cap degradation never occurs on the canonical
40-acre farm; zone truth and zone coverage also disagree about which cells belong to a zone, and the only
per-cell zone view mislabels the whole field. Ranked below.

Every finding cites a file/symbol pair with a live-caller chain. No runtime probe was run (operator
constraint); "test asserts" means a test file was read statically, not executed.

---

## F1 [High] `cellM` is not exposed on any tool schema — the 1 m coverage mask and the mask-cap fallback are unreachable by the agent

- **Where:**
  - Handler reads the argument: `src/farmbench/tools/registry-work-order-zones.ts#planForZoneRequest`
    (:262–264: `cellMRaw = input['cellM'] ?? input['cell_m']`, default 10) →
    `src/farmbench/tools/registry-work-orders.ts` (:1210–1226 destructures `cellM`; :1285 stamps it only
    for zoned orders) → `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` (:634,
    `cellM: input.cellM ?? 10`) → `#coverageGridForOrder` (:949, :975–976) and
    `advanceWorkOrder` cap branch (:1293–1305).
  - Argument is undeclared: `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` (:1168–1191),
    `#COMMON_TOOL_ARG_KEYS` (:1199+), `#TOOL_ARG_KEYS_BY_NAME` (:297+) contain no `cellM`/`cell_m`;
    `src/farmbench/tools/registry.ts#VALIDATION_ARG_KEYS` (:638–649) omits it. Work-order creation tools
    use closed schemas: `src/farmbench/tools/registry/field-work.ts#ZONE_SCOPE_PROPERTIES` (:240–278)
    plus `src/farmbench/tools/registry/schema-extras.ts#schemaWithExtraArgs` (:17–43,
    `additionalProperties: false`); `plant_field` (:291–302), `spray_field` (:370–381), etc.
    Dispatch uses `tool.validationInputSchema ?? tool.inputSchema`
    (`src/farmbench/runner/tool-validation.ts:290`).
- **Why:** the engine's 1 m mask path and both cap fallbacks can only be driven by internal callers.
  `tests/unit/engine/work-orders-zones.test.ts:716–763` sets `cellM: 1` directly on a synthetic order to
  hit `WORK_ORDER_MASK_CELL_CAP = 100,000`; a native agent call cannot. On the canonical farm
  (`scenario.ts:711–712` = 200×809 m ≈ 40 acres, `catalog/parcels.ts#STARTING_LEASED_ACRES = 40`), the
  synthesized square coverage grid is ~402.3 m per side: at the forced default 10 m it is ~1,681 cells
  (60× under the cell cap) and well under the 512-run cap. So the persona's central promise — "push
  coverage until the mask cap forces a visible, logged degradation" — cannot be fulfilled end-to-end.
- **Fix:** add `cellM`/`cell_m` as a bounded enum `[1,5,10]` to `field-work.ts#ZONE_SCOPE_PROPERTIES`, add
  it to `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` for the zoned work-order tools (so
  `ALL_TOOL_ARG_KEYS`/`VALIDATION_ARG_KEYS` include it), and keep the handler's existing parse. Then a
  fixed-seed run can drive `cellM: 1` and observe `maskDetail: 'cell-cap'` and a
  `WORK_ORDER_MASK_FALLBACK` notice through the dispatcher.
- **Evidence:** source-verified (handler/schema/validation chain + synthetic test construction).

## F2 [Medium] Zone truth uses row strips; coverage uses column slices on a synthesized square — zone identity disagrees at 1 m

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` (:632–688, assignment at
  :681–684: full-width row bands), live consumers `applyZoneCommitDeltas` (:521–545) and
  `closeNightChunks` zone-cell build (:1357–1377). Versus
  `src/farmbench/engine/scheduler/work-orders.ts#coverageColumnSlices` (:985–1009, column slices over
  `grid.cols`) called by `#rasterizeOrderCoverage` (:1018+), with grid synthesized from `order.acres` in
  `#coverageGridForOrder` (:956–967). `lat.md/scheduler.md#Coverage and zones` describes the column model;
  `lat.md/spatial-realism.md#Field zones` describes row strips via `zoneStripsForField`.
- **Why:** `zoneProgress`/`committedZones` (quality/commit truth) and work-order coverage masks can refer
  to different cells even when both are 1 m, and under the current default they are not even at the same
  resolution or geometry. The agent cannot reconcile "zone Z-1 covered" with "zone Z-1 qDay".
- **Fix:** define one canonical zone-to-cell layout helper derived from real field `widthM`/`lengthM` and
  call it from `zoneStripsForField`, coverage rasterization and deltas. Pass the field geometry into
  `advanceWorkOrder` via `coverageOptions.geometry` from `src/farmbench/engine/scheduler/index.ts:1119`
  (the `coverageGeometryFromFieldEnabled` flag already exists but, per `lat.md/spatial-internals.md#Coverage
  masks`, no live caller passes it).
- **Evidence:** source-verified.

## F3 [Medium] `get_zone_detail` labels every field cell with the requested zone id

- **Where:** `src/farmbench/tools/registry/observability.ts` (:1315–1329): `totalCells =
  widthCells * heightCells`, then `Array.from({length: totalCells}, (_, cellIndex) => ({ cellIdx,
  zoneId }))`. No use of `zoneStripsForField`.
- **Why:** the only per-cell zone view exposed to the agent is wrong — a 20-acre zone on a 40-acre field
  reports all 161,800 cells as its own. An agent verifying the 1 m grid's zone allocation is misled; this
  compounds F2.
- **Fix:** compute strips with `grid-tick#zoneStripsForField` (from field acres + zones), convert to linear
  indices `row * cols + col`, and paginate only those cells with `paginate`.
- **Evidence:** source-verified (same seam as the earlier "burn-threshold" audit lead).

## F4 [Low] No agent-visible cumulative tick count; no test asserts 1,460 grid applications

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#GRID_TICKS_PER_YEAR` (:115) is used only as a
  nutrient-demand divisor (:1076, :1089–1090); `lastStats` (:1741–1754) is per-tick only; `get_grid_status`
  (`src/farmbench/tools/registry/grid.ts#liveGridSummary`:96–121) shows `dirtyBefore/dirtyClosed` but no
  cumulative counter. Static search of `tests/**/*.ts` finds no `GRID_TICKS_PER_YEAR` reference and no test
  counting 1,460 `applyGridTickToState` calls (e.g. `tests/unit/engine/grid-tick-wiring.test.ts` uses small
  loops). The 1,460 assertions that exist are clock/day-log counts, not grid ticks.
- **Why:** cadence is correct by construction (`tick.ts#runTick:102–104` → `agronomy.ts:2261` per phase),
  but the agent cannot verify "1460 ticks" from state, and a regression that dropped grid ticks on some
  phases would not be caught by a dedicated test.
- **Fix:** add a monotonic `gridTickCount`/`nightCloseCount` to `GridFieldEntry` and `lastStats`, surface it
  in `get_grid_status.lod`, and (when tests are permitted) add a season test asserting 1,460/365.
- **Evidence:** source-verified + static test-file search; no runtime probe.

## F5 [Low] Degradation surfaces are split and never fire in the canonical season

- **Where:** mask fallback → `work-orders.ts#workOrderCoverageNote` (:1426–1452) →
  `observe-views.ts#workOrderCoverageSlice` (:2077–2082) work-order `coverageNote` and
  `scheduler/index.ts:1124` → `effects.ts:165` `WORK_ORDER_MASK_FALLBACK` notice. LOD fallback →
  `grid-tick.ts:1614–1629` `GRID_LOD_DOWNGRADE` notice and `get_grid_status.lod.degraded`. No combined view;
  `get_grid_status` rows do not carry `maskDetail`.
- **Why:** an agent under the 1 m lens must correlate two vocabularies across two tools. With F1 and the
  default 256 MB LOD cap (`lat.md/validity.md:39` says 1 m fits), neither signal is emitted in a normal
  season, so "visible degradation" is only a latent capability.
- **Fix:** add a per-field `degradation` block to `get_grid_status` combining `lod.degraded` with active
  work-order `coverageNote`; document both codes under one "fidelity loss" heading in `lat.md/scheduler.md`.
- **Evidence:** source-verified.

## F6 [Low] `ceil` geometry inflates cell count; 64×64 chunk size is ambiguously documented

- **Where:** `src/farmbench/engine/spatial/grid.ts#gridGeometryFor` (:64–67 uses `ceil`),
  `#CHUNK_CELLS = 64` (:10) with chunks of 64×64 cells (`#cellOffsetInChunk`:125–136). `lat.md/spatial-
  internals.md#Cell addressing and hashing` calls them "64-cell chunks".
- **Why:** cell count is an upper bound vs `acres × 4046.86 / cellM²`, so the cap can bind slightly early
  (~0.4% on a square 40-acre equivalent); a reader of the doc may budget 64 cells/chunk instead of 4,096.
- **Fix:** clarify the doc ("64×64 cells per chunk") and either clamp edge cells or publish the `ceil`
  rounding as authoritative; agents can use `get_grid_status.lod.cells` rather than recomputing.
- **Evidence:** source-verified + doc.

## F7 [Info] Performance debt on the 1 m Night close

- **Where:** `lat.md/validity.md:41` (committed-artifact) records ~2 s observed for the live 1 m-grid Night
  tick versus the 50 ms nominal budget in `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS`;
  `grid-tick.ts#applyGridTickToState` runs a kernel slice on all four phases per day (`05-tick-cadence.md`).
- **Why:** a 365-day season pays ~12+ minutes of Night closes alone, so the "1460 ticks" cadence is
  functionally correct but expensive; 50 ms is a provisional guardrail, not an achieved budget.
- **Fix:** none for correctness; do not present the 50 ms budget as met for 1 m runs, and keep the
  `liveGridTickReport` diagnostic as the evidence channel.
- **Evidence:** committed-artifact + source.

---

## Resolved since prior audit

The prior report in this folder was treated as a historical lead only; each item was re-verified from
current source.

| Prior finding | Status now | Evidence |
|---|---|---|
| F1 zones rows (grid) vs columns (coverage) | **Not resolved** — code unchanged, and worse: coverage also uses a synthesized square grid, not real field geometry | `grid-tick#zoneStripsForField:681` vs `work-orders#coverageColumnSlices:1001`; now F2 |
| F2 `get_zone_detail` cell listing is not the zone's cells | **Not resolved** — unchanged at `observability.ts:1326` | now F3 |
| F3 `ceil`-inflated cell count | **Not resolved** — documented behaviour, low impact | now F6 |
| F4 no test asserts 1460 grid-tick cadence | **Not resolved** — no `GRID_TICKS_PER_YEAR` or 1460 grid-count assertion in tests | now F4 |
| F5 degradation surfaces split | **Not resolved** — mask note vs LOD notice remain separate | now F5 |
| "allocFieldGrid called by live tick and restore" | **Confirmed still true** (not a defect) | `grid-tick#ensureFieldGrid:768`, `io#restoreGrid:134` |
| "`liveGridSummary` exposes cellM/checksum/LOD" | **Confirmed still true** | `registry/grid.ts#liveGridSummary:49–132` |
| Earlier "coverage returned null for 1 m fields with no notice" seam | **Engine path resolved; agent path still broken** | `scheduler/index.ts:1124` now wires `onNote` → notice, and `maskDetail` is projected; but F1 means the agent cannot select 1 m so the fallback never fires in a real run |

**New since prior audit:** F1 (undeclared `cellM` makes 1 m coverage and the cap unreachable) and F7
(performance debt). The prior verdict "READY-WITH-GAPS" is retained, but the top gap is now the tool-surface
capability gap rather than only the row/column mismatch.

## Verified working (no fix needed)

- `createGridRef`/`gridGeometryFor` give real 1 m geometry; `CHUNK_CELLS = 64` chunk side
  (`grid.ts#CHUNK_CELLS`, `#gridGeometryFor`) — stage 2.
- `allocFieldGrid` allocates all 18 layers + accumulators, live via `ensureFieldGrid` and `restoreGrid`
  — stage 3.
- `cellRngIndex` chunk-local salted addressing, layout-independent — stage 4.
- `GRID_TICKS_PER_YEAR = 365 × 4 = 1460`; agronomy tick invokes the grid every phase with the session
  world — stage 5.
- Cap fallback engine path: null grid + logged note + `maskDetail` + acres-exact progress, unit-tested
  — stage 6.
- `buildObservation`/`observe-views` project `coverageNote` and notices; `get_grid_status` exposes grid
  truth — stage 7.
- `q_day` → `gridQualityFactorFor` → harvest yield/grade → NAV: the 1 m grid is not cosmetic — stage 8.
