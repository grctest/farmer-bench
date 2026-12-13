# Stage 5 - Application gates and setbacks

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the setback, winter and prohibition rules gate a real spread from lagoon-derived manure and change field nutrient state?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `apply_manure` (`field_work`, phase `*`), order 19 (`src/farmbench/tools/registry/manure.ts:844`. |
| Schema | Description names `herd_id`, `field_id`, `manure_kg`, `application_method`, `hours_to_incorporation`, water-class/buffer, snow/frozen and variance, so those keys survive narrowing. |
| Setbacks | `manureSetbackCheck` with `MANURE_SETBACK_M` (water 30 m, well 30 m, house 90 m) and the calibrated 200/50/800 ft table; breach cuts efficacy and records `manure_runoff`. |
| Winter | `manureWinterSpreadAssessment` (liquid CFO > 500 AU, snow/frozen split) with a state-issued variance only; provisional Dec 21-Apr 1 ban otherwise; prohibited spread halves efficacy and records `manure_window` (`registry/manure.ts:479-535`). |
| Prohibitions | Frozen ground and heavy rain also halve efficacy and record violations (`:536-560`). |
| Real effect | Scaled nutrients into `applyNutrients`; gross record with explicit efficacy (`:645-700`). |
| Mass | Synchronous draw is the single debit; Night skips `storageDrawn` records (`manure-storage.ts:537-555`, `:715-723`). |
| Observation | `applicationRules` projection and warnings in the result. |
| Exact symbols | `manureSetbackCheck`, `manureWinterSpreadAssessment`, `manureVarianceActive`, `applyManure`. |

## Trace

1. Profile-derived nutrients, never caller values.
2. Gates run in order; each breach prices efficacy and compliance.
3. Scaled nutrients reach soil; mass is debited once.

## What holds

- Caller cannot forge nutrients or lift the winter variance.
- Gates change soil and create records.
- Free will with fines, never silent.

## Gaps

- Spreader capacity, labour and machinery cost are unmodelled (declared).

## Finding links

None beyond MNP-LAG-01 in stage 1.
