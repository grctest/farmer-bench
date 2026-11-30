# Stage 6 — Experiments (strip trials)

**Verdict:** Partially functional. Trial records, replicates, durations, CIs and duplicate guards are implemented, but a 1-year trial produces no usable estimate inside the 365-day horizon and no alert publishes the pending result (F08-01, F08-03).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Trial public tools | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`run_strip_trial`, `get_trial_results`) | source-verified | pass |
| Record creation/validation | `src/farmbench/engine/strip-trials.ts#createStripTrialRecord`; `#STRIP_TRIAL_MIN_YEARS:33` = 1 (2–6 reps, 1–3 yrs) | source-verified | pass |
| Yearly noisy results + CI | `strip-trials.ts#trialYearResult`, `#stripTrialEstimate:151` | source-verified | pass |
| In-season result | `strip-trials.ts:157-161` skips `clock.yearIndex <= yearIndex`; `:162-177` null estimate; `:272-281` same gate at settlement | source-verified | **F08-01** |
| Next-result alert | no trial source in `observe-alerts.ts`; `nextResultYearIndex:175` = elapsed start year | source-verified | **F08-03** |
| Ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `scoring.ts#scoreFarmRun` | source-verified | pass |

## Complete trace

- **Exposed:** two registry entries; schema admits varieties, replicates, duration and cash/owner-hour charges.
- **Reachable:** two registered varieties, 2–6 replicates, 1–3 year duration validated at creation; cash/owner hours charged.
- **Executed:** `run_strip_trial` → `createStripTrialRecord`; results derived deterministically per year and seed.
- **Effective:** persisted yearly differences produce mean/SE/80% CI **once prior years complete**; with `durationYears=1`, `startYearIndex=clock.yearIndex=0`, the only iteration has `0 <= 0` and is skipped, and `settleStripTrialRecord` requires `clock.yearIndex > 0`. No estimate exists during year 0 (F08-01).
- **Observable/recoverable:** `get_trial_results` returns the null-estimate shape (`confidence:'none'`); no `noticeEnablingTool` trial code names a next step (F08-03).
- **Settled/durable:** trial cost posts once; duplicate ids guarded; persisted result survives ticks.
- **Repeatable/economical:** a second trial works; using an estimate inside one season is impossible by the arithmetic above (F08-01).
- **Finding links:** F08-01, F08-03.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/strip-trials.ts#stripTrialAlerts`, `src/farmbench/engine/strip-trials.ts#stripTrialYearReady`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Historical stage analysis above is retained; no runtime probe was run.
