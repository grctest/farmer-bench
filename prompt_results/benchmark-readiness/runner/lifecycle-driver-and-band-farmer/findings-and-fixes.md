# Findings and fixes

Severity order: critical → high → medium → low.

## Critical

### F1. Shipped driver/band registry fails its own coverage guard

- **Evidence:** `bun /tmp/fbprobes/lifecycle2.ts` output:
  `drivers 25 bands 24`, `missingBands [ "protected_cultivation_year" ]`, and
  `assertDriverBandCoverage()` threw `RangeError: driver band coverage mismatch: 1 missing...`.
- **Live caller chain:** `src/farmbench/runner/lifecycle-drivers.ts#evaluateDriverBands` calls `#assertDriverBandCoverage` first; `src/farmbench/validity/nightly-harness.ts` calls `driverWithinBand` for every `granularity === 'day'` driver (including `protected_cultivation_year`), which would throw `unknown lifecycle driver`.
- **Impact:** no driver band evaluation or nightly driver sample can complete.
- **Fix:** add a `protected_cultivation_year` entry to `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS` (provisional-interim, matching its sibling year/day loops) and update the stale "24 ids" text in `lat.md/runner-scripts.md#Lifecycle drivers` to 25.

## High

### F2. `evaluateDriverBands` silently skips terminal bands for most drivers

- **Evidence:** `src/farmbench/runner/lifecycle-drivers.ts#evaluateDriverBands` (lines ~748–870) only checks `survivalist`, `greedy_leveraged`, `crops_only`, `noop_loop`/`null`, `environmental_steward`/`neglect` and `cash_out`; it never loops `DRIVER_BANDS`.
- **Impact:** even after F1 is fixed, 17 drivers can drift outside their published bands and the evaluation still returns `pass: true`.
- **Fix:** iterate `DRIVER_BANDS`, evaluate each driver that has results via `driverWithinBand`, and append one `DriverBandCheck` per driver with ratio evidence. Add an out-of-band regression test for a non-special driver (e.g. `dairy_day_loop`).

### F3. Fixed-seed scripted planting aborts on `FROST_RISK`

- **Evidence:** `bun /tmp/fbprobes/run-survivalist.ts` (seed `1`, 365 days) exited 1 with:
  `error: scripted planting failed: FROST_RISK at src/farmbench/runner/scripted-day-loop.ts:443:21`.
- **Live caller chain:** `runLifecycleDriver('survivalist')` → `runScriptedFarmYears` → `runScriptedDay` → `invoke('plant_field')`; `scripted-day-loop.ts:438-443` tolerates only `COLD_SEEDBED_ZERO_YIELD`, `SMOKE_RESTRICTED` and `LIGHTNING_WINDOW`.
- **Impact:** the scripted survivalist path cannot complete on its fixed seed, so its band and trace evidence are unobservable and the nightly driver sample would fail.
- **Fix:** add `FROST_RISK` to the tolerated planting-skip codes (or gate the plant attempt on the weather window) in `src/farmbench/runner/scripted-day-loop.ts:438-443`; add a reduced fixed-seed smoke test.

## Medium

### F3. Scripted driver call traces are always empty while claiming `traced: true`

- **Evidence:** `src/farmbench/runner/lifecycle-drivers.ts:1098-1105` creates `trace = []` and passes it to `scriptedDriverResult` without wrapping `invoke` in `withCallTrace`. The no-op phase-loop probe shows `traceCalls` works there (12 entries), proving the missing wrapper is specific to scripted branches.
- **Impact:** `driverRealismReport` reports zero probe tools for a full scripted year and cannot distinguish an exercised driver from an inactive one.
- **Fix:** wrap the scripted invoker with `withCallTrace` in the scripted branches (or thread `traceCalls` through `ScriptedRunOptions`) and assert a non-empty trace in a survivalist test.

### F4. `driverRealismReport` is a published helper with no live caller

- **Evidence:** `rg -n driverRealismReport src tests scripts` returns only the definition in `src/farmbench/runner/lifecycle-drivers.ts:591` (plus docs/prompt).
- **Impact:** the realism report is not part of any live evaluation or gate.
- **Fix:** call it from `evaluateDriverBands`/nightly harness per driver result, or mark it explicitly API-only.

### F5. Catalog difficulty helper has no live caller (see also difficulty audit)

- **Evidence:** `rg -n applyDifficultyToCatalog src` returns only `scenario-library.ts` re-export and `public/ops-runner.ts`, no runtime caller.
- **Fix:** wire it in `createRun`/run-config resolution when a non-standard catalog is required, or document it as an explicitly unwired API helper.

## Low

### F6. `driverRealismReport` clamps opening NAV before validation

- **Evidence:** `driverRealismReport` calls `driverWithinBand(driverId, Math.max(1, openingNavCents), ...)`, hiding the non-positive/`NaN` validation in stage 04.
- **Fix:** pass the raw `openingNavCents` (and handle an explicit zero-opening report separately) so invalid inputs fail loudly.

### F7. Documentation count drift

- **Evidence:** `lat.md/runner-scripts.md#Lifecycle drivers` says 24 ids; live registry has 25.
- **Fix:** update the doc count and list `protected_cultivation_year` among the described loops.

## Implementation status

| # | Severity | Status | Files and symbols changed | Evidence |
|---|----------|--------|---------------------------|----------|
| F1 | Critical | Implemented and verified | `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS` — added provisional `protected_cultivation_year` band (0.3–3); `lat.md/runner-scripts.md#Lifecycle drivers` — 25 ids/bands | `bun -e "import { assertDriverBandCoverage } ..."` → `COVERAGE OK 25 25`; `tests/unit/runner/lifecycle-driver-band-coverage.test.ts` → shipped registry covers every driver 1:1 PASS |
| F2 | High | Implemented and verified | `src/farmbench/runner/lifecycle-drivers.ts#evaluateDriverBands` — iterates every `DRIVER_BANDS` entry with a result and appends a `driver-band-<id>` check with observed ratio range | `tests/unit/runner/lifecycle-driver-band-coverage.test.ts` → 'every shipped band driver is evaluated, including non-special drivers' PASS (out-of-band `dairy_day_loop` fails); 'every shipped band produces a check when its driver is sampled' PASS |
| F3a | High | Implemented and verified | `src/farmbench/runner/scripted-day-loop.ts` — new `isToleratedScriptedPlantRefusal` (FROST_RISK added) used by planting and replant refusal paths | `tests/unit/runner/lifecycle-driver-band-coverage.test.ts` → 'FROST_RISK is tolerated like other closed weather windows' PASS; fixed-seed probe evidence below |
| F3b | Medium | Implemented and verified | `src/farmbench/runner/scripted.ts#ScriptedRunOptions.onToolCall` observer applied inside `createScriptedFarmSession`; `src/farmbench/runner/lifecycle-drivers.ts#scriptedRunOptions` passes `traceCalls` through every scripted branch (greedy prelude no longer double-wraps) | Fixed-seed probe shows non-empty `driverCallTrace`; `tests/unit/runner/f2-runtime-observability.test.ts` asserts a non-empty survivalist trace on both execution paths |
| F4 | Medium | Implemented and verified | `src/farmbench/validity/nightly-harness.ts#DriverSample.realism` — nightly harness calls `driverRealismReport` for every driver sample with `traceCalls: true` | `bun test tests/unit/validity/scoring-validity.test.ts -t "nightly harness blocks"` PASS |
| F5 | Medium | Already fixed and verified | No code change: `applyDifficultyToCatalog` is the public runner-facing wrapper around `weightCatalogEventsForDifficulty`, whose live path is `createRun` in `src/farmbench/engine/facade.ts` | `bun test tests/unit/runner/difficulty-conduct-wiring.test.ts` → 4 PASS including 'applyDifficultyToCatalog weights...' and 'createRun bakes the tier catalog...' |
| F6 | Low | Implemented and verified | `src/farmbench/runner/lifecycle-drivers.ts#driverRealismReport` now passes the raw `openingNavCents` into `driverWithinBand` instead of clamping to 1 | `tests/unit/runner/lifecycle-driver-band-coverage.test.ts` → 'driverRealismReport validates the raw opening NAV and reports probes' PASS (throws `out of range` on 0) |
| F7 | Low | Implemented and verified | `lat.md/runner-scripts.md#Lifecycle drivers` — 24→25 ids, 24→25 bands, documents the per-band loop and nightly realism caller | Documentation change only; no code effect |
