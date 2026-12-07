# Findings and fixes

Setup: seed 42, current ruleset, "standard diversified farm", 365 days, runtime not re-probed.

## F08-01 (High) — Short strip trials can never yield a usable decision
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/strip-trials.ts#stripTrialEstimate` (`:226-231`), `#stripTrialVarietyDecision` (`:251-257`), `#STRIP_TRIAL_MIN_YEARS` (`:33`).
- Why: Confidence is `high` only when `results.length >= 3` and the standard error is small. A trial's `durationYears` may be 1, 2 or 3, so a 1-year trial (1 result → `low`) and a 2-year trial (2 results → `moderate`) can never satisfy `stripTrialVarietyDecision`'s `confidence === 'high'` guard. Only 3-year trials can ever produce `recommendedVarietyId`. Additionally `nextResultYearIndex` is `startYearIndex + results.length` (`:196`, `:222-225`), which is off by one for an empty 1-year trial (it reports next year instead of the current season).
- Exact fix: Allow a decision from a completed trial at lower confidence (e.g. accept `moderate` when `durationYears === results.length` and the 80% interval excludes 0), or raise `STRIP_TRIAL_MIN_YEARS` to 3 and document it. Compute `nextResultYearIndex` as `startYearIndex + results.length` only when `results.length < durationYears`, else null, and for zero results use `startYearIndex`.
- Positive regression: a completed 1-year trial with a clear variety difference produces a decision (or is rejected at creation if 1 year is unsupported).
- Negative regression: a 1-year trial with overlapping confidence intervals still returns no recommendation.

## F08-02 (Medium) — Noise reduction is advisory, not priced
- Evidence class: source-verified (usage trace).
- File/symbol: `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (`:185`), `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier` (`:158`), consumers at `engine/observe.ts:3036`, `tools/registry/info-economy.ts:642,946`, `engine/sensor-irrigation.ts:187`.
- Why: Noise multipliers are consumed by observation and advice surfaces only. No crop-settlement or sale path uses them, so paying for lower noise improves information quality but has no settled yield or revenue effect. The economic value of information is therefore unproven.
- Exact fix: Either feed the reduced estimation error into a decision-quality term that affects yield (e.g. VRA accuracy), or document explicitly that sensors only improve observations and remove "value of information" claims. Add a test asserting the intended coupling.
- Positive regression: with a sensor installed, the same decision yields a measurably better outcome than without.
- Negative regression: without a sensor, advice noise stays at the base multiplier.

## F08-L2 (Low) — Duplicate exported name `sprayDriftDecision`
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` (`:43`) and `src/farmbench/engine/community.ts#sprayDriftDecision` (`:787`).
- Why: Two different functions with the same name in different modules invite an accidental wrong import.
- Exact fix: Rename the community helper (e.g. `communitySprayDriftDecision`) or the constraint helper.
- Positive regression: each call site imports the intended function.
- Negative regression: no call site changes behavior after the rename.
