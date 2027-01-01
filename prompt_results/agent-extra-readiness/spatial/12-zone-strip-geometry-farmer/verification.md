# Verification

Re-derived on 2026-12-29 from the current `src/` and `lat.md/` tree.
Fixed seed `1`, ruleset `realism_v1`, 1 m grid unless noted. No live model
provider was invoked.

## Method and evidence classes

- `source-verified`: read the implementation and traced each named helper to a
  live caller.
- `runtime-probed`: executed a fixed-seed `--seed 1` probe or a named unit test
  in this workspace.
- `committed-artifact`: inspected committed reference/bench data without
  re-running a full year.

Docs read: `README.md`; `lat.md/spatial-realism.md`,
`lat.md/spatial-internals.md`, `lat.md/engine-support.md` (the three focus
sections plus `Grid truth` and `Grid IO`), and `lat.md/tool-plumbing.md`
(`Grid observability tool`, `Live grid summary`, `get_grid_status entry`).

## Source anchors verified

| Anchor | File | Present | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` | grid-tick.ts:638 | yes | yes | `closeNightChunks` (1364), `applyZoneCommitDeltas` (527), `zoneSoilRowsForField` (710), `get_grid_status` (`tools/registry/grid.ts:69`), dashboard observation |
| `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks` | grid-tick.ts:1333 | yes | module-private | `applyGridTickToState` (1722) |
| `src/farmbench/engine/spatial/grid.ts#hashCells` | grid.ts:283 | yes | yes | `refreshChecksum` (820), `gridLiveChecksum` (306), `io.ts#snapshotGrid`/`restoreGrid`, `ensureFieldGrid` (784) |
| `src/farmbench/engine/spatial/layers.ts#zoneMean` | layers.ts:249 | yes | yes | `rollup-cache.ts#cachedZoneMean` (188) → `get_grid_status`; `zoneMean` direct tests |
| `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup` | spatial-nutrients-spray-health.ts:1216 | yes | yes | `closeNightChunks` (1489) |
| `src/farmbench/tools/registry/grid.ts#liveGridSummary` | grid.ts:52 | yes | module-private | `get_grid_status` handler |
| `src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor` | grid-tick.ts:280 | yes | yes | `crop-completion-harvest.ts:735`, `crop-completion.ts:1434`, `observe-views.ts:4306` |
| `src/farmbench/engine/field-zones.ts#headlandAcres` | field-zones.ts:58 | yes | yes | **none in `src/`** (tests only; inline duplicate at 552) — F-03 |
| `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` | grid-tick.ts:612 | yes | yes | `applyGridTickToState`; returns true for standard opening state — F-02 |

## Probes executed

All probe sources and outputs are in `probes/`.

| Probe | What it checked | Result |
|---|---|---|
| `probe-01-orientation.seed1.ts` | Opening seed-1 zones/acres/gridRef; `get_grid_status` before and after one day | Zones 20/20 ac, gridRef 200×809; **before tick `liveGrid: null`**; after tick strips 405/404 rows, headland 0 |
| `probe-02-strip-geometry.seed1.ts` | Pure 70/30, 70/20+headland, squeezed 39.99/0.01; addressing, `zoneMean`, `hashCells`, `qDayRollup` | 45/19 and 7/3; 44+13=57 covered, 7 headland; squeezed `Z-02: []`; mean 449.5 matches direct; hash changes; empty zone neutral 1 |
| `probe-03-live-dispatcher.seed1.ts` | Live `advance_one_day` after 28/12, 28/8 and 39.99/0.01 ac (winter wheat) | 566/243 rows; 566+162=728 covered, 81 headland; squeezed `Z-02: []`, `qDayByZone.Z-02: 1`, `fieldQDay 0.974839` |
| `probe-04-live-caller-and-evidence.seed1.ts` | Live Night-close state, `gridQualityFactorFor`, NAV movement, observation gaps, committed year artifacts | `qDayByZone` written; factor matches; growingCrops 86→89 and NAV 22,052,728→22,052,731 with flat quality; observation has no strips; committed artifacts have no `qDay` |
| `probe-05-public-zone-config.seed1.ts` | `define_management_zones` public path → 70/30 → one day | `code: OK`, sharePct 70/30, strips 566/243, `qDayByZone` written |

## Unit tests executed

- `bun test tests/unit/engine/crop-zones.test.ts` → **13 pass, 0 fail**
  (strip builder/acres checks and zone lifecycle).
- `bun test tests/unit/engine/grid-tick-wiring.test.ts` → **14 pass, 4 fail**
  (139–143 s):
  1. `§B gate: standard state returns by reference…` — `gridTickEnabled` returned
     `true`, expected `false` (current `buildStartingState` always attaches
     zones + `gridRef`; F-02).
  2. `§B gate: standard 4-tick run is deterministic and notice-free` — 30.1 s
     runtime vs 5 s test timeout, and `gridEntryFor` is defined (F-02).
  3. `§B acceptance: 1-zone uniform ≡ legacy scalar` — `missing zone mean`:
     the day-1 corn stand is killed (stage `failed`) before Night close, so
     `activeCropForField` is null and `nutrientQByZone` is `{}`.
  4. `§B slot order: planted zone stands accrue GDD` — `qualityAccumulator`
     is null because both day-1 zone stands fail frost before advancing.
  Failures 3–4 are stale winter day-1 crop fixtures, not strip-geometry
  defects (debug run confirmed `stage: 'failed'`).
- The strip-specific tests in the same file pass ("zone strips split a 2-zone
  field into acres-proportional bands").

`bun src/farmbench/cli.ts smoke --seed 1` → `m0_noop_clock_smoke`, 4 phases,
`"This smoke test does not run farm mechanics and is not a scored benchmark
run."` It cannot configure uneven zones (F-07).

## Limitations

- **No live 365-day dispatcher year was executed.** A simulated day takes
  roughly 10–17 s in this environment (probes 1, 3, 4, 5), so a 365-day run is
  impractical here. Year-scale evidence is therefore limited to:
  - the committed seed-1 tick bench (`realism/bench/bench.json`, 1,460 ticks,
    grid enabled, 161,800 cells) — timing and final hash only;
  - the committed reference year (`docs/reference/scripted-year-baseline.json`)
    — `standard` ruleset, NAV/hash only;
  - unit tests and the short fixed-seed probes above.
- Chrome-level UI behaviour and the Elysia dashboard observation path were not
  executed; they were checked by source only.
- LOD coarsening, sharded parity and delta codecs were not audited except where
  strip geometry directly feeds `qDayRollup`/`hashCells`.

## Summary of verdict

Pass with caveats: the zone→strip geometry itself is correct, live, and reaches
settlement. The caveats are observability before the first tick (F-01), the
stale standard/grid contract and failing wiring tests (F-02), a dead
`headlandAcres` helper (F-03), a narrow cache-key gap (F-04), missing tool
documentation (F-05), and thin committed year-scale geometry evidence (F-06).

## Post-fix verification (2027-01-01)

The audit-time probes above are unchanged. Post-fix outputs were written beside
them as `probes/probe-01..05-*.seed1.after-fix.out`.

| Command | Result |
|---|---|
| `bunx biome check --write src/farmbench/tools/registry/grid.ts src/farmbench/engine/spatial/grid-tick.ts src/farmbench/engine/field-zones.ts src/farmbench/cli/commands/smoke.ts src/farmbench/cli.ts` | pass (after import/format fixes) |
| `bun test tests/unit/engine/zone-strip-geometry-observability.test.ts` | **13 pass, 0 fail** (new regression file: pre-tick strips, headlandRows/Acres, largest-remainder tie-break/property, zero-row neutrality, `zoneIndexCache` invalidation, `describeFieldZones` headland, `gridEvidenceSummary` strips, observation strips) |
| `bun test tests/unit/engine/field-zones.test.ts tests/unit/engine/zone-rollup-readiness.test.ts` | **12 pass, 0 fail** |
| `bun test tests/unit/engine/crop-zones.test.ts` | **14 pass, 0 fail** |
| `bun test tests/unit/engine/grid-tick-wiring.test.ts` | **20 pass, 0 fail** (134.67 s; the four audit-time failures are gone: the standard gate cases were replaced by single-realism gate tests and the day-1 fixtures now run at day 150) |
| `bun test tests/unit/engine/lod-delta-farmer.test.ts` | **12 pass, 0 fail** (includes "get_grid_status publishes an LOD preview before the first tick") |
| `bun test tests/unit/cli.test.ts` | smoke test case passes; one **pre-existing environment failure**: `run` no-op driver test hits `EROFS: read-only file system, mkdir '/home/opencode/.local/share/farmbench'` (unrelated to this change) |
| `bun src/farmbench/cli.ts smoke --seed 1 --zones '[{"id":"Z-01","acres":28},{"id":"Z-02","acres":12}]'` | pass: `kind: "zones_smoke"`, pre-tick strips `566/243`, `qDayByZone` written; plain `smoke --seed 1` still returns `m0_noop_clock_smoke` |
| `bun <report>/probes/probe-01..05-*.seed1.ts` | all exit 0; probe-01 now shows `liveGridIsNull: false` and strips before the tick; probe-04 shows `observation.mentionsStrips: true` |
| `lat check` | exits 1 on 308 pre-existing repo errors; grep of the report for the edited sections (`tool-plumbing.md` live grid summary, `spatial-realism.md`, `unit-engine.md` §B gate) produced no new errors |
| scoped `tsc --noEmit -p tsconfig.zonestrip-check.json` | **environment-limited**: timed out at 240 s (full dependency graph pulled in); no type errors were emitted before the timeout. Temporary config removed. |

### Blocked item

- **F-06 committed year-scale artifact**: `bun run reference:year` runs three
  365-day scripted years (and the bench year is a 1,460-tick run); both are
  prohibited/impractical in this pass (task instruction: no 365-day sweeps or
  golden/reference regeneration). The generator support is implemented and
  tested (`gridEvidenceSummary` now includes `strips` and the artifact schema
  accepts it), while `docs/reference/scripted-year-baseline.json` and
  `realism/bench/bench.json` stay untouched and
  `probes/probe-04-live-caller-and-evidence.seed1.after-fix.out` records their
  missing `qDay`/strip fields.
