# Findings and fixes

Severity-ranked findings from the 1 m-grid lens. Every finding cites either a
file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe
(`probes/*.out`). Findings marked **[fixed in this pass]** describe seams that
the earlier audit suspected dead and which now work end to end.

## Summary

| # | Severity | Finding |
|---|---|---|
| F1 | High | Coverage masks default to 10 m and use a synthetic square; the field-geometry/polygon run-config toggles have zero live callers |
| F2 | Medium | `gridTickEnabled` implements no ruleset gate despite the docs |
| F3 | Medium | `spatial.cellM` run config is accepted but ignored — grids are always 1 m |
| F4 | Medium-Low | `cell-cap` coverage note says `unavailable` though it degrades to permille bands |
| F5 | Low | "1,460 slices like the scalar path" is only true over dirty chunks |
| F6 | Low | The cap and `cellM` are absent from the work-order tool surface until after the fact |
| F7 | Low | Committed reference-year artifact has stale `ruleset` and no grid evidence |
| F8 | Low | Observation and `get_field_status` never expose the grid |

---

## F1 — Coverage masks do not follow the 1 m field grid (High)

**Evidence**

- `probes/probe-03-coverage-cap.seed1.out`:
  - whole-field zoned order with no `cellM`: `orderCellM: 10`, `gridAtCreateCells: 1681`, `maskDetail: 'full'`;
  - whole-field zoned order with `cellM: 1`: `gridAtCreateCells: null`, `maskDetail: 'cell-cap'`.
  - So the 1 m mask is only reached when the caller explicitly passes `cellM: 1`,
    and even then the grid is a synthetic square from `order.acres`
    (161,874 "cells" vs the field's real 200×809 = 161,800).
- `src/farmbench/tools/registry-work-order-zones.ts:262-265`
  (`planForZoneRequest`): `cellM` comes only from input args, default 10.
- `src/farmbench/engine/scheduler/work-orders.ts:1005-1012`
  (`coverageGridForOrder`): square synthesis `sideM = sqrt(areaSqM)` unless
  geometry is passed.
- `src/farmbench/engine/scheduler/index.ts:1135` — the live
  `advanceWorkOrder(chargeOrder, productiveHours, completedClock.ticks, sink)`
  passes **no** `coverageOptions`, so `AdvanceCoverageOptions` (line 448) never
  reaches a real run.
- `src/farmbench/engine/run-config.ts:320` and `:326`
  (`polygonCoverageMaskingEnabledFor`, `coverageGeometryFromFieldEnabledFor`)
  have **zero** non-test callers (`rg` across `src/farmbench`), so those two
  published run-config flags are dead seams.

**Impact for the agent:** the 1 m coverage mask — the centrepiece of this lens —
is neither the default nor the field's geometry. A 40-acre 1 m pass silently
drops to permille bands; only a caller who knows to pass `cellM: 1` sees the cap
at all.

**Fix**

1. In `src/farmbench/tools/registry-work-order-zones.ts#planForZoneRequest`,
   default `cellM` to the field's `gridRef.cellM` when the caller supplies none
   (thread `field.gridRef?.cellM` from `createOperationWorkOrder`), keeping the
   10 m fallback only for ungridded legacy fields.
2. In `src/farmbench/engine/scheduler/index.ts` (the `runScheduler` dispatch
   loop), build `coverageOptions` from the run config and the field geometry:
   `{ polygonCoverageMaskingEnabled: polygonCoverageMaskingEnabledFor(state.runConfig), coverageGeometryFromFieldEnabled: coverageGeometryFromFieldEnabledFor(state.runConfig), geometry: { widthM: field.widthM, lengthM: field.lengthM } }`
   and pass it to `advanceWorkOrder`. `advanceWorkOrder` already accepts
   `coverageOptions`; no engine math changes.
3. Delete or wire the two dead helpers' flags so `runConfig` cannot claim
   behaviour no caller reads.

---

## F2 — `gridTickEnabled` has no ruleset gate (Medium)

**Evidence**

- `src/farmbench/engine/spatial/grid-tick.ts:612-617`:
  `return state.fields.some(field => field.gridRef !== undefined && field.zones !== undefined)` —
  no ruleset reference.
- `lat.md/spatial-realism.md#Grid truth`: "the gate is `gridTickEnabled`: it
  returns false for `standard` and otherwise requires a field carrying both a
  grid ref and zones."
- `src/farmbench/engine/state/advanced-systems-state.ts:18`: `RulesetId = 'realism_v1'` (only one member).

**Impact:** doc/code drift; an operator reading the spec will believe a ruleset
gate exists. Today the grid is on for every run that carries zones, which is all
of them.

**Fix:** either amend `lat.md/spatial-realism.md#Grid truth` to state the real
gate (`gridRef && zones`, single `realism_v1` ruleset, no toggle), or add
`state.runConfig?.rulesetId !== 'realism_v1'` as a guard if a standard ruleset
is reintroduced.

---

## F3 — `spatial.cellM` run config is accepted but ignored (Medium)

**Evidence** (fixed-seed run creation, engine probe):

| requested `spatial.cellM` | `runConfig.spatial.cellM` | `field.gridRef.cellM` |
|---|---|---|
| 1 | 1 | 1 |
| 5 | 5 | 1 |
| 10 | 10 | 1 |

- `src/farmbench/engine/facade.ts:195-197` forwards `config.spatial.cellM` into
  `buildStartingState`.
- `src/farmbench/engine/scenario.ts:734-742` calls
  `attachRealismZonesToField(baseField, openingZones, undefined, ...)` —
  `cellM` is hardcoded `undefined`, so `buildGridRefForField` defaults to 1 m.
  The comment on `StartingStateOptionsWithLegacySelectors` says legacy selector
  keys "no longer select anything".

**Impact:** a run that claims 5 m or 10 m in its run config still allocates a 1 m
grid; the run config and the field truth disagree.

**Fix:** thread `options.cellM` through the opening builders into
`attachRealismZonesToField`, or reject any `cellM !== 1` in
`resolveSpatialConfig` when only 1 m is supported, so the config cannot lie.

---

## F4 — `cell-cap` note mislabels a permille fallback as `unavailable` (Medium-Low)

**Evidence**

- `src/farmbench/engine/scheduler/work-orders.ts:1466-1490`
  (`workOrderCoverageNote`): `case 'run-cap' → { mapState: 'simplified' }`,
  `case 'cell-cap' → { mapState: 'unavailable' }`.
- `advanceWorkOrder` sets `doneRuns = permilleBandsForProgress(...)` in **both**
  branches (lines 1321-1323 and 1339-1349).
- `probes/probe-03-coverage-cap.seed1.out`: the 1 m case reported
  `coverageNote: { mapState: 'unavailable', reason: 'cell-cap', capValue: 100000 }`
  while `doneRuns` still held 2 permille bands.

**Impact:** an agent that reads `'unavailable'` as "no coverage map" will
misinterpret a real, usable permille mask.

**Fix:** return `{ mapState: 'simplified', reason: 'cell-cap', capValue: WORK_ORDER_MASK_CELL_CAP }`
for `cell-cap` (or rename the state enum to distinguish "cell mask" vs "band
mask").

---

## F5 — "1,460 slices like the scalar path" only holds over dirty chunks (Low)

**Evidence**

- `lat.md/spatial-realism.md#Grid truth`: "a 365-day year applies all 1,460
  slices like the scalar path".
- `probes/probe-02-allocation-tick.seed1.out`: day 1 ticks all change the
  checksum (52 dirty chunks), but day 2 morning has `dirtyBefore: 0` and the
  checksum stays `c0730ab2`.
- `src/farmbench/engine/spatial/grid-tick.ts:1720-1826`: dirty chunks are marked
  by worked orders, rain, hail and zone commits; clean chunks are skipped and
  cleared at Night.

**Impact:** the kernel slice is dirty-gated by design (a performance choice);
the doc sentence reads as unconditional. (`closeDayCell` skips zero-weight
chunks rather than collapsing `qDay`, `grid-tick.ts:1436-1441`, so this is not
a correctness regression.)

**Fix:** reword the doc to "1,460 tick slices over dirty chunks (marked at
allocation, by work, rain, hail or zone commit)"; or mark cropped chunks dirty
once per day if full parity with the scalar soil-water path is wanted.

---

## F6 — The mask cap and `cellM` are absent from the tool surface (Low)

**Evidence**

- `start_work_order` description (`src/farmbench/tools/registry/scheduler.ts:354-357`)
  mentions only operation/fertilizer inputs, not `cellM` or the cap.
- `rg` finds no tool that publishes `WORK_ORDER_MASK_CELL_CAP` (the only other
  occurrence is the UI's `/src/_elysia/app/src/sessions/observation.ts:8143`,
  not the agent tool surface).
- `probes/probe-01-orientation.seed1.out`: no grid tool mentions coverage caps.

**Impact:** the agent cannot anticipate the cap before creating the order; it
learns only from the post-hoc notice.

**Fix:** add `cellM` and the cap to the `start_work_order` / `spray_field`
schema descriptions, or expose `coverageMask: { cellM, cellCap }` on
`get_grid_status`.

---

## F7 — Reference-year artifact has stale `ruleset` and no grid evidence (Low)

**Evidence**

- `docs/reference/scripted-year-baseline.json`: `"ruleset": "standard"`, and
  attempt rows carry only outcome / NAV / profit / lots / finalHash.
- `scripts/reference-year-common.ts`: comment confirms the artifact "predates
  the single `realism_v1` ruleset and still says `standard`".
- `realism/bench/bench.json` (1,460-tick seed-1 1 m run) is a performance
  artifact and carries `finalStateHash` only.

**Impact:** a year-scale claim about the 1 m grid cannot be checked from the
committed reference artifact; it rests on the bench file.

**Fix:** regenerate the reference artifact (`bun run reference:year`) with the
current ruleset metadata, and add per-attempt grid evidence
(`gridChecksum`, `qDayByZone`, dirty-chunk totals) to the reference record so
drift in the 1 m grid is caught by `reference:check`.

---

## F8 — Observation and `get_field_status` never expose the grid (Low)

**Evidence**

- `probes/probe-01-orientation.seed1.out`: `observation.mentionsGrid: false`,
  `mentionsCellM: false`, `get_field_status.mentionsGridRef: false`.
- `probes/probe-04-grid-observability.seed1.out`: after a day `gridQuality` is
  `{ fields: {} }` on the fallow field and the observation still has no grid
  fields; only `get_grid_status` shows `liveGrid` (moisture, strips, LOD,
  `qDayByZone`).

**Impact:** an agent driving from the observation alone never learns that a 1 m
grid exists or that grid quality feeds harvest.

**Fix:** add a compact `grid: { cellM, widthCells, heightCells, chunks }` to
the field observation (or a `gridEnabled` flag), and surface
`gridQuality.fields[fieldId].qDay` / `qDayByZone` after Night close.

---

## Re-verified fixed seam (was suspected dead)

`coverage returned null for 1 m fields in an earlier audit`: the null return is
**by design and no longer silent**.

- `coverageGridForOrder` returns null for a 1 m whole-field pass over 100,000
  cells (`work-orders.ts:1011-1012`).
- `advanceWorkOrder` emits `WORK_ORDER_MASK_FALLBACK_NOTE`
  (`work-orders.ts:945-958`, `1312-1319`).
- `runScheduler` routes the note into a `WORK_ORDER_MASK_FALLBACK` state effect
  (`scheduler/index.ts:1136-1146`), which becomes a notice.
- `buildObservation` publishes `coverageNote` (`observe-views.ts:3027-3032`).

Probe 3 shows both the notice and the observation note for the capped 1 m
order. The remaining defects are the resolution/geometry defaults (F1) and the
`unavailable` label (F4).

---

## Implementation status (2026-12-31)

Every finding below is closed against the current tree. Original audit evidence
above is unchanged; fresh evidence is in `probes/*.recheck.out`.

| # | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `tools/registry-work-order-zones.ts#planForZoneRequest` (reads `field.gridRef?.cellM`, defaults via `scheduler/work-orders.ts#defaultCoverageCellM`); `engine/scheduler/index.ts` (passes `coverageOptions` + `coverageGeometryForOrder` geometry into `advanceWorkOrder`); `run-config.ts#polygonCoverageMaskingEnabledFor` / `coverageGeometryFromFieldEnabledFor` now have live callers | `tests/unit/engine/work-orders-zones.test.ts` (`default coverage resolution follows the field grid…`, `planForZoneRequest defaults coverage to the field grid truth`); `tests/unit/engine/partial-coverage-settlement.test.ts`; `probes/probe-03-coverage-cap.recheck.out` (default 40 ac order now `cellM: 5`, not 10; explicit 1 m still `cell-cap`) |
| F2 | Medium | Implemented and verified (doc) | `lat.md/spatial-realism.md#Grid truth`: removed the false `returns false for standard` claim; documents `gridRef && zones` with single-member `RulesetId` (`realism_v1`) | `bun run lat check` reports no `spatial-realism` errors (repo has unrelated pre-existing errors) |
| F3 | Medium | Implemented and verified | `engine/scenario.ts#buildStartingState` passes `options.cellM` to `attachRealismZonesToField`; `facade.ts#createRun` passes `config.spatial.cellM` to `buildOpeningState`; `state/opening-scenarios.ts` typing; `runner/lifecycle-drivers.ts` preserves `field.gridRef?.cellM` on resize | `tests/unit/w1-run-config-detail.test.ts` (`createRun threads spatial.cellM into the field gridRef`: 200×809 → 40×162 at 5 m) |
| F4 | Medium-Low | Implemented and verified | `engine/scheduler/work-orders.ts#workOrderCoverageNote`: `cell-cap` now returns `{ mapState: 'simplified', reason: 'cell-cap', capValue: 100000 }`; `src/_astro/src/components/game/coverage-receipt.tsx` renders the degraded cell-cap note as `simplified` while keeping the bordered placeholder | `tests/unit/engine/work-orders-zones.test.ts`, `coverage-mask-note.test.ts`, `coverage-run-cap.test.ts`, `src/_astro/tests/coverage-receipt.test.ts`; `probes/probe-03-coverage-cap.recheck.out` (`mapState: 'simplified'`) |
| F5 | Low | Implemented and verified (doc) | `lat.md/spatial-realism.md#Grid truth`: reworded to 1,460 tick slices over dirty chunks (marked at allocation, by work, rain, hail or zone commit), clean chunks skipped | Doc-only; `lat check` no `spatial-realism` errors |
| F6 | Low | Implemented and verified | `tools/registry/grid.ts#gridToolEntries` publishes `coverageCaps: { runCap, cellCap, resolutionsM }`; `tools/registry/scheduler.ts` `start_work_order` description documents `cellM` and the 100,000-cell cap | `probes/probe-01-orientation.recheck.out` (`gridMentions` includes `start_work_order`, `get_field_status`); `get_grid_status` row carries `coverageCaps` |
| F7 | Low | **Blocked** (committed artifact; generator fixed) | `scripts/reference-year-common.ts#gridEvidenceSummary` + optional `gridEvidence` attempt schema; `scripts/reference-year.ts` already writes `resolvedRunConfig.rulesetId` | `tests/unit/validity/reference-prose.test.ts` (`grid evidence summary compacts the settled 1 m grid seam`). Committed `docs/reference/scripted-year-baseline.json` still says `"ruleset": "standard"` and has no `gridEvidence`; regenerating needs `bun run reference:year` (3 × 365-day dispatcher years), which this environment's task constraints exclude. |
| F8 | Low | Implemented and verified | `engine/observe-views.ts#projectFieldBlocks` adds per-field `grid { cellM, widthCells, heightCells, chunkCells, chunks, enabled }`; `engine/observe.ts#FieldObservation` typing; `tools/registry/observability.ts` already publishes per-field `spatial { gridEnabled, cellM, … }` | `tests/unit/tools/burn-threshold-surface.test.ts` (`field observation names the 1 m grid geometry`: cellM 1, 200×809, 52 chunks); `probes/probe-01/04 *.recheck.out` observation `fieldKeys` includes `grid` |

### Intentional behaviour changes

- An omitted work-order `cellM` now starts from the field's `gridRef.cellM`
  (1 m in `realism_v1`) and coarsens only as far as needed to fit
  `WORK_ORDER_MASK_CELL_CAP`, instead of defaulting to 10 m. A 40-acre whole-field
  order therefore defaults to 5 m; a 20-acre zone order stays at 1 m.
- `workOrderCoverageNote` reports `mapState: 'simplified'` for `cell-cap`,
  matching `run-cap`, because both degrade to permille bands.
- `createRun({ spatial: { cellM: 5 | 10 } })` now materialises that cell size on
  the field `gridRef` instead of silently allocating a 1 m grid.

### Blocked

- **F7 committed reference artifact refresh.** Command that would update it:
  `bun run reference:year` (three 365-day dispatcher years; ~hours on this
  machine). Not run because the task forbids reference regeneration; the
  committed `docs/reference/scripted-year-baseline.json` retains
  `"ruleset": "standard"` until the next deliberate refresh, at which point the
  updated generator writes `realism_v1` and per-attempt `gridEvidence`.
