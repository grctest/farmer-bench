# Stage 4 — Best and worst use

Goal: good and bad use differ observably.

## Evidence matrix

| Behaviour | Symbol (file:line) | Evidence |
|---|---|---|
| Out-of-window refusal (flowering/grain_fill/mature) | `soil-amendments.ts:102-111`, `:235-237` | source-verified |
| Over-application penalty | `soil-amendments.ts:215-218`, `:263-275` | source-verified |
| Combined uptake cap 1.2 | `soil-amendments.ts:73-74`, `:488-490` | source-verified |
| Mycorrhizal × seed treatment | 1.12 × 1.05 = 1.176 < 1.2 (arithmetic) | source-derived |
| Expiry alert (30 d) | `soil-amendments.ts:378-379`, `:418-426` | source-verified |
| Stage-aware benefit? | none: effect is a flat multiplier while active (`soil-amendments.ts:478-491`) | source-verified |

## Trace

Best use: apply early enough that the 60/120-day window overlaps the crop's nutrient-demand peak, without stacking past the cap. Worst use: applying in a reproductive stage is refused; applying too early lets the window expire before peak demand; a third same-id stack costs extra with no gain.

## Assessment

Timing and stacking penalties exist, but the short windows are not matched to crop demand and no burn/leaching penalty is modelled. Stage verdict: **partially functional** (**BI-03, BI-04**).
