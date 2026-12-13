# Stage 4 — Decision reach

The monitor changes one real decision: it narrows strip-trial plot error, which feeds the pooled
estimate, the 80% interval and the Night-computed variety recommendation. It does not reach any
harvest-location or per-pass yield decision, because no such sensor-consuming path exists.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Trial stores the band | `run_strip_trial` `info-economy.ts:946-971` | source-verified |
| Band scales plot error | `trialYearResult` `strip-trials.ts:464` (`0.08 * noiseMultiplier`) | source-verified |
| Pooled statistics | `stripTrialEstimate` `strip-trials.ts:200-232` | source-verified |
| Confidence gate | `stripTrialVarietyDecision` requires `confidence === 'high'` and an interval excluding 0 (`strip-trials.ts:248-266`) | source-verified |
| Night decision write | `settleStripTrialsNight` stores `recommendedVarietyId` and `decisionAnnualMeanDifference` (`strip-trials.ts:328-380`) | source-verified |
| Public read | `get_trial_results`/`get_strip_trials` (`info-economy.ts:1025-1059`; `info-value.ts:57-65`) | source-verified |
| Scouting reach | monitor kind `field_sensor` counts for pest/weed/stand in `scout_field_visit` and field pest advice (`info-economy.ts:646-655`, `field-work.ts:841-855`) | source-verified |
| Harvest reach | none: harvest modules (`harvest.ts`, `harvest-summary.ts`, `crop-completion-harvest.ts`) contain no sensor reads | source-verified |

## Trace

- Public action: `run_strip_trial`, then `get_trial_results` after year-end settlement.
- Handler: `info-economy.ts:838-1059`.
- Engine mutation: trial record, then Night writes settled results and recommendation.
- Scheduler/Night: `settleStripTrialsNight` (`strip-trials.ts:328-380`).
- Persisted state: `info.stripTrials` and mirrored `state.stripTrials`.
- Observation: estimate with `confidence80`, confidence band, recommended variety.
- Ledger/NAV: trial cost/owner hours; monitor purchase (stage 5).
- Evidence: source-verified structural reach; no runtime probe.

## Findings

- **YM-01 (High, shared with stage 3):** the advertised per-pass yield observation and any
  harvest-location choice do not exist; only the generic trial/scouting path reacts to the monitor.
- **YM-02 (Medium, shared with stage 3):** the moisture-focus path is inconsistent, so the monitor's
  moisture reach depends on the tool.

## Verdict

**Partially functional.** One real decision path (variety comparison from strip trials) works; the
yield-observation decision paths are absent.
