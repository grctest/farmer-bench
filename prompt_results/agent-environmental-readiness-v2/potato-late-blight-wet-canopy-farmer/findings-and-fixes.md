# Potato late-blight wet-canopy farmer - findings and fixes

Ranked Critical / High / Medium / Low. Every finding is **source-verified** against current `src/farmbench`; runtime was not re-probed (fixed setup for any future probe: `--seed 1`, current ruleset, "standard diversified farm", 365 days).

Severity meaning: **Critical** = the loop cannot run or is unwinnable; **High** = the core lens mechanic is materially wrong or unreachable; **Medium** = partial, misleading or uncalibrated seam; **Low** = cosmetic, advisory or robustness.

## Summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 0 | - |
| Medium | 4 | PB-1, PB-2, PB-3, PB-8 |
| Low | 4 | PB-4, PB-5, PB-6, PB-7 |

Prior-audit items re-checked and **resolved** in current source (not re-reported): the pressure helper has live quality and settlement consumers (`src/farmbench/engine/agronomy.ts:1542`, `1709`; `src/farmbench/engine/crop-completion-harvest.ts:993`), and the cure forecast/observation is exposed (`src/farmbench/engine/observe-views.ts:2875-2925`). The prompt's remaining caveat is re-confirmed: spray and variety never change the persisted blight pressure (PB-1), and no paired lens exists (PB-8).

## Medium

### PB-1 - Spray and resistant variety never change persisted blight pressure or the dedicated quality multiplier

- Evidence class: source-verified.
- Location: `src/farmbench/engine/crop-quality.ts:63-102` (`potatoBlightPressure`), `106-109` (`potatoBlightQuality`); `src/farmbench/engine/agronomy.ts:1511-1522`, `1542`, `1709`; `src/farmbench/engine/crop-completion.ts:1313-1355`; `src/farmbench/engine/crop-completion-harvest.ts:981-1005`.
- Why: the persisted pressure is a pure function of weather, stage and history, and the quality multiplier is applied unconditionally. Fungicide acts only through the separate pest-profile channel and the harvest timing adjustment; variety `diseaseResistance` only scales generic pest sensitivity at planting (`src/farmbench/engine/crop-completion.ts:1057-1063`), and no potato trait carries blight resistance. An agent cannot lower the blight state that drives in-season quality, cure grade and storability.
- Exact fix: thread recent fungicide control and variety blight resistance into `potatoBlightPressure` (e.g. multiply by `1 - 0.4 * fungicideRecent - 0.3 * varietyResistance`), or apply the same factors in `potatoBlightQuality`; keep the harvest timing adjustment as the second gate.
- Positive regression: same seed, a sprayed/resistant potato field settles a strictly lower persisted `blightPressure` and a higher cure grade than an untreated field.
- Negative regression: an unsprayed, non-resistant field's pressure and grade are bit-identical to today.

### PB-2 - Blight pressure ignores canopy wetness and humidity, and has no accumulation

- Evidence class: source-verified.
- Location: `src/farmbench/engine/crop-quality.ts:73-98`; `src/farmbench/engine/agronomy.ts:1511-1522` (call before `cropWeatherStress`, `1582-1644`), `1542` (overwrite).
- Why: moisture is only `min(1, precipMm/4)`; a humid fog day with zero rain scores zero, and a week of wet days does not build beyond the current day's score because the value is overwritten each Night. Leaf wetness is already computed in the same tick and discarded for blight.
- Exact fix: reorder the blight computation after `cropWeatherStress`, add `leafWetnessHours` (and optionally `relativeHumidityPct`) to the input, use `moisture = max(min(1, precipMm/4), min(1, leafWetnessHours/12))`, and carry a bounded multi-day accumulator (e.g. `pressure = clamp(0.8 * prior + 0.2 * today, 0, 1)` persisted in `FieldCropQualityState`).
- Positive regression: a foggy, rainless, mild day raises pressure; five consecutive wet days settle a higher pressure than the first day alone.
- Negative regression: a dry, windy day still settles zero pressure and the 0..1 invariant holds.

### PB-3 - Potato outlet grade matrix is advisory only, never enforced

- Evidence class: source-verified.
- Location: `src/farmbench/engine/crop-quality.ts:2358-2384` (`POTATO_GRADE_OUTLET_ROWS`, `potatoOutletGradeDecision`), `2404-2481` (`cropQualitySaleOverlay`, `advisoryOnly: true`); `src/farmbench/tools/registry/markets-specialty.ts:1606-1617`; `src/farmbench/engine/market-sale-paths.ts:474-715`.
- Why: the matrix says a `sample` lot is refused at `processor` and discounted at `food_hub`/`direct_csa`, and `US No. 2` is discounted at `processor`, but the only consumers are advisory fields. The actual settlement path applies the generic grade discount (sample 0.15) and pays at every outlet.
- Exact fix: resolve `potatoOutletGradeDecision` inside the specialty settlement ticket for the named outlets and refuse (`zeroPayable`) or apply the row discount before `postSpecialtySettlement`; if advisory is intended, label it in the tool description and remove the word "refuse" from the matrix contract.
- Positive regression: a `sample` potato sold to `processor` is refused or rerouted with an enabling outlet, and `US No. 2` at `processor` pays less than `US No. 1`.
- Negative regression: `US No. 1` at all three outlets and all non-potato specialty settlements are unchanged.

### PB-8 - No counterfactual lens exists for potato blight

- Evidence class: committed-artifact.
- Location: `src/farmbench/runner/lifecycle-drivers-environmental.ts:774-1522` (`COUNTERFACTUAL_SPECS` has no potato or blight entry); `docs/reference/scripted-year-baseline.json` publishes no such row.
- Why: the profit stage ("does a fixed-seed counterfactual show the protected field earns more?") cannot be evaluated with committed evidence - there is no protected-vs-unprotected potato comparison anywhere in the lens set.
- Exact fix: add a paired lens that patches `field.cropQuality.blightPressure` (or runs a sprayed vs unsprayed season) and commit its NAV/cash delta.
- Positive regression: the persona id resolves to a lens with a non-zero delta and the protected arm ahead.
- Negative regression: unrelated lens hashes are unchanged.

## Low

### PB-4 - `diseaseWindowSprayValue` (resistant variety x spray window) has no caller

- Evidence class: source-verified.
- Location: `src/farmbench/engine/crop-interventions.ts:500-534`.
- Why: it is the only helper that prices a resistant variety halving pressure inside a spray window, but nothing in `src` calls it, so the resistant-variety economics are unpublished and unexercised.
- Exact fix: consume it in `potatoBlightTimingAdjustment` (or in the harvest disease branch) instead of a second scheme, or delete it and document the variety path.
- Positive regression: a resistant-variety potato harvest shows a measurably smaller disease value loss than a susceptible one.
- Negative regression: deleting it leaves every settlement bit-identical.

### PB-5 - `PotatoCureOutcome.storageLossPctPer30Days` is computed but never consumed

- Evidence class: source-verified.
- Location: `src/farmbench/engine/crop-quality.ts:132`, `177`, `198`.
- Why: the field is returned and stored in no consumer; the Night decay path derives loss from `storability` instead, so two representations of the same idea exist and can drift.
- Exact fix: feed it into the storage quality record (and read it in `advanceStoredCropQuality`) or remove it from the interface.
- Positive regression: the lot's projected 30-day loss equals `(1 - storability) * 30` in a status read.
- Negative regression: removing it changes no settlement and no persisted state.

### PB-6 - Rotation term ignores years since the prior potato season

- Evidence class: source-verified.
- Location: `src/farmbench/engine/crop-quality.ts:93-96`; `src/farmbench/engine/agronomy.ts:1519-1521`; contrast `src/farmbench/engine/crop-quality.ts:1685-1712` (`rotationPathogenPressure`).
- Why: any potato record in the retained history adds 0.08 (cap 0.25), so potato four seasons ago weighs the same as last season, and the term saturates at three records. The rotation-pathogen model elsewhere uses years-since and the published interval, so the two rotation models disagree.
- Exact fix: weight by years since the most recent potato season (e.g. `0.12 / yearsSince`) or reuse `diseaseIntervalInoculum` for the rotation term.
- Positive regression: potato after one fallow year scores higher pressure than potato after three.
- Negative regression: a field with no potato history still gets a zero rotation term.

### PB-7 - Harvest reads blight pressure persisted at the last Night tick, with a quality fallback

- Evidence class: source-verified.
- Location: `src/farmbench/engine/crop-quality.ts:913-930`; `src/farmbench/engine/agronomy.ts:1542`.
- Why: pressure is written only on Night ticks; a same-day harvest before Night uses the previous night's value, and if no record exists the overlay substitutes `1 - cumulativeQuality`, which can mask blight. The harvest report does not say which source was used.
- Exact fix: recompute `potatoBlightPressure` at harvest from the current stand/weather (shared helper with the tick) and expose the source (`persisted` vs `recomputed` vs `fallback`) in the harvest report.
- Positive regression: a morning harvest after a wet dawn uses the current pressure and the report names its source.
- Negative regression: Night-settled harvests produce the same grade/value as today.
