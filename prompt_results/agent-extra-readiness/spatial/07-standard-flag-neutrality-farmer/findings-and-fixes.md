# Findings and fixes

Severity-ranked for the standard-flag-neutrality lens. Every finding cites a
file/symbol pair with its live-caller chain or a fixed-seed (`seed: '1'`)
probe result.

## F1 — HIGH: spatial flags are hashed but never read; non-default overrides drift `stateHash` with zero physics effect

- Evidence (runtime, seed 1): `gridEnabled:false` changes the opening hash
  from `779448e9…b1517` to `cd7832fa…c7bd9`, and the 40-phase hash from
  `54cd5724…01746` to `c771b8e1…85ed9`, while NAV is identical
  (`22137700` / `22055442`). `get_grid_status` after 4 phases reports the same
  live grid (`cellM:1`, `checksum 6764c273`, `liveChecksum c0730ab2`,
  `moistureMm 138.23…`) for default and `gridEnabled:false`.
- Evidence (source): `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled`
  (line 612) reads only `state.fields[].gridRef` and `.zones`; it never reads
  `state.runConfig.spatial`. Its sole caller `applyGridTickToState`
  (line 1588) is the only gate for grid work. `gridEnabled`/`zonesEnabled`
  occur only in `src/farmbench/engine/run-config.ts` (declaration + resolution)
  and `src/farmbench/engine/state/invariants-advanced-systems.ts:581`
  (type validation). No consumer exists.
- Why it matters: the documented single realism mode says there is no
  toggle; yet the public API accepts a toggle that is hashed, which breaks
  hash comparability without changing what the farm simulates.
- Fix (preferred): in `src/farmbench/engine/run-config.ts#resolveSpatialConfig`,
  ignore overrides and always return `SPATIAL_DEFAULTS` (or throw a
  `RangeError` when `override` disagrees with it). Then remove the `spatial`
  field from `RunConfigSelection` (line 24) and from `CreateRunOptions`
  forwarding in `src/farmbench/engine/facade.ts:152-155`, and delete the
  `spatial?` entry from `runner/scripted.ts:208` and
  `runner/dispatcher-scripted.ts:51`.
- Fix (alternative, if flags must be real): pass `state.runConfig?.spatial`
  into `gridTickEnabled` and `buildStartingState` so `gridEnabled:false`,
  `zonesEnabled:false` and `cellM:5` change allocation/tick behaviour; add a
  test asserting hash divergence matches physics divergence.

## F2 — MEDIUM: `cellM` override is accepted, hashed, and discarded by the opening builder

- Evidence (runtime, seed 1): `createRun({ seed:'1', spatial:{cellM:5} })`
  yielded hash `fdcc9da0…3c81` (different from default) but the opening field
  `gridRef.cellM` was still `1`. At 16 phases: hash `0bcd6e62…7594`, NAV
  equal.
- Evidence (source): `src/farmbench/engine/facade.ts:193-198` passes
  `config.spatial.cellM` into `buildStartingState`; `buildStartingState`
  (`src/farmbench/engine/scenario.ts:522`) accepts it only through the legacy
  `StartingStateOptionsWithLegacySelectors` type and ignores it — the field
  attach at `scenario.ts:734` passes `undefined` as the cell size
  (`attachRealismZonesToField`), and the comment says the stored gridRef uses
  the default 1 m cell size.
- Fix: covered by F1's preferred fix (reject non-1 `cellM` at resolution).
  If `cellM` remains a supported option, remove the legacy-selector dead path
  and thread `config.spatial.cellM` into `attachRealismZonesToField` and
  `createGridRef` so the allocation changes too.

## F3 — MEDIUM: `livestockDetail` selection is silently ignored by `resolveRunConfig`

- Evidence (source): `src/farmbench/engine/run-config.ts#RunConfigSelection`
  declares `livestockDetail?: LivestockDetail` (line 24); `createRun`
  (`facade.ts:157-159`) and `runner/scripted.ts:209` forward it; but
  `resolveRunConfig` hardcodes `livestock: { detail: 'individual' }` (line
  238). `resolveLivestockDetail` (`run-config.ts:131`) is called only from
  `src/farmbench/runner/results.ts:603` for provenance.
- Evidence (runtime): `resolveRunConfig(catalog, {})` returned
  `{"detail":"individual"}`; the override path has no effect because the
  field is never read.
- Fix: replace the literal at `run-config.ts:238` with
  `livestock: { detail: resolveLivestockDetail(selection.livestockDetail) }`,
  or delete `livestockDetail` from `RunConfigSelection` and its forwarding to
  avoid a dead public knob.

## F4 — LOW: docs claim `gridTickEnabled` returns false for `standard`; no such branch exists

- Evidence (source): `lat.md/spatial-realism.md` says
  "`gridTickEnabled` ... returns false for `standard` and otherwise requires
  a field carrying both a grid ref and zones." The implementation
  (`src/farmbench/engine/spatial/grid-tick.ts:612-616`) takes only `state`
  and has no ruleset branch.
- Fix: update the doc to match the code, or add the ruleset branch if a
  non-realism mode is ever intended.

## F5 — LOW: no committed seed-1 year-scale neutrality fixture

- Evidence: `tests/golden/noop-run.test.ts` pins
  `NOOP_GOLDEN_SEED = 'farmbench-noop-golden-v1'` over 24 ticks
  (`tests/golden/canary-hashes.ts`); there is no seed-1 year hash chain, so
  the prompt's "committed seed-1 reference artifacts" cannot be used. Year
  evidence was limited to source verification + a 40-phase probe.
- Fix: add a golden fixture (seed 1, default vs explicit-equal at opening and
  sampled ticks across a year) and a validity check that fails on drift.

## F6 — LOW: `stateHash` is absent from the comparability/scoring surface

- Evidence (source): `src/farmbench/engine/scoring.ts#scoreFarmRun` (line
  1408) returns a NAV breakdown only; `adapterConfigDigest`
  (`runner/results.ts:726`) includes `spatialCellM` but not
  `gridEnabled`/`zonesEnabled` or `stateHash`.
- Evidence (runtime): four different hashes shared NAV `22052029` at 16
  phases.
- Fix: add a parity assertion comparing `snapshot.stateHash` for default vs
  explicit-equal runs in the validity harness, and record the full spatial
  config in run provenance/manifest.

## Summary of the lens

| Requirement | Status |
|---|---|
| Explicit spatial override equal to defaults is hash-neutral | PASS (opening, 16 and 40 phases, seed 1) |
| Explicit flags are live physics controls | FAIL (F1, F2) |
| No flag adds/drops a system | PASS |
| System-set divergence throws | PASS |
| Equal NAV cannot hide drift | FAIL (structurally, F6) |
| 365-day observable evidence | LIMITED (no seed-1 year fixture, F5) |

## Implementation status

Implementation pass completed on 2026-12-31 in the shared working tree. The
original audit evidence above is preserved; these are the post-implementation
states.

### F1 — HIGH: spatial flags are hashed but never read
- Status: **Implemented and verified**.
- Files / symbols: `src/farmbench/engine/run-config.ts#resolveSpatialConfig`
  now ignores `gridEnabled`/`zonesEnabled` overrides and always returns
  `SPATIAL_DEFAULTS` (only `cellM ∈ {1,5,10}` remains selectable);
  `src/farmbench/engine/scenario.ts#buildStartingState` comment updated;
  `src/farmbench/engine/spatial/grid-tick.ts` stale `standard` comments
  removed. Regression coverage:
  `tests/unit/w1-run-config-detail.test.ts` (explicit default selection and
  `gridEnabled:false`/`zonesEnabled:false` produce the same opening
  `stateHash`), `checkStandardFlagNeutrality`, and
  `tests/golden/spatial-flag-neutrality.test.ts` (seed 1, transcription of
  flags across sampled phases).
- Evidence: `bun test tests/unit/w1-run-config-detail.test.ts` 10 pass;
  `bun test tests/unit/validity/ruleset-parity.test.ts` 5 pass;
  `bun test tests/golden/spatial-flag-neutrality.test.ts` 1 pass.
- Intentional behavior change: non-default `gridEnabled`/`zonesEnabled`
  overrides no longer enter the hashed run config; they resolve to the single
  realism mode instead of producing hash drift with no physics effect.

### F2 — MEDIUM: cellM override discarded by opening builder
- Status: **Implemented and verified**.
- Files / symbols: `src/farmbench/engine/facade.ts#createRun` threads
  `config.spatial.cellM` through `buildOpeningState` into
  `src/farmbench/engine/scenario.ts#buildStartingState` and
  `#attachRealismZonesToField`, which builds the stored grid geometry at that
  cell size (`buildFieldGridRef`). Stale legacy-selector comment corrected.
- Evidence: `tests/unit/w1-run-config-detail.test.ts` "createRun threads
  spatial.cellM into the field gridRef" passes (`cellM: 5`,
  `widthCells = 40`, `heightCells = 162`); whole file 10 pass.

### F3 — MEDIUM: livestockDetail selection ignored
- Status: **Implemented and verified**.
- Files / symbols: `src/farmbench/engine/run-config.ts#resolveRunConfig` now
  calls `resolveLivestockDetail(selection.livestockDetail)` instead of
  hardcoding `individual`.
- Evidence: `tests/unit/w1-run-config-detail.test.ts` tests
  `resolveRunConfig honours the livestock detail selection` and
  `createRun honours livestockDetail and pins zones and grid on` pass
  (10 pass total).

### F4 — LOW: docs claim gridTickEnabled returns false for standard
- Status: **Implemented and verified**.
- Files / symbols: `lat.md/spatial-realism.md` states the single realism mode
  and that `gridTickEnabled` has no `standard` branch; stale
  `standard`-ruleset wording in `src/farmbench/engine/spatial/grid-tick.ts`
  doc comments corrected.
- Evidence: `bun run lat check`; no errors reported for the changed
  `spatial-realism` entry (the command still reports 307 pre-existing errors
  elsewhere in the shared tree, none of them in the touched entries).

### F5 — LOW: no committed seed-1 year-scale neutrality fixture
- Status: **Implemented and verified** (bounded fixed-seed fixture; full
  1,460-tick replay remains environment-limited for the same cost reason
  documented in `lat.md/tests/golden.md`).
- Files / symbols: added `tests/golden/spatial-flag-neutrality.test.ts`
  (seed `1`, default vs explicit-equal vs disabled-flags runs, opening and 4
  sampled phases) and its `lat.md/tests/golden.md` spec section. Added
  `src/farmbench/validity/performance.ts#checkStandardFlagNeutrality`.
- Evidence: `bun test tests/golden/spatial-flag-neutrality.test.ts` 1 pass;
  `bun test tests/unit/validity/ruleset-parity.test.ts` 5 pass.

### F6 — LOW: stateHash absent from comparability surface / provenance gap
- Status: **Implemented and verified**.
- Files / symbols: added
  `src/farmbench/validity/performance.ts#checkStandardFlagNeutrality` comparing
  default vs explicit-equal vs flag-disabled run state hashes across sampled
  ticks, wired into `scripts/validity-gates.ts` (`harnessPass`).
  `src/farmbench/persistence/run-manifest.ts` now records and verifies
  `spatialZonesEnabled`/`spatialGridEnabled` beside `spatialCellM`;
  `src/farmbench/runner/results.ts` provenance schema/digest, `season/attempt.ts`
  provenance, `runner/rankability.ts` config key and
  `validity/bundles.ts#detectAdapterDrift` carry the same two flags.
- Evidence: `bun test tests/unit/validity/ruleset-parity.test.ts` 5 pass;
  `bun test tests/unit/persistence/run-manifest.test.ts` 6 pass;
  `bun test tests/unit/runner/results.test.ts` 17 pass;
  `bun test tests/unit/validity/scoring-validity.test.ts` 13 pass.
- Note: `scoreFarmRun` remains NAV-only by design; the hash comparability
  guard now lives in the validity harness rather than in scoring.
- Intentional behavior change: persisted adapter provenance digests now include
  the two spatial flags, so digests computed before this change are not
  comparable (same class of comparability break already recorded for
  `rulesetId`/`livestockDetail`/`spatialCellM`).
