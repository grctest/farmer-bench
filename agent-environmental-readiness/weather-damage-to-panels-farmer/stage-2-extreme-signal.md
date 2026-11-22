# Stage 2 — Extreme signal

The persona's premise is that hail, derecho and blizzard are real, calibrated, high-intensity hazards it can track and survive. **They are not reachable in a run.** `CALIBRATED_EXTREMES` and its helpers in `src/farmbench/engine/calibrated-weather.ts` are a complete, unit-tested but **production-dead** table: no engine system, dispatcher path, run-config field, or tool ever calls them.

## What works

- `CALIBRATED_EXTREMES` (`src/farmbench/engine/calibrated-weather.ts:232-306`) defines eight named extremes with return intervals and severity bands: `derecho` (15–20 yr; corn yield loss 0.3–0.7, outage 5–14 days), `major_flood`, `severe_drought`, `heat_dome`, `severe_hail` (3 yr; stage-dependent loss 0.4–1), `late_spring_frost`, `early_autumn_freeze`, and `blizzard` (4 yr; hauling halt 3–5 days, calf/lamb mortality 0.02). [[lat.md/events-markets#Events]]
- `extremeAnnualProbability` (`:309-317`), `extremeEnabled` (`:320-325`) and `extremeSeverityMidpoint` (`:328-340`) are correctly implemented pure helpers — `extremeEnabled` is a membership test against an `enabledExtremePack: readonly string[]`.
- All three are exercised by `tests/unit/engine/calibrated-weather.test.ts:112-132`, which asserts the extreme ids, 1-in-3 hail and 1-in-17.5 derecho probabilities, severity midpoints, and that `extremeEnabled('blizzard', []) === false` but `extremeEnabled('blizzard', ['blizzard']) === true`.

## What is broken or missing for an AI agent

- **F-01 — no production caller.** Caller traces (retried via Grep/bash grep under EIO) find `CALIBRATED_EXTREMES` only at its definition and inside `extremeAnnualProbability`/`extremeSeverityMidpoint` in the same file (`calibrated-weather.ts:232,310,332`), plus the unit-test import (`calibrated-weather.test.ts:8,12-14`). `extremeEnabled` is defined at `:320` and never invoked; its `enabledExtremePack` parameter appears only at `:322,324`. The only non-test consumers of any `calibrated-weather.ts` symbol are `weather.ts:11` (`PRECIPITATION_GAMMA`) and `harvest-moisture.ts` (`calibratedDrydownRatePctPerDay`) — neither touches extremes.
- **No way to enable the pack.** `RunConfigState` (`src/farmbench/engine/run-config.ts:24-32,190-248`) and its `RunConfigSelection` have ruleset, spatial, livestock, difficulty, observability, perturbation and profile fields, but **no `enabledExtremePack`/`extremes` field**. `createRun` (`src/farmbench/engine/facade.ts:90-162`) never constructs one. The CLI has no `--extremes` flag. So `extremeEnabled` could not be true even if it were called.
- **The event catalog is a different, uncalibrated source.** `createEventSystem` iterates `catalog.events` from `src/farmbench/catalog/data/events/events.json`, whose probabilities are marked `"provenance": {"source": "estimate", "confidence": "low"}` (`events.json:248-251`). It contains `hail` (0.08/yr) but **no `derecho` and no `blizzard`**, and nothing reads `CALIBRATED_EXTREMES` to set those probabilities. [[lat.md/events-markets#Events]]
- **Death by duplication.** The extreme concept therefore exists in three disconnected places: the calibrated table (dead), the events catalog (live but low-confidence, no derecho/blizzard), and `COMPOUND_DISASTER_CAMPAIGNS` (`src/farmbench/engine/weather.ts:1002-1038`) whose `derecho_recovery` campaign has a `derecho` step with a "damage structures" note (`:1010-1015`) but no consumer in `createEventSystem`. A storm-hardening agent cannot rely on any of them.

## How to fix

1. Add `enabledExtremePack?: readonly string[]` to `RunConfigSelection`/`RunConfigState` (`run-config.ts:24-32,190-248`), expose it on the CLI/run command, and thread it into `createRun` → dispatcher system options.
2. In `createEventSystem` (`events.ts:84-143`), for each `definition` whose id matches a calibrated extreme, derive `annual_probability` from `extremeAnnualProbability(definition.id)` and the severity from `extremeSeverityMidpoint` **when** `extremeEnabled(definition.id, pack)` is true; keep the existing catalog path as the default so standard runs remain comparability-stable.
3. Add catalog entries for `derecho` and `blizzard` (with `affected_systems` including `structures`) and a seeded test asserting that seed 1 produces at least one enabled extreme event in 365 days. [[lat.md/validity-evidence#Baselines]]

## Evidence

Source-verified: `calibrated-weather.ts:232-340`; `calibrated-weather.test.ts:8,12-14,112-132`; `run-config.ts:24-32,190-248`; `facade.ts:90-162`; `events.json:41-48,248-251`; `weather.ts:1002-1038`; `dispatcher.ts:395`; `systems.ts:145-146`. Runtime probe unavailable (environment EIO), see folder README.
