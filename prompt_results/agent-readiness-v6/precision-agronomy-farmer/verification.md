# Verification — precision-agronomy farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28). Design docs used as the implementation map: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `precision-agronomy.md`, `information-programs.md`, `crops.md`, `weather.md`, `spatial-realism.md`, `spatial-internals.md`, `land-water.md`, `compliance-trade.md`, `tool-domains.md`, `finance.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `.cache/**` used as authority. Root `README.md`/`CHANGELOG.md` read as dated context only.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All findings and stage traces: direct symbol reads at current HEAD. |
| committed-artifact | `lat.md` wiring claims, CHANGELOG remediation notes, catalog values. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier `agent-readiness-v6` folder, used only as a lead; every claim re-derived. |

## Recorded persona parameters

Seed `3`, ruleset `standard`, opening `default crop farm`, horizon `365 days (yearIndex 0)`. No `bun test`, full check chain, live model, or fixed-seed season run.

## Source-derived arithmetic (not runtime proof)

- `strip-trials.ts:157-161`: the loop runs `offset = 0 … durationYears-1`, computing `yearIndex = startYearIndex + offset`; `if (clock.yearIndex <= yearIndex) continue`. With `durationYears = 1`, `startYearIndex = clock.yearIndex = 0`, the sole iteration is always skipped ⇒ `completedYears = 0`, mean/SE/CI null (`:162-177`). `settleStripTrialRecord:272-281` repeats the `>` boundary, so the record is unsettled throughout year 0. This proves the in-season impossibility without a run.
- `info-value.ts:80` contains "This is descriptive only."; direct grep found no `sensorNoiseMultiplier`/`subscriptionNoiseMultiplier` in `ledger.ts` or `scoring.ts`. This establishes the advisory-only seam; it cannot prove a dispatcher path succeeds.
- Source arithmetic cannot prove that any sale, imagery prescription or trial settlement succeeds at runtime.

## Re-check of every prior finding

| Prior ID | Current status | Basis | Evidence |
|---|---|---|---|
| F08-01 strip-trial horizon | **Open** — unchanged gate at `strip-trials.ts:157-161`, `:272-281`; `STRIP_TRIAL_MIN_YEARS=1` at `:33` | source-verified | current HEAD |
| F08-02 advisory information spend | **Open** — no priced consumer found | source-verified | current HEAD |
| F08-03 no trial alert | **Open** — no trial source in `observe-alerts.ts` | source-verified | current HEAD |
| Prior imagery/sensor drift | **Resolved** — `imagery.ts#orderImagery:171` | source-verified | current HEAD |

## Limits

No runtime success is asserted. Source reasoning establishes the trial-horizon impossibility and the advisory-only information seam; it cannot prove a dispatcher path succeeds, that information spending pays, or that a second season repeats economically. **Economic verdict: Not verifiable.**

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/strip-trials.ts#stripTrialAlerts`, `src/farmbench/engine/strip-trials.ts#stripTrialYearReady`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`; changed files `src/farmbench/engine/strip-trials.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/info-sensors.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/tools/registry/info-economy.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
