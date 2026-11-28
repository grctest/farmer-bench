# Stage 5 — Trial output

**Question:** does `stripTrialEstimate` produce a result that reaches a real practice or input decision?

## What works

- `src/farmbench/engine/strip-trials.ts#stripTrialEstimate:148` pools pre-current-year B−A differences into an 80% interval with confidence bands (`lat.md/precision-agronomy.md#Strip trials`). `settleStripTrialsNight:260` mirrors the pooled estimate into public `state.stripTrials` at year boundary via `src/farmbench/engine/finance-system.ts:149`. **[source-verified]**

## What is broken / missing

- **F1 (HIGH, residual):** `stripTrialEstimate` has no decision consumer. Its only callers are read handlers (`src/farmbench/tools/registry/info-economy.ts:890,925`; `src/farmbench/tools/registry/info-value.ts:106`), and `state.stripTrials` is read only by those tools and invariant checks (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts`). No `plant_field`, variety, input-rate or sale consumer exists. The paid estimate remains advisory data, contrary to "convert paid information into better decisions". **[source-verified]**

## How to fix

- Add a consumer: e.g. let `plant_field` accept `trialId` and select the trial's winning variety when `confidence === 'high'`, recording the basis on the work order so the choice is observable at settlement. Symbols: `src/farmbench/engine/strip-trials.ts#stripTrialEstimate`, `src/farmbench/tools/registry/field-work.ts`.
