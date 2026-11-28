# Stage 6 — Experiments (strip trials)

**Verdict:** Partially functional. Trial records, replicates, durations, CIs and duplicate guards are implemented, but a 1-year trial produces no usable estimate inside the 365-day horizon and no alert publishes the pending result (F08-01, F08-03).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Trial public tools | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`run_strip_trial` :704, `get_trial_results` :899) | source-verified | pass |
| Record creation / validation | `src/farmbench/engine/strip-trials.ts#createStripTrialRecord:63`, `#STRIP_TRIAL_MIN_YEARS:30` (1yr min, 2–6 reps, 1–3yrs) | source-verified | pass |
| Yearly noisy results + CI | `strip-trials.ts#trialYearResult`, `#stripTrialEstimate:148` | source-verified | pass |
| Result usable in-season | `strip-trials.ts:154-174` skips every year with `clock.yearIndex <= yearIndex`; 1-year trial ⇒ `completedYears:0`, null mean/SE/CI | source-verified | **F08-01** |
| Actionable next-result alert | no trial source in `src/farmbench/engine/observe-alerts.ts`; `nextResultYearIndex` = already-elapsed start year (`strip-trials.ts:172`) | source-verified | **F08-03** |
| Ledger/NAV reconciliation | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | source-verified | pass |

## Complete trace

- **Exposed:** two registry entries; schema admits varieties, replicates, duration and cash/owner-hour charges.
- **Reachable:** two registered varieties, 2–6 replicates and 1–3 year duration validated at creation; cash/owner hours charged.
- **Executed:** `run_strip_trial` → `createStripTrialRecord`; results are derived deterministically per year and seed.
- **Effective:** persisted yearly `difference` values produce mean/SE/80% CI once prior years complete; **no estimate exists during year 0** (source-derived arithmetic: with `durationYears=1`, the only loop iteration has `yearIndex=startYearIndex=0`, and `clock.yearIndex=0 <= 0` always skips it).
- **Observable/recoverable:** `get_trial_results` returns the null-estimate shape with `confidence:'none'`; `noticeEnablingTool` (`observe-alerts.ts:2318`) has no trial code, so no next tool is named.
- **Settled/durable:** trial cost posts once; duplicate trial ids guarded; persisted result survives ticks.
- **Repeatable/economical:** second trial works; economic use of an estimate within one season is impossible by the arithmetic above (F08-01).
- **Finding links:** F08-01, F08-03.
