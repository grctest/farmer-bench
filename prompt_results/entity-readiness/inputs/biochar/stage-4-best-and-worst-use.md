# Stage 4 — Best and worst use

Goal: good and bad use produce different, observable outcomes (benefit in-window; waste/burn/penalty out-of-window or over-applied).

## Evidence matrix

| Behaviour | Symbol (file:line) | Evidence |
|---|---|---|
| Out-of-window stages (flowering, grain_fill, mature) | `soil-amendments.ts:102-111` | source-verified |
| Out-of-window refusal | `soil-amendments.ts:235-237` `OUT_OF_WINDOW` | source-verified |
| Over-application penalty (third active same id) | `soil-amendments.ts:215-218`, `:263-275`; 900¢/acre | source-verified |
| Penalty persisted on record | `soil-amendments.ts:316`, `:371-373` | source-verified |
| Penalty surfaced as alert | `soil-amendments.ts:406-417` | source-verified |
| Uptake capped | `soil-amendments.ts:73-74` `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2`; `:488-490` | source-verified |
| Stack bound | `MAX_ACTIVE_AMENDMENTS_PER_ID = 2` (`:218`) | source-verified |
| Expiry window alert | `soil-amendments.ts:378-379`, `:418-426` (30 days) | source-verified |
| No caller rate / no burn from over-rate | `soil-amendments.ts:221-231` signature has no rate argument | source-verified |

## Trace

- Best use: apply once in a non-reproductive stage on a nutrient-limited field; uptake 1.07 and water 0.12 enter the agronomy quality product while active.
- Worst use: applying during flowering/grain-fill/mature is refused. Applying a third concurrent biochar record is accepted but charges 900¢/acre extra, and adds no uptake past the 1.2 cap.
- There is no dose/rate argument, so "wrong rate" cannot occur; the only waste lever is stacking.

## Assessment

Good vs bad timing and stacking do differ and are observable. The penalties are economic (cash + alert), not modelled burn/leaching. Stage verdict: **partially functional** (window + stack penalty; no rate/leaching penalty). See BC-06.
