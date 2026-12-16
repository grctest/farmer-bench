# Stage 1 — Identity and scheduling (irrigation window)

Verdict: **Fully functional** [source-verified].

- `IRRIGATION_STAGE_WEIGHTS` publishes corn flowering 1.5 and grain fill 1.25 versus planted/emergence 0.7; `irrigationStageWeight` and `irrigationWindowAdvice` expose the current weight, peak-window flag and named peak stages through `get_water_status`.
- Source tariff is visible before committing water.
- Trace: `water-rights.ts:834-905`.
