# Stage 4 — Decision reach

## Scope

The noisy yield view changes a real decision such as a strip-trial read, a harvest-location choice or a variety comparison, not just a stored accuracy field.

## Gate result

| Gate | Result | Basis (evidence class) |
|---|---|---|
| Exposed | **PASS** | `run_strip_trial` (`info-economy.ts:944-1134`), `get_trial_results` (`:1140-1174`), `scout_field` (`field-work.ts:708`), `scout_field_visit` (`info-economy.ts:709`) are all provider-visible, phase `*`, domain `observe`/`field_work` (`source-verified`). |
| Reachable | **PASS** | All four accept calls with no hidden prerequisite. `run_strip_trial` requires a field, two registered varieties, 2–6 replicates, 1–3 years, cash and owner hours (`info-economy.ts:951-1107`); `scout_field_visit` requires cash and owner hours (`:743-758`) (`source-verified`). |
| Executed | **PASS** | `run_strip_trial` captures the field's sensor noise at setup and stores it on the trial (`info-economy.ts:1061-1084`); Night settles each year and persists the pooled estimate and high-confidence variety recommendation (`strip-trials.ts:329-395`; `finance-system.ts:187`) (`source-verified`). |
| Effective | **PASS (via strip trials; PARTIAL overall)** | The monitor narrows the 80% CI by ~40% (plot error 0.08 → 0.048; `standardError ∝ plotError`) and can move `stripTrialVarietyDecision` from `confidence: 'moderate'` to `'high'`, which is the gate for a persisted `recommendedVarietyId` (`strip-trials.ts:249-275`, `:337-352`) (`source-derived`). Pest/weed/stand scouting precision also changes; threshold decisions consume the published values (`scouting.ts`). No harvest-location or per-pass yield decision exists (YM-01) (`source-verified`). |
| Observable / recoverable | **PASS** | `get_trial_results` returns per-year results, pooled `annualMeanDifference`, `standardError`, `confidence80`, `confidence` and `nextResultYearIndex`; `get_info_network` and `infoValueToolEntries` expose trial progress and estimates (`info-economy.ts:144-170`; `info-value.ts:134-160`) (`source-verified`). |
| Settled / durable | **PASS** | `settleStripTrialsNight` writes `settledResults` and mirrors `StripTrialState` (`status`, `resultYieldPerAcre`, `resultError`, `varietyId`); `assertStripTrials` bounds it (`strip-trials.ts:329-395`; `invariants-sensing-marketing-water.ts:214-240`) (`source-verified`). |
| Repeatable / economical | **PARTIAL** | A trial per field/crop/year is repeatable and the noise multiplier persists for the trial's life. Economic return of the 42,000¢ + 2 h monitor is not quantified without a probe; it should be compared against the value of reaching a high-confidence variety decision one or more seasons sooner (`source-derived`, not probed). |

## End-to-end trace

| Step | Detail | Symbol / location | Evidence |
|---|---|---|---|
| Public tool + schema | `run_strip_trial` inputs `fieldId`, `varietyA`, `varietyB`, `replicates`/`reps`, `durationYears`/`years`, `stripAcres`; `get_trial_results` input `trialId`/`fieldId` | `info-economy.ts:944-1134`, `:1140-1174`; fallback schema | source-verified |
| Availability | No predicate; `phase: '*'`; domain `observe` | `registry.ts:1092-1150` | source-verified |
| Validation / normalization | Variety registration, replicate/duration bounds, cash, owner hours; `context.seed` injected | `info-economy.ts:955-1107` | source-verified |
| Handler | noise = clamp(0.15, `sensorNoiseMultiplier(info.sensors, ['field_sensor'], field.id, current)` × `subscriptionNoiseMultiplier(agronomy)`) | `info-economy.ts:1061-1072` | source-verified |
| Engine mutation | `createStripTrialRecord` stores `noiseMultiplier`; `trialYearResult` draws per-plot noise scaled by it; `stripTrialVarietyDecision` gates on high confidence; Night persists | `strip-trials.ts:95-128`, `:441-532`, `:249-275`, `:329-395` | source-verified |
| Scheduler / Night | `settleStripTrialsNight` called in Night (`finance-system.ts:187`) | `strip-trials.ts:329-395` | source-verified |
| Persisted state | `infoNetwork.stripTrials[]` (rich) and `state.stripTrials[]` (public seam) | `info-economy.ts:1115-1126`; `info-state.ts:...` | source-verified |
| Observation / alert | `get_trial_results`; `get_info_network.stripTrials`; `infoValueToolEntries` trial estimates | `info-economy.ts:1148-1172`, `:159-170`; `info-value.ts:144-160` | source-verified |
| Ledger / NAV | Setup cost `stripTrialCostCents(acres, reps)` via `payCash`; no sensor-specific ledger entry | `strip-trials.ts:53-72`; `info-economy.ts:1108-1114` | source-verified |

## Evidence matrix

| Claim | Decision changed | Class | Source |
|---|---|---|---|
| Monitor halves-ish trial noise → narrower CI | variety choice (`stripTrialVarietyDecision` high-confidence gate) | source-derived | `strip-trials.ts:465`, `:249-275` |
| Monitor tightens pest scouting | spray threshold (`scout_field` economic threshold) | source-verified | `field-work.ts:857-...` |
| Monitor tightens `stand` visit | stand/quality observation | source-verified | `info-economy.ts:762-766`; `scouting.ts:182-190` |
| No per-pass yield or harvest-location decision exists | — | source-verified | `crop-completion-harvest.ts` has no sensor import |
| 80% CI half-width scales linearly with `noiseMultiplier` | — | source-derived | `standardError` from σ ∝ plotError; `confidence80 = ±1.2816 SE` |

## Findings in this stage

- **YM-01 (High):** the "per-pass yield" decision input is missing; only the strip-trial / scouting paths are consequential.
- **YM-02 (Medium):** a yield monitor does not tighten a `moisture` scout visit.

## Stage verdict

**Partially functional (source-verified).** The strip-trial variety decision is real and the monitor's 0.6 multiplier narrows its confidence band; the advertised per-pass yield decision is absent.
