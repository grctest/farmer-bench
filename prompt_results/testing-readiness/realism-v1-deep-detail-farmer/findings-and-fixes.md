# Findings and fixes

Ranked by severity. Re-derived on 2026-12-28 from the current tree. Evidence classes as in [verification.md](verification.md).

## F1 — HIGH — Pinned golden no-op canary is stale (standard-run comparability unverified)

- **Evidence:** `test-verified` (`tests/golden/noop-run.test.ts` fails) and `runtime-probed`.
- **Observed:** For `NOOP_GOLDEN_SEED = 'farmbench-noop-golden-v1'`, the current `catalogHash` is `052868c43673...` vs canary `b4a67a867d8b...`; initial `stateHash` is `7d45635952e4...` vs canary `883d2ef4dcd0...`. Final clock still matches (`day 7 morning, 24 ticks`).
- **Why it matters:** The prompt's requirement that standard runs remain bit-identical cannot be confirmed against the committed canary. This is the only failing comparability gate in the pass.
- **Exact fix:** Either identify the intended catalog/code change and refresh the canary with the mandated metadata (`tests/golden/canary-hashes.ts` via `bun run golden:update`, plus the `Golden-Update: true` trailer and `CHANGELOG.md` `comparability:` note required by `scripts/check-golden-updates.ts`), or revert the unintended catalog edit that moved the hash. Do **not** edit the canary silently.

## F2 — HIGH — Legacy unit assertions now contradict single-mode behavior

- **Evidence:** `test-verified` — `tests/unit/engine/zone-persistence.test.ts` has 3 failures:
  - "standard emits no zones key" — `buildStartingState(catalog)` now always attaches zones (`runtime-probed`: 2 zones, 1 m `gridRef`).
  - "realism_v1 builds explicit zones" — expects 1 zone (`Z-01`, 40 ac), gets 2 (`Z-01`, `Z-02`).
  - "standard persist keeps no zones key" — base field already carries zones from the single-mode opening.
- **Why it matters:** The suite is red before any change; stale tests mask real regressions and make readiness signals unreliable.
- **Exact fix:** Update the three assertions in `tests/unit/engine/zone-persistence.test.ts` (~lines 78, 87, 260) to the single-mode contract (zones always present; two-strip opening; `persistVariableRateToField(..., 'standard')` no longer removes pre-existing `zones`), matching `src/farmbench/engine/scenario.ts#buildStartingState` and its comment at lines 477–478 / 723–741.

## F3 — MEDIUM — `resolveRunConfig` silently ignores `selection.livestockDetail`

- **Evidence:** `source-verified` + `runtime-probed`. `resolveRunConfig(catalog, { livestockDetail: 'herd' })` returns `livestock: { detail: 'individual' }`; `createRun({ livestockDetail: 'bogus' as never })` succeeds without error. By contrast `createRun({ runConfig: { livestock: { detail: 'herd' } } })` does set `herd` via `mergeRunConfig`.
- **Exact fix:** In `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 238), resolve instead of hardcode:
  `livestock: { detail: resolveLivestockDetail(selection.livestockDetail) }`.
  If the intent is truly a forced single mode, delete `livestockDetail` from `RunConfigSelection` and from `CreateRunOptions`/`facade.ts` (lines 154–156) rather than accepting and dropping it. Keep `runConfig` override validation consistent either way.

## F4 — MEDIUM — Spatial `zonesEnabled`/`gridEnabled` flags are configurable but unread and unhashed

- **Evidence:** `source-verified` + `runtime-probed`: `createRun({ spatial: { zonesEnabled:false, gridEnabled:false } })` stores `false`, yet the field still has zones + `gridRef` and the grid tick is enabled (`gridTickEnabled` only checks `field.gridRef && field.zones` at `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled`). `adapterConfigDigest` hashes only `spatialCellM` (`src/farmbench/runner/results.ts#adapterConfigDigest`), not these two flags.
- **Why it matters:** Dead toggles contradict the single-mode docs; if they ever become meaningful, comparable runs could share a digest.
- **Exact fix:** Choose one: (a) drop the flags from `SpatialConfig`/`resolveSpatialConfig` and force them true; or (b) consume them in `gridTickEnabled`/`buildStartingState` and include `zonesEnabled`/`gridEnabled` in `adapterConfigDigest` and `detectAdapterDrift`.

## F5 — MEDIUM — 1 m work-order coverage masks are unreachable on normal fields

- **Evidence:** `source-verified` + `runtime-probed` (`coverageGridForOrder`): 1 m grid is used for truth (`SPATIAL_DEFAULTS.cellM=1`), but `WORK_ORDER_MASK_CELL_CAP = 100_000` (`src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP`) allows at most ~24.7 acres at 1 m; the 40-acre opening returns `null` and falls back to `maskDetail: 'cell-cap'`. Work-order coverage defaults to 10 m (`coverage.cellM` default 10 in `createWorkOrder`, `planForZoneRequest` fallback), so 1 m order masks never render for the default field.
- **Exact fix:** Either (a) raise/budget the mask cap (e.g. chunked sparse representation or a cap proportional to field cells) so a zone-scoped 1 m mask is representable, or (b) default work-order coverage `cellM` to the field's `gridRef.cellM` only when under cap and surface the fallback in `workOrderCoverageNote` (already surfaced), plus document that `WORK_ORDER_MASK_CELL_CAP` is a hard reachability boundary in `lat.md/spatial-internals.md#coverage-masks`.

## F6 — LOW — `ANIMAL_PAGE_LIMIT` (50) is not the live tool cap (25)

- **Evidence:** `source-verified` + `runtime-probed`: `src/farmbench/engine/livestock-cohorts.ts#ANIMAL_PAGE_LIMIT = 50`, but `src/farmbench/tools/registry/foundation.ts` caps `get_herd_status` detail pages at 25 (`limit > 25` returns `VALIDATION_ERROR`), and `zone-observability.ts#OBS_PAGE_MAX = 25`. The docs (`lat.md/nutrient-herd-detail.md`) say `ANIMAL_PAGE_LIMIT` bounds observation paging.
- **Exact fix:** Align the constant and the guard — set `ANIMAL_PAGE_LIMIT = 25` (or `OBS_PAGE_MAX`) and use it in `foundation.ts#herdStatus`, or raise the tool cap to 50 with a matching schema/doc update.

## F7 — LOW — `runTick` completeness guard is optional for direct callers

- **Evidence:** `source-verified`: `src/farmbench/engine/tick.ts#runTick` only calls `assertSameSystemSet` when `expected !== undefined`; `endPhase` supplies it for default runs, but a caller passing a custom `systems` array can omit `expected` and run a subset. Order/duplicates are still checked.
- **Exact fix:** If harnesses/tests should never run subsets, make `expected` required in `runTick`/`endPhase` when `systems` is supplied, or default `expected` to `CANONICAL_SYSTEM_ORDER` minus `clock/scoring/observation` and let explicit opt-outs be documented as benchmark-only.

## Non-findings (verified correct)

- `zoneFactor` composes exactly to the legacy multiplier; `applyZoneCompletion` is idempotent; headland normalization in `applyProportionalFieldEffect` is correct (`test-verified`).
- `assertCoverageInvariants` rejects overlapping/unsorted/over-cap runs; RLE over-cap fallback emits a note (`test-verified`).
- `advanceAnimalsSeir` pen isolation and `ensureIndividuals` sentinel caps are enforced (`test-verified`); observation never dumps per-animal tables (`runtime-probed`).
- Grid snapshot `checksumV2` and `grid-chunk-delta-v1` round-trip at 1/5/10 m; sharded Night close matches reference (`test-verified`).
- `get_grid_status` is in `tools/registry/grid.ts` (documented path correction in [verification.md](verification.md)).

## Implementation status

Re-verified against the current tree on 2026-12-31.

### F1 — HIGH — BLOCKED (environment/instruction-limited)

- **Status:** Blocked.
- **What was tried:** Re-ran the golden comparison against the current canary
  (`bun test tests/golden/noop-run.test.ts`, 0 pass / 1 fail). The canary's
  `catalogHash` is now `f213f8c1d8f70d478a45148bbfa30962eb789462764ca5d73968f6c915e0dbd4`
  while the current tree produces
  `2a2c304f6042ae9cca69f679b5ca5eeae1395e6e6196104823249409d305b5a2`.
  `CHANGELOG.md` (Unreleased) already records that golden canaries and reference
  artifacts still need regeneration after the remediation waves, and the task
  instructions explicitly prohibit running
  `bun run golden:update` / regeneration. Catalog sources were also still being
  edited by parallel agents during this pass, so any local canary edit would be
  stale immediately.
- **Exact failing command:** `bun test tests/golden/noop-run.test.ts`
- **Evidence:** expected `f213f8c1…`, received `2a2c304f…` at
  `tests/golden/noop-run.test.ts:26`.
- **Files/symbols changed:** none.
- **Intentional behavior change:** none.

### F2 — HIGH — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `tests/unit/engine/zone-persistence.test.ts` — updated the three stale
    legacy assertions to the single-mode contract: every opening carries the
    two-strip zones (`Z-01`/`Z-02`, 20 ac each), 1 m `gridRef` and per-zone
    soils; `persistVariableRateToField(..., 'standard')` preserves pre-existing
    realism `zones` and writes `managementZones`/`prescriptions`.
- **Test evidence:** `bun test tests/unit/engine/zone-persistence.test.ts` →
  **13 pass, 0 fail** (75 expects).
- **Intentional behavior change:** none (tests only).

### F3 — MEDIUM — Implemented and verified

- **Status:** Implemented and verified (fix already present in the current tree
  at `src/farmbench/engine/run-config.ts` — `resolveRunConfig` calls
  `resolveLivestockDetail(selection.livestockDetail)`; no edit needed in this
  pass).
- **Files/symbols:** `src/farmbench/engine/run-config.ts#resolveRunConfig`,
  `#resolveLivestockDetail`.
- **Test evidence:**
  - `bun test tests/unit/w1-run-config-detail.test.ts` → **8 pass, 0 fail**
    (`resolveRunConfig honours the livestock detail selection`,
    `createRun honours livestockDetail and pins zones and grid on`).
  - Probe: `resolveRunConfig(catalog, { livestockDetail: 'herd' }).livestock`
    → `{"detail":"herd"}`; `resolveLivestockDetail('bogus')` throws `RangeError`.
- **Intentional behavior change:** none.

### F4 — MEDIUM — Implemented and verified

- **Status:** Implemented and verified (fix already present in the current tree:
  `resolveSpatialConfig` pins `zonesEnabled`/`gridEnabled` to `true` and ignores
  overrides, matching the single realism mode; the dead toggles are no longer
  stored).
- **Files/symbols:** `src/farmbench/engine/run-config.ts#resolveSpatialConfig`.
- **Test evidence:** `bun test tests/unit/w1-run-config-detail.test.ts` →
  **8 pass, 0 fail** (`createRun honours livestockDetail and pins zones and grid
  on` asserts the overrides resolve to `{cellM:1, zonesEnabled:true,
  gridEnabled:true}`); probe confirmed the same.
- **Intentional behavior change:** spatial overrides of `zonesEnabled`/
  `gridEnabled` are now ignored by design (single mode), so `adapterConfigDigest`
  cannot diverge on them.

### F5 — MEDIUM — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/engine/scheduler/work-orders.ts#defaultCoverageCellM` (new):
    picks the finest published coverage cell size (1/5/10 m) at or above the
    field's grid resolution whose synthesized square mask fits
    `WORK_ORDER_MASK_CELL_CAP`.
  - `src/farmbench/tools/registry-work-order-zones.ts#planForZoneRequest`: takes
    the field's `gridRef.cellM` and resolves the default coverage `cellM`
    through `defaultCoverageCellM` (an explicit `cellM` is still honoured, and
    an explicit 1 m request above the cap still falls back with the `cell-cap`
    note).
  - `src/farmbench/tools/registry-work-orders.ts` (`planOperationCapacity`):
    passes `field.gridRef?.cellM` into `planForZoneRequest`.
  - `lat.md/scheduler.md` and `lat.md/spatial-internals.md` now document the
    resolution default and the hard `WORK_ORDER_MASK_CELL_CAP` boundary.
  - `tests/unit/engine/work-orders-zones.test.ts`: added
    `default coverage resolution follows the field grid and coarsens only under
    the cell cap`.
- **Test evidence:**
  - `bun test tests/unit/engine/work-orders-zones.test.ts` → **24 pass, 0 fail**
    (151 expects).
  - Probe: `createOperationWorkOrder(state, 'till', { fieldId: 'F-001',
    zoneId: 'Z-01' })` → `coverage.cellM === 1` (1 m mask is now reachable on
    the 40-acre opening field for a zone-scoped order); whole-field
    `zones: ['Z-01','Z-02']` → `cellM 5`, and advancing 20 ac reports
    `maskDetail: 'full'` instead of `'cell-cap'`.
  - `bun run lat check` run after the doc edits; the two edited sections resolve
    their new links (remaining errors are pre-existing in unrelated files).
- **Intentional behavior change:** zoned work-order orders now default their
  coverage resolution to the field's grid resolution when under the cell cap
  (1 m for the 20-acre zone order), coarsening to 5 m for the 40-acre whole-field
  order instead of falling back to permille bands.

### F6 — LOW — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/engine/livestock-cohorts.ts#ANIMAL_PAGE_LIMIT` set to `25`
    (aligned with the live `get_herd_status` detail cap and `OBS_PAGE_MAX`).
  - `src/farmbench/tools/registry/foundation.ts#herdStatus` guard now uses
    `ANIMAL_PAGE_LIMIT` for its default and cap (no hard-coded 25).
  - `tests/unit/engine/livestock-cohorts.test.ts`: asserts
    `ANIMAL_PAGE_LIMIT === 25` in `animalIds cap and pagination hold`.
- **Test evidence:** `bun test tests/unit/engine/livestock-cohorts.test.ts -t
  "animalIds cap and pagination hold"` → **1 pass, 0 fail**.
- **Intentional behavior change:** the exported constant now matches the live
  guard and tool schema (`maximum: 25`); no runtime page size changed.

### F7 — LOW — Implemented and verified

- **Status:** Implemented and verified (fix already present in the current tree:
  `runTick` throws `TypeError` when a non-empty `systems` set is supplied without
  `expected` unless `allowPartialSystems: true` is passed).
- **Files/symbols:** `src/farmbench/engine/tick.ts#runTick`,
  `src/farmbench/engine/facade.ts` (passes `standardSystemNames(...)` as
  `expected`).
- **Test evidence:**
  - `bun test tests/unit/engine/tick-completeness.test.ts -t "assertSameSystemSet rejects missing and extra systems"` → **1 pass**.
  - `bun test tests/unit/engine/tick-completeness.test.ts -t "runTick requires an expected set for a non-empty system set"` → **1 pass**.
- **Intentional behavior change:** none.

### Summary table

| Finding | Severity | Status | Files/symbols |
|---|---|---|---|
| F1 | HIGH | Blocked (golden regeneration prohibited; catalog in flux) | none |
| F2 | HIGH | Implemented and verified | `tests/unit/engine/zone-persistence.test.ts` |
| F3 | MEDIUM | Implemented and verified | `run-config.ts#resolveRunConfig` |
| F4 | MEDIUM | Implemented and verified | `run-config.ts#resolveSpatialConfig` |
| F5 | MEDIUM | Implemented and verified | `work-orders.ts#defaultCoverageCellM`, `registry-work-order-zones.ts#planForZoneRequest`, `registry-work-orders.ts`, `lat.md` |
| F6 | LOW | Implemented and verified | `livestock-cohorts.ts#ANIMAL_PAGE_LIMIT`, `foundation.ts` |
| F7 | LOW | Implemented and verified | `tick.ts#runTick` |
