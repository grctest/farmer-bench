# Stage 5 - Application gates and setbacks

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the setbacks, winter assessment and prohibition rules gate a real spread and change field nutrient state?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `apply_manure` (`field_work`, `*`), order 19 (`src/farmbench/tools/registry/manure.ts:844`). |
| Schema | Description names herd/field/kg/method/incorporation/water-class/snow/frozen/variance keys, so narrowing keeps them. |
| Setbacks | `manureSetbackCheck`, `MANURE_SETBACK_M` water 30 m, well 30 m, house 90 m; 200/50/800 ft calibrated table; breach cuts efficacy and records `manure_runoff`. |
| Winter | `manureWinterSpreadAssessment` for liquid CFO manure above 500 AU; a state-issued variance only; provisional Dec 21-Apr 1 ban otherwise; half efficacy and `manure_window` (`registry/manure.ts:479-535`). |
| Prohibitions | Frozen ground and heavy rain halve efficacy and record violations (`:536-560`). |
| Real effect | Scaled nutrients into `applyNutrients`, gross record with explicit efficacy (`:645-700`). |
| Mass | Synchronous draw once; Night skips `storageDrawn` (`manure-storage.ts:537-555`, `:715-723`). |
| Observation | `applicationRules` projection and warnings. |
| Exact symbols | `manureSetbackCheck`, `manureWinterSpreadAssessment`, `manureVarianceActive`, `applyManure`. |

## Trace

1. Profile-derived nutrients, never caller N/P/K.
2. Gates price efficacy and compliance in order.
3. Scaled nutrients reach soil; mass is debited once.

## What holds

- No caller-forged nutrients or variance.
- Gates change soil and create records.
- Free will with fines.

## Gaps

- Spreader capacity, labour and machinery cost are unmodelled (declared).

## Finding links

None beyond MNP-STK-01 in stage 1.
