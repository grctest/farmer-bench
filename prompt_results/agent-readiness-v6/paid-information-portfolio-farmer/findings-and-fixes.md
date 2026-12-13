# Findings and fixes - paid-information-portfolio farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days. Runtime not re-probed; findings source-verified.

Counts: Critical 0, High 0, Medium 1, Low 1.

## INF-01 (Medium) - Information fidelity has no engine-settled payoff, and the trial recommendation is a dead-end readout

- Evidence class: source-verified.
- Where: `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`, `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier`, `src/farmbench/engine/info-network.ts#adviceQualityMultiplier`; consumers `src/farmbench/tools/registry/info-economy.ts` (scouting/trial noise), `src/farmbench/tools/registry/info-advice.ts` (advice noise), `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/strip-trials.ts#stripTrialVarietyDecision` (consumed only in `settleStripTrialsNight`); `src/farmbench/tools/registry-work-order-planting.ts` (plant reads only caller `varietyId`).
- Why: purchases genuinely tighten scouting/advice/trial noise and those observations are disclosed, but nothing converts fidelity into a state-priced sale-timing or input decision. The trial recommendation is persisted (`recommendedVarietyId`, public `varietyId`) yet no handler consumes it; planting applies whatever variety the caller names. The information edge is therefore decision support whose payoff depends entirely on the agent, with no value-of-information settlement or reconciliation.
- Fix: let the completed trial recommendation feed the planting decision (for example a `useTrialRecommendation: true` plant argument that resolves `varietyId` from the high-confidence trial for that field/crop, or a scheduler advisory that binds it), and expose a value-of-information readout that compares realised outcome under recommended versus baseline variety so the spend reconciles.
- Positive regression: after a high-confidence trial, planting with `useTrialRecommendation` selects the recommended variety and the harvested yield reflects its `yieldPotentialFactor`.
- Negative regression: with no completed high-confidence trial, the argument is refused with an enabling tool and the caller's explicit variety still plants normally.

## INF-02 (Low) - Identical strip trials can be started repeatedly

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/info-economy.ts` `run_strip_trial` handler (no duplicate guard; id is `TRIAL-<year>-<day>-<n>`).
- Why: a second trial with the same field, crop and variety pair is accepted as a fresh paid trial. The true response is the same variety difference, so the agent can buy extra draws of one comparison and pool them, subject only to cash, owner hours and `MAX_STRIP_TRIALS`. The prompt's repeatability gate expects a trial not to be replayed for a second conclusion.
- Fix: refuse a new trial when a running or completed trial with the same field/crop/variety pair exists, unless the prior one is explicitly abandoned; return the existing trial id as the enabling record.
- Positive regression: a duplicate request returns `ALREADY_RUNNING` and charges nothing.
- Negative regression: a trial comparing a different variety pair still starts.

## Prior F110 items

- Single registry view, catalog-priced state-bound purchases, centralized fidelity and Night trial settlement are present and not re-reported.
- F110-01 is re-derived as INF-01.
