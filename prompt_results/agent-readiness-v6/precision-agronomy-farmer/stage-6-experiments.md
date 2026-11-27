# Stage 6 — Experiments

Verdict: **Partially functional** (trials are bounded and wired; estimates never arrive inside one season).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `run_strip_trial`, `get_trial_results`, `get_strip_trials` — one entry each (source-verified) |
| Reachable | Pass | Two registered varieties enforced (`info-economy.ts:738-757`), 2–6 replicates, 1–3 years, cash/owner hours (source-verified) |
| Executed | Pass | `createStripTrialRecord` (`strip-trials.ts:63`) persists a bounded record; handler posts cost (source-verified) |
| Effective | Fail (horizon) | `stripTrialEstimate` (`:148`) skips a year when `clock.yearIndex <= yearIndex`; year-0 trial in a 365-day run returns 0 completed years, null mean/SE/CI (source-verified) |
| Observable/recoverable | Fail | No strip-trial alert in `observe-alerts.ts`; `nextResultYearIndex` is the start year when no results exist (source-verified) |
| Settled/durable | Pass | Trial records persist with unique id `TRIAL-<year>-<day>-<n>` (source-verified) |
| Repeatable/economical | Not verifiable | No estimate usable for a later decision inside the horizon |

## Trace

`STRIP_TRIAL_MIN_YEARS = 1`, `MAX = 3`, replicates 2–6 (`strip-trials.ts:25-32`); `createStripTrialRecord` enforces these plus two distinct registered varieties from the catalog selection helper. `stripTrialEstimate` returns seeded yearly differences, a pooled mean, standard error and an 80% confidence interval once `clock.yearIndex > yearIndex`, with confidence `high` only at 3 years and low SE. Because the published horizon is one 365-day year (`clock.yearIndex` stays 0), a trial started in that year never produces a completed-year result. Finding **F08-01 (High)** and **F08-03 (Low)** are recorded in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was run.
