# Verification

Evidence collected on 2026-12-28 against the current tree.

## Evidence classes

- `source-verified` — direct read of `src/` and `lat.md/` in this session.
- `runtime-probed` — fixed-seed Bun scripts executed against the current source (no provider, no network).
- `test-verified` — existing repository tests executed with `bun test`.
- `not-reachable` — path confirmed blocked/absent in the current tree.

## Test runs

| Command | Result |
|---|---|
| `bun test tests/unit/engine/work-orders-zones.test.ts tests/unit/engine/zone-commit-grid-delta.test.ts tests/unit/w1-run-config-detail.test.ts tests/unit/engine/livestock-cohorts.test.ts tests/unit/engine/p1-spatial-realism.test.ts` | **59 pass, 0 fail** (18,055 expects; ~97 s) |
| `bun test tests/unit/consequence-single-mode-determinism.test.ts` | **4 pass, 0 fail** (~106 s) |
| `bun test tests/unit/parallel-determinism.test.ts tests/unit/rng-isolation.test.ts` | **6 pass, 0 fail** (3.7 s) |
| `bun test tests/unit/engine/zone-persistence.test.ts tests/unit/engine/field-zones.test.ts` | **17 pass, 3 fail** — stale legacy assertions (finding F2) |
| `bun test tests/golden/noop-run.test.ts` | **0 pass, 1 fail** at `catalogHash` assertion (finding F1) |

Environment note: Bun 1.5.0 is installed while `package.json` pins `bun@1.3.14`; this does not affect catalog content hashes.

## Runtime probes

### Fixed-seed determinism and config (`/tmp/probe_realism.ts`)

- `SPATIAL_DEFAULTS` = `{"cellM":1,"zonesEnabled":true,"gridEnabled":true}`.
- `resolveSpatialConfig()` returns the defaults; `resolveSpatialConfig({cellM:3})` throws `RangeError`.
- `resolveLivestockDetail()` = `individual`; `resolveLivestockDetail('bogus')` throws `RangeError`.
- `resolveRunConfig(catalog)` -> `rulesetId realism_v1`, defaults intact.
- `resolveRunConfig(catalog,{livestockDetail:'herd'|'cohort'})` -> still `{"detail":"individual"}`; `resolveRunConfig(catalog,{spatial:{cellM:5}})` -> `cellM:5`.
- Two `createRun({seed:'1'})` states: identical initial `stateHash` (`779448e9…`); after 8 phases identical hash and equal `gridLiveChecksum`; clock `day 3, morning, ticks 8`.
- Opening state: 1 field (F-001), 2 zones, 1 m `gridRef` (200×809 cells, 64-cell chunks), `gridTickEnabled=true`.
- Herd H-001: 60 head; after 8 phases 60 individuals materialized.
- `createRun({seed:'1',livestockDetail:'herd'})` stored `{"detail":"individual"}`; `createRun({seed:'1',runConfig:{livestock:{detail:'herd'}}})` stored `{"detail":"herd"}` (F3).

### Tool surface (`/tmp/probe_tools.ts`)

- `get_zone_detail` (F-001, Z-01, limit 1) -> `OK` with soil/stand/prescription/grid/cells/nextCursor/sensor.
- `get_grid_status` (F-001, limit 1) -> `OK` with `grids`, `total`, `nextCursor`, `snapshotId`.
- `get_herd_status` (H-001, individual, limit 25) -> `OK`, 25/60 animals, nextCursor 25.
- `get_herd_status` with `limit: 50` -> `VALIDATION_ERROR` (must be ≤25); `get_grid_status` with `limit: 30` -> `VALIDATION_ERROR`.
- `get_observation` -> `OK`; herd projections carry no per-animal or cohort table.

### Coverage limits (`/tmp/probe_cov.ts`)

| Acres | cellM 1 | cellM 5 | cellM 10 |
|---|---|---|---|
| 20 | 81,225 cells (mask) | 3,249 (mask) | 841 (mask) |
| 24.7 | `null` (fallback) | 4,096 (mask) | 1,024 (mask) |
| 25 | `null` (fallback) | 4,096 (mask) | 1,024 (mask) |
| 40 | `null` (fallback) | 6,561 (mask) | 1,681 (mask) |

`WORK_ORDER_MASK_CELL_CAP = 100,000` therefore caps 1 m order masks at ~24.7 acres.

### Golden canary (`/tmp/probe_golden.ts`)

Seed `farmbench-noop-golden-v1`:

- `catalogHash` = `052868c4…` vs canary `b4a67a86…`.
- initial `stateHash` = `7d456359…` vs canary `883d2ef4…`.
- final clock after 24 phases = `{yearIndex:0, day:7, phase:'morning', ticks:24}` — **matches** canary.

## Prompt anchor resolution

All 17 source files named in section 4 exist:

- `src/farmbench/engine/run-config.ts`, `tick.ts`, `systems.ts`
- `src/farmbench/engine/spatial/grid.ts`, `grid-tick.ts`, `layers.ts`
- `src/farmbench/engine/zone-fanout.ts`, `realism/zone-nav.ts`, `realism/zone-observation.ts`, `zone-observability.ts`
- `src/farmbench/engine/scheduler/work-orders.ts`, `zone-commit.ts`
- `src/farmbench/engine/livestock-cohorts.ts`, `livestock-detail-tick.ts`, `state/invariants-livestock.ts`
- `src/farmbench/persistence/grid-snapshots.ts`, `engine/observe.ts`
- `src/farmbench/tools/registry/observability.ts`

Path correction: `get_grid_status` is registered in `src/farmbench/tools/registry/grid.ts` (`gridToolEntries`, order 1.7), not in `registry/observability.ts` (which owns `get_zone_detail`).

All 8 primary `lat.md` documents named by the prompt exist and were read, plus the remaining non-test `lat.md` top-level documents were scanned for scope; no `plans/`, `deferred/`, `lat.md/tests/` or `.cache/` content was used.

## What was not reached / not run

- No live model provider (explicitly prohibited).
- No full 365-day / 1,460-tick season; determinism was bounded to 8 phases and the repository's 6- and 24-tick suites.
- `coverageGridForOrder` full 1 m mask is unreachable above ~24.7 acres (finding F5).
- Non-default `zonesEnabled:false`/`gridEnabled:false` has no downstream effect because no engine path consumes those flags (finding F4).
- Golden standard-run identity is blocked by the stale canary (finding F1).

## Summary

| Area | Outcome |
|---|---|
| Configuration | pass, with F3/F4 |
| Zones/grid/commits | pass, with F5 |
| Livestock detail/observation | pass, with F6 |
| Persistence/replay | pass (`test-verified`) |
| Determinism (same seed) | pass (`runtime-probed` + `test-verified`) |
| Pinned golden comparability | **fail** (F1) |
| Legacy unit expectations | **fail** (F2) |

## Implementation verification (2026-12-31)

Re-run after the implementation pass on the current tree. Only narrow, per-file
checks were run (no full suite, no golden regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/engine/zone-persistence.test.ts` | **13 pass, 0 fail** (75 expects) — F2 |
| `bun test tests/unit/w1-run-config-detail.test.ts` | **8 pass, 0 fail** (23 expects) — F3/F4 |
| `bun test tests/unit/engine/tick-completeness.test.ts -t "assertSameSystemSet rejects missing and extra systems"` | **1 pass, 0 fail** — F7 |
| `bun test tests/unit/engine/tick-completeness.test.ts -t "runTick requires an expected set for a non-empty system set"` | **1 pass, 0 fail** — F7 |
| `bun test tests/unit/engine/work-orders-zones.test.ts` | **24 pass, 0 fail** (151 expects) — F5 |
| `bun test tests/unit/engine/livestock-cohorts.test.ts -t "animalIds cap and pagination hold"` | **1 pass, 0 fail** — F6 |
| `bun test tests/golden/noop-run.test.ts` | **0 pass, 1 fail** — F1 still blocked (see below) |
| `bunx biome check <8 touched files>` | **0 errors**, 9 pre-existing warnings |
| `bun run lat check` | ran after `lat.md` edits; the new `defaultCoverageCellM` links resolve, remaining errors are pre-existing in unrelated files (e.g. `spatial-nutrients-spray-health.ts` broken links, `lat.md/tests/unit-engine.md` paragraph length) |

### F5 probe (`/tmp/probe_f5.ts`, `/tmp/probe_f5c.ts`)

- `defaultCoverageCellM(40, 1)` → `5`; `defaultCoverageCellM(20, 1)` → `1`;
  `defaultCoverageCellM(40, 10)` → `10`.
- `createOperationWorkOrder(state, 'till', { fieldId: 'F-001', zoneId: 'Z-01' })`
  → `OK`, stored `coverage.cellM === 1` (1 m mask reachable on the 40-acre
  opening field for a zone-scoped order).
- `createOperationWorkOrder(state, 'till', { fieldId: 'F-001', zones: ['Z-01','Z-02'] })`
  → `OK`, stored `coverage.cellM === 5`; advancing 20 ac yields
  `maskDetail: 'full'` (not `'cell-cap'`).
- An explicit `cellM: 1` request on 40 acres still returns a null mask grid and
  keeps the `cell-cap` fallback (existing test unchanged).

### F3/F4 probe (`/tmp/probe_f3f4.ts`)

- `resolveRunConfig(catalog, { livestockDetail: 'herd' }).livestock` →
  `{"detail":"herd"}`.
- `resolveRunConfig(catalog, { spatial: { zonesEnabled: false, gridEnabled: false } }).spatial`
  → `{"cellM":1,"zonesEnabled":true,"gridEnabled":true}`.
- `resolveSpatialConfig({ zonesEnabled: false, gridEnabled: false })` →
  `{"cellM":1,"zonesEnabled":true,"gridEnabled":true}`.

### F1 golden re-check

- `bun test tests/golden/noop-run.test.ts` → expected canary `catalogHash`
  `f213f8c1d8f70d478a45148bbfa30962eb789462764ca5d73968f6c915e0dbd4`, received
  `2a2c304f6042ae9cca69f679b5ca5eeae1395e6e6196104823249409d305b5a2`
  (`tests/golden/noop-run.test.ts:26`).
- `CHANGELOG.md` (Unreleased) states golden canaries and reference artifacts
  still need regeneration after the remediation waves. Golden regeneration is
  prohibited for this task, and catalog sources continued to change during this
  pass, so F1 is recorded as Blocked.

### Known pre-existing failures observed in passed-over files (not caused by this change)

- `bun test tests/unit/engine/tick-completeness.test.ts` (whole file): 2
  unrelated failures from `TypeError: state contains duplicate parcel IDs` in
  `endPhase`; the F7-targeted tests pass in isolation.
- `bun test tests/unit/engine/livestock-cohorts.test.ts` (whole file): 1
  unrelated SCC-value failure (`herd detail tick is legacy-identical at the herd
  level`, scc 830 vs 115); the F6-targeted test passes in isolation.
- `bun test tests/unit/runner/agent-i-observability.test.ts -t "isolate sick pen"`:
  limit-26 rejection now returns `VALIDATION_ERROR` from the tool schema
  (`maximum: 25`) instead of the handler's `BATCH_TOO_LARGE`; unrelated to the
  `ANIMAL_PAGE_LIMIT` constant change.
