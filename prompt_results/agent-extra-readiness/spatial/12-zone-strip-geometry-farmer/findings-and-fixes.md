# Findings and fixes

Severity-ranked findings for
`prompts/extra-prompts/spatial/12-zone-strip-geometry-farmer.md`, re-derived
from source plus fixed-seed (`--seed 1`) probes on 2026-12-29.

Each finding cites a file/symbol pair with its live-caller chain and/or a probe
output in `probes/`.

| Id | Severity | Finding | Evidence | Fix |
|---|---|---|---|---|
| F-01 | **Medium** | **Strip geometry is invisible before the first tick.** `get_grid_status` → `liveGridSummary` (`src/farmbench/tools/registry/grid.ts:52`) resolves `gridEntryFor` (`src/farmbench/engine/spatial/grid-tick.ts:811`), which returns `undefined` until `applyGridTickToState` calls `ensureFieldGrid`. During the opening Morning phase an agent therefore gets `liveGrid: null` / `strips: null`, so per-zone strip rows, covered cells and headland rows cannot be seen before the first `end_phase`. | `probes/probe-01-orientation.seed1.out`: `gridBeforeTick.liveGridIsNull: true`, `strips: null`; `gridAfterOneDay.strips.zones.Z-01.rows: 405`. | In `liveGridSummary`, when `gridEntryFor` is `undefined` but the field has `gridRef` and `zones`, derive the strip rows from persisted geometry without allocating a raster (refactor `zoneStripsForField` to take `{ rows, cols }` or wrap `gridRef` as the field-grid geometry) and return `strips`/`headlandRows` with `moistureMm`/`zoneMoistureMm` null. Add a test that calls `get_grid_status` before any tick on a 70/30 field and asserts non-empty strips. |
| F-02 | **Medium** | **Stale "standard is grid-free" gate and failing wiring tests.** `lat.md/spatial-realism.md` says `gridTickEnabled` "returns false for `standard`", but `gridTickEnabled` (`src/farmbench/engine/spatial/grid-tick.ts:612`) has no ruleset check and `buildStartingState` always attaches zones + `gridRef` (`src/farmbench/engine/scenario.ts:725–744`). Standard runs now allocate a 161,800-cell grid and take the zone-strip path. Two `grid-tick-wiring.test.ts` cases fail: "standard state returns by reference…" (`gridTickEnabled` true) and "standard 4-tick run…" (30.1 s, 5 s timeout, `gridEntryFor` defined). | `bun test tests/unit/engine/grid-tick-wiring.test.ts`: 14 pass, 4 fail; failure 1 line 166 expected `false` received `true`; failure 2 line 187 `gridEntryFor` defined + timeout. | Align docs and tests with the single-realism contract: update `lat.md/spatial-realism.md` and the two "standard" tests (and raise the 5 s tick budget to cover a real grid). If `standard` must stay grid-free, reintroduce an explicit ruleset check in `gridTickEnabled` and stop `buildStartingState` from attaching `gridRef`/zones for standard. |
| F-03 | **Low** | **`headlandAcres` is a published helper with no live caller.** `src/farmbench/engine/field-zones.ts#headlandAcres` (58) is cited in `lat.md/spatial-realism.md#Field zones`, but a `src/` scan finds no caller; `describeFieldZones` recomputes `Math.max(0, field.acres - total)` inline at `field-zones.ts:552`. `get_grid_status` exposes only `headlandRows`, not acres. | `rg -n "headlandAcres\\(" src/` → declaration only; `src/farmbench/engine/field-zones.ts:552` inline duplicate; `probes/probe-03-live-dispatcher.seed1.out` (`headlandRows: 81`). | Have `describeFieldZones` call `headlandAcres(field.acres, zones)` (or delete the export and its doc anchor). Add `headlandAcres` to the `get_grid_status` strips payload so the agent sees both units. |
| F-04 | **Low** | **`zoneIndexCache` key omits field/grid geometry.** `closeNightChunks` caches per-zone cell indices under `zoneKey` = `zones.map(z => `${z.id}:${z.acres}`).join('|')` (`grid-tick.ts:1358–1386`). A change to `field.acres` or grid dimensions with an unchanged zone list would reuse stale cell indices. (New `GridFieldEntry` objects reset the cache, and `restoreFieldGrid` resets it at 2040–2041, so this is a narrow coherence risk.) | Source-verified at `grid-tick.ts:1358–1362`; probe 3 shows normal allocation is correct. | Include `fieldAcres`, `grid.rows`, `grid.cols` in `zoneIndexCacheKey` (or clear on any `field.acres` mutation) and add a test that mutates `field.acres` on a live entry. |
| F-05 | **Low** | **`get_grid_status` geometry payload is undocumented.** `lat.md/tool-plumbing.md#Live grid summary` lists `cellM`, `checksum`, `moistureMm` and `zoneMoistureMm`, but not the `strips.zones[*].{startRow,startCol,rows,cols,coveredCells}` and `strips.headlandRows` fields that `liveGridSummary` actually returns (`tools/registry/grid.ts:75–116`). | Source-verified; probes 1, 3, 5 show the payload. | Document the `strips` object (including `headlandRows`) in `tool-plumbing.md`, and document that `checksum` is the last-Night/alloc digest while `liveChecksum` is current. |
| F-06 | **Low** | **No committed year-scale geometry evidence, and no default uneven case.** `realism/bench/bench.json` is a seed-1 1,460-tick grid year but records only timing/hash; `docs/reference/scripted-year-baseline.json` is `standard` and records no `qDay`. The seed-1 opening field is an equal 20/20 split, so a default run never exercises 70/30 weighting. | `probes/probe-04-live-caller-and-evidence.seed1.out` (`hasQDayField: false` for both artifacts); probe 1 (`Z-01 20 ac / Z-02 20 ac`). | Add a committed seed-1 zoned reference year with non-equal zone acreage and final `qDayByZone`/strip summary. |
| F-07 | **Low** | **`farmbench smoke` cannot be used for this audit.** `bun run farmbench smoke --seed 1` returns `m0_noop_clock_smoke` and explicitly says "does not run farm mechanics"; it has no zone configuration input. The prompt's suggested probe harness therefore cannot configure uneven zones. | `bun src/farmbench/cli.ts smoke --seed 1` output; `probes/probe-05-public-zone-config.seed1.ts` uses `define_management_zones` instead. | Extend smoke (or add a `probe zones` command) with a zone plan input that runs at least one dispatcher day, or revise the prompt to use `define_management_zones` + `advance_one_day`. |

## Positive controls (what is correct)

- `zoneStripsForField` (`grid-tick.ts:638`) is proportional, full-width,
  contiguous, headland-safe and returns `[]` for zero-row zones
  (probes 2, 3, 5).
- `closeNightChunks` (`grid-tick.ts:1333`) consumes the strips and
  `qDayRollup` (`spatial-nutrients-spray-health.ts:1216`) defaults empty
  inputs to 1 (probe 3).
- `hashCells` (`grid.ts:283`) covers the strip-indexed raster (probe 2).
- `gridQualityFactorFor` (`grid-tick.ts:280`) is live in harvest completion
  (`crop-completion-harvest.ts:735`, `crop-completion.ts:1434`) and scoring;
  NAV moves with zone quality (probe 4).
- `get_grid_status` exposes strip ranges and headland rows after the first tick
  (probes 1, 3, 5).

## Regression coverage to add

- **Positive:** 28/12 ac on 809 rows → `566/243`; `qDayByZone` has both zones;
  `fieldQDay` weights by acres; NAV changes when one zone's `qDay` moves.
- **Positive:** 28/8 ac on 809 rows → 728 covered, 81 headland; field `qDay`
  excludes headland.
- **Positive:** 39.99/0.01 ac → `Z-02 === []`, `qDayByZone.Z-02 === 1`,
  `fieldQDay` unchanged by an unmeasured zone.
- **Negative:** zone acres over `fieldAcres + 0.01` throws `RangeError`.
- **Negative:** headland tail row never appears in any strip; strip ranges never
  overlap; cached zone cells recompute after `field.acres` changes.
- **Observability:** `get_grid_status` returns strip rows before the first
  `end_phase`.

## Notes

- Prior placeholder report contents were overwritten.
- No `prior/` directory existed in this folder; `probes/` was created for this
  pass (it did not exist before).
- No full 365-day live dispatcher year was run; see
  [verification.md](verification.md).

## Implementation status

Re-verified on 2027-01-01 against the current tree. All seven findings are
either fixed and verified or, for the committed-artifact half of F-06, recorded
as blocked because regenerating a 365-day artifact is out of scope for this
pass. No finding was left as a follow-up.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/grid.ts` (`stripGeometryFor`, `liveGridSummary` preview branch); `src/farmbench/engine/observe.ts` (`ObservationField.grid.strips`); `src/farmbench/engine/observe-views.ts` (`gridStrips`) | `tests/unit/engine/zone-strip-geometry-observability.test.ts`: "get_grid_status publishes 70/30 strip rows before any tick allocates" and "buildObservation carries per-zone strip ranges before any tick"; `probes/probe-01-orientation.seed1.after-fix.out` shows `liveGridIsNull: false` and `Z-01 405 / Z-02 404` rows before the tick |
| F-02 | Medium | **Implemented and verified** (contract/tests already aligned in the current tree; stale doc statement corrected) | `lat.md/spatial-realism.md` (single-realism contract, largest-remainder rule); `lat.md/tests/unit-engine.md` (§B gate description); `tests/unit/engine/grid-tick-wiring.test.ts` (single-realism gate tests and mid-season fixtures already present) | `bun test tests/unit/engine/grid-tick-wiring.test.ts -t "gate"` → 3 pass, 17 filtered; full-file run recorded in [verification.md](verification.md) |
| F-03 | Low | **Implemented and verified** | `src/farmbench/engine/field-zones.ts` (`describeFieldZones` calls `headlandAcres`); `src/farmbench/tools/registry/grid.ts` (`stripGeometryFor` returns `headlandAcres`); `src/farmbench/engine/observe-views.ts`; `scripts/reference-year-common.ts` | `tests/unit/engine/zone-strip-geometry-observability.test.ts`: "describeFieldZones uses headlandAcres…", "headland rows and acres are exposed when zone acres are below field acres" (4 ac / 81 rows) |
| F-04 | Low | **Implemented and verified** | `src/farmbench/engine/spatial/grid-tick.ts` (`closeNightChunks` `zoneKey` now `fieldAcres|rows|cols|zone list`) | `tests/unit/engine/zone-strip-geometry-observability.test.ts`: "zoneIndexCache key includes field acres and grid geometry" (key moves `40|64|64` → `50|64|64`, cells recompute 4096 → 51×64) |
| F-05 | Low | **Implemented and verified** | `lat.md/tool-plumbing.md` `Live grid summary` now documents the `strips` block (`zones[*].{startRow,startCol,rows,cols,coveredCells}`, `headlandRows`, `headlandAcres`), the pre-tick strip derivation and `checksum` vs `liveChecksum` | `lat check` run; no new error on the edited sections (see [verification.md](verification.md)) |
| F-06 | Low | **Implemented for the generator; committed-artifact half Blocked** | `scripts/reference-year-common.ts` (`GridEvidenceSummary.fields[*].strips`, `stripEvidenceForField`, TypeBox schema updated) | `tests/unit/engine/zone-strip-geometry-observability.test.ts`: "gridEvidenceSummary records the strip ranges next to qDayByZone". Blocked: `bun run reference:year` is a 3-seed × 365-day run and the task forbids long/regenerating sweeps; the committed `docs/reference/scripted-year-baseline.json` (365 days, `standard`, no `qDay`/`strips`) and `realism/bench/bench.json` (now a 2-tick H bench) are therefore intentionally left unmodified, and the default opening field stays a 20/20 split to avoid altering committed hashes. `probes/probe-04-live-caller-and-evidence.seed1.after-fix.out` records both artifacts' missing `qDay` |
| F-07 | Low | **Implemented and verified** | `src/farmbench/cli/commands/smoke.ts` (`--zones` JSON plan, `--crop`, `runZonedSmoke` runs one real dispatcher day); `src/farmbench/cli.ts` help | `bun src/farmbench/cli.ts smoke --seed 1 --zones '[{"id":"Z-01","acres":28},{"id":"Z-02","acres":12}]'` → `kind: zones_smoke`, `stripsBeforeTick` 566/243 rows, `qDayByZone` written; `bun test tests/unit/cli.test.ts` smoke case passes |

### Additional items from the stage documents

- **Largest-remainder rule documented and tested** (`03`): `lat.md/spatial-realism.md`
  now states the exact allocation and tie-break rule; new tests cover the 809-row
  equal-acres tie (`405/404`), a 36/40 layout (`44/13`), and a seeded property
  check over random row counts and 2..6 zone plans (rows sum to `usableRows`,
  each zone is within one row of its exact share, no strip overlap).
- **Observation carries strip geometry** (`07`): `buildObservation` field
  `grid.strips` now exposes the same strip ranges and headland counts as
  `get_grid_status`; `probes/probe-04-...after-fix.out` reports
  `mentionsStrips: true`.
- **Stale day-1 winter fixtures** (`07`, `08`): the current tree's
  `grid-tick-wiring.test.ts` already moved those fixtures to a mid-season day
  (150) with a live stand; no further code change was needed.
- **Probe evidence**: the original `probes/*.seed1.out` files are untouched;
  fresh post-fix outputs were added as `probes/*.seed1.after-fix.out`.

### Intentional behavior changes

- `get_grid_status` (and look-alike observation) now publish `strips` **and**
  `strips.headlandAcres` before the first tick and after it. Previously the
  pre-tick summary omitted strips entirely and never returned `headlandAcres`.
- `smoke --zones` now runs real farm mechanics for one day (only when the flag
  is present); plain `smoke --seed N` stays the historical no-op clock test.
- `closeNightChunks` recomputes its zone cell cache whenever `field.acres`,
  grid dimensions or zone acres/ids change.
- `gridEvidenceSummary` records strip geometry in regenerated reference-year
  artifacts (existing committed artifacts are unchanged).
