# Stage 5 - Application gates and setbacks

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do `manureSetbackCheck`, the winter-spread assessment and the prohibition rules gate a real spread and change field nutrient state, not just a report?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `apply_manure` (`field_work`, phase `*`), order 19 (`src/farmbench/tools/registry/manure.ts:844-855`). |
| Description-declared schema | The description names `herd_id`, `field_id`, `manure_kg`, `application_method`, `hours_to_incorporation`, water class/buffer, snow/ground-frozen and variance, so the narrowed fallback keeps those keys. |
| Handler | `applyManure` (`registry/manure.ts` around `:470-830`). |
| Setbacks | `manureSetbackCheck` with `MANURE_SETBACK_M` (water 30 m, well 30 m, house 90 m) and the calibrated feet table (200 ft watercourse, 50 ft incorporated/vegetated buffer, 800 ft Outstanding Iowa Waters) (`src/farmbench/engine/manure-application.ts`); breach cuts efficacy and records a `manure_runoff` violation.
| Winter | `manureWinterSpreadAssessment` (snow-covered vs frozen-ground split for liquid CFO manure above 500 AU) with an emergency DNR variance accepted only from state (`manureVarianceActive`); otherwise the provisional Dec 21-Apr 1 ban; a prohibited spread halves efficacy and records a `manure_window` violation (`registry/manure.ts:479-535`).
| Prohibition | Frozen ground and heavy-rain checks also halve efficacy and record violations (`:536-560`).
| Real effect | `scaleNutrientsByEfficacy` into `applyNutrients`; gross nutrients are persisted with the explicit efficacy factor in a `DrawnApplicationRecord` (`:645-700`).
| Mass | The synchronous draw (`removeManureFromPool` + `drawManureFromStorage`) is the single mass debit; the Night pass skips records with `storageDrawn: true` (`manure-storage.ts:537-555`, `:715-723`).
| Observation / data | `applicationRules` projection (setbacks, winter windows, plan requirement, nutrient effects) and warnings in the result (`registry/manure.ts:820-840`).
| Exact symbols | `manureSetbackCheck`, `manureWinterSpreadAssessment`, `manureVarianceActive`, `applyManure`. |

## Trace

1. `apply_manure` resolves the herd species profile and computes nutrients from the published bands, never from caller-supplied N/P/K.
2. It runs incorporation, setback, winter, frozen and rain gates; each breach reduces efficacy and records a violation for the inspection lottery.
3. Scaled nutrients reach soil; gross values plus the efficacy factor are recorded.
4. Stored mass is drawn once; the Night reconciliation skips the same record.

## What holds

- Caller cannot forge nutrient values or lift a winter variance.
- Gates change the field's nutrient state and create compliance records.
- Mass is debited exactly once.
- Free will with fines: an unsafe application is allowed at reduced efficacy, never silently.

## Gaps

- Spreader capacity, labour and machinery cost are explicitly not modelled (`apply_manure` description), so "insufficient spreader capacity" has no gate. Declared limitation, Low.
- Applying digestate is a different tool that bypasses these gates; out of scope for the pit (covered in the digester audit).

## Finding links

None beyond the shared schema finding in stage 1.
