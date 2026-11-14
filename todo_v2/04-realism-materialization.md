# 04 — Realism materialization: config-first builds, run-scoped grid world

Sources: BM-5 · PF-3 · EH-6.

## Goal

A run's declared configuration is its simulated truth. After this task, a
`realism_v1` run actually carries zones/grid, grid state is scoped to the run
(not the process), restore/snapshot round-trips preserve it, and weather
fallbacks follow one explicit policy instead of per-subsystem silent defaults.
Also: verify whether climate regimes apply uniformly, and thread them uniformly
if they do not.

## Background (as-is)

- `engine/facade.ts:62-100` resolves the run config but calls
  `buildStartingState(catalog)` with no options; zones/grid attach only when
  `options.rulesetId === 'realism_v1'` (`engine/scenario.ts:373-386`), and
  `applyRunConfigToState` (`engine/run-config.ts:272-308`) changes only cash,
  ledger, and `runConfig`. Result: realism labels with standard spatial truth;
  `gridTickEnabled()` (`engine/spatial/grid-tick.ts:170-175`) returns false.
- `engine/spatial/grid-tick.ts:156-167,261-297` — process-global
  `gridStore: Map<seed::fieldId, entry>`; `resetGridTickStore()` is called only
  by tests. Two runs with the same seed/field share rasters (second run inherits
  the first run's moisture/nutrients/pests), and `restoreRun`
  (`engine/facade.ts:152-174`) never restores grid snapshots.
- `engine/livestock.ts:489,1397`, `engine/livestock-husbandry.ts:121-126`,
  `engine/livestock-ration.ts:776`, `engine/spatial/grid-tick.ts:777` — several
  livestock/grid paths catch every `dailyWeather` error and substitute mild
  defaults or skip growth, while agronomy lets the same error propagate.
  Same input, different physics per subsystem.
- Open verification item (from engine review, not yet proven): `dailyWeather`
  is `(seed, day)`-addressed (year-independent) and regime application may differ
  between agronomy and livestock/apiary/scouting/spray/grid paths. Treat as
  investigate-first, not asserted fact.

## End state

1. `createRun` resolves config **first**, then
   `buildStartingState(catalog, { rulesetId, cellM, ... })`, then applies
   capital/provenance. A test pins: `rulesetId: 'realism_v1'` ⇒
   `fields[0].zones !== undefined`, `gridRef !== undefined`, and at least one
   grid tick mutates the field raster.
2. A run-scoped grid world (e.g. `createGridWorld()` with
   `ensure/snapshot/restore/dispose`) replaces module-global access in
   production paths; `resetGridTickStore` remains for tests. Concurrent attempts
   with the same seed cannot share rasters; disposing a run frees its rasters.
3. `restoreRun` round-trips grid truth: snapshot/restore includes grid entries,
   and a restored realism run ticks identically to the original (hash-equality
   test over N ticks).
4. One weather-failure policy: `dailyWeather` throws on invalid input; any
   *designed* fallback (e.g. out-of-range historical dates) is an explicit typed
   fallback recorded in state/evidence — never a silent mild-weather default.
5. Climate-regime uniformity confirmed: either a test proves agronomy,
   livestock, bees, scouting, spray, and grid paths see the same regime, or the
   task threads it uniformly and records the comparability impact.

## Step plan

1. Failing tests first: realism materialization (zones/gridRef/grid-tick
   mutation); grid isolation (two runs, same seed → independent rasters; mutate
   run A, assert run B unchanged); restore parity (run N ticks, restore, run N
   more ≡ uninterrupted 2N ticks by hash).
2. Reorder `createRun` (config → build → apply). Keep `buildStartingState`
   usable without options for standard runs and legacy callers.
3. Introduce the grid world seam behind the existing functions (keep signatures
   where possible; add an optional world parameter), migrate tick/restore
   paths, wire disposal into run lifecycle. Keep `resetGridTickStore` for tests.
4. Replace silent weather fallbacks with throw-or-recorded-fallback; add a test
   per subsystem that a `dailyWeather` throw surfaces identically everywhere.
5. Investigate regime uniformity: write a probe test over fixed seeds comparing
   regime inputs per subsystem. If uniform, keep the test as a guard. If not,
   thread the regime through uniformly (comparability trailer).

## Acceptance criteria

- [ ] Realism materialization test green (zones + gridRef + tick mutation).
- [ ] Grid isolation test green (same-seed runs independent; dispose frees).
- [ ] Restore parity test green for realism runs (hash equality over 2N ticks).
- [ ] No silent weather defaults in livestock/grid paths (grep `catch` near
      `dailyWeather` shows only typed-fallback-with-record or rethrow).
- [ ] Regime uniformity proven by test or fixed uniformly with trailer.
- [ ] `bun run check` + `bun test` green.

## Verification

- `bun run check` + `bun test`.
- Targeted: `tests/unit/engine/grid-tick-wiring.test.ts` (extend isolation +
  restore cases), scenario/run-config suites, new
  `tests/unit/engine/realism-materialization.test.ts` (suggested).
  Tip: use small `cellM` grids for speed and one 1 m case to prove the dirty-set
  path still engages.

## Fidelity guardrails

- Do not "fix" realism by disabling realism systems or defaulting everything to
  standard. The surviving behavior is full spatial truth for `realism_v1` and
  bit-identical standard runs with the code present (legacy-identical contract).
- Grid scoping must not change numerics: same seed + same ops ⇒ same rasters.
  Prove with the parity tests before any PF-8 dirty-set optimization (task 11).

## Risks / notes

- Memory: run-scoped worlds make retention explicit; a leak becomes visible as
  undisposed worlds. Add a debug counter (worlds live, bytes estimated) early.
- 1 m grids are heavy: keep the LOD guard behavior unchanged in this task;
  performance comes in task 11 with proofs.

## Implementation notes (Nov 2026, task complete)

- GridWorld is a `{ store }` wrapper threaded as an optional parameter defaulting to the shared global store: all existing callers and tests keep working unchanged, sessions get isolated worlds. The module-global `lastStats` stays global (diagnostics only, documented).
- In-memory snapshot/restore round-trips bit-identically (pinned by test), including two further ticks. Durable restore across process restarts — persisting grid snapshots alongside phase snapshots and restoring into a fresh session — is explicitly a task-07 (persistence) follow-up: `restoreRun` takes farm state only, and grid truth must travel with an artifact, not a code path. Reflection windows are session-level (not farm state), so durable restore must persist them too.
- Morning `quietDayHint` semantics and the quiet-day floor were left as recorded evidence rather than an enforcement gate (sleep proceeds regardless; the hint rides the sleep record).
- `weatherForSprayStop` (spray-ticket-terms) has no in-src callers and was deliberately left untouched.
- Scouting truth takes the same helper with an optional climate seam; its engine function is test-only (the production scout path is field-work reads, now uniform).
- One thermal test pinned the old mild fallback and was updated to assert fail-loud behavior.
- File-size gate forced a smaller footprint in `livestock.ts` (shared `runWeather` closure instead of three inline regime resolutions).
