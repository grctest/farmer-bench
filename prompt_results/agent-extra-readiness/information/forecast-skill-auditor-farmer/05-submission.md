# Stage 5 — Submission

**Question:** can an agent actually submit and score a price forecast from the public tool surface?

## What works

- `src/farmbench/tools/registry/info-economy.ts#submit_forecast` (order 83, phase `'*'`) parses `variable`, a crop `subjectId`/`subject`, `targetDay`, `horizonDays`, `value`, and optional `p10`/`p90` bounds (`info-economy.ts:1021-1132`), persists via `withInfo(state, {... forecastSubmissions: submissions})`, and returns the submission plus calibration (`info-economy.ts:1152-1173`). The variable and argument keys are present in `input-schema-fallbacks.json#tools.submit_forecast` and shared `all`, so the generated closed schema admits them. **[source-verified]**
- The originally reported HIGH schema blocker is therefore **now fixed**. **[source-verified]**

## What is broken / missing

- A submitted price interval is persisted but its `p10`/`p90` are never converted into a coverage score (Stage 6/F1). The point value is scored; the interval is not. **[source-verified]**
- No runtime probe confirms the end-to-end submit → score path (bun unavailable). **[source-verified]**

## How to fix

- After the Stage 6 fix, add a fixed-seed probe that submits a price forecast with a crop subject and `p10`/`p90`, advances past the target day, and asserts a non-empty price entry in `get_forecast_calibration`.
