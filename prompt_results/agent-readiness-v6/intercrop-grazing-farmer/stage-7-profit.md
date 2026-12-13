# Stage 7 - Profit

Goal: reconcile companion seed, grazing labor, feed value, manure/nutrient return, competition, termination timing, yield and NAV; repeat plant-graze-terminate cycles and cross a year boundary. Technical support and economic viability are separate.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365-day horizon. No probe run: runtime not re-probed, no seed-level profit claimed.

## Evidence matrix (technical support)

| Effect | Settlement symbol | Result | Class |
|---|---|---|---|
| Companion seed | `plantIntercrop` -> `pay(seed)` (`src/farmbench/engine/intercropping.ts:168-196`) | cash out 1,900-4,600c/ac | source-verified |
| Grazing labour | `pay(labor)` at 0.4c per consumed kg/ha (`:341-344`, `:409-415`) | small cash out | source-verified |
| Feed value | `feedReserveValueCents` at 30c/kg (`:395-408`) | NAV asset, consumed as feed | source-verified |
| Manure/nutrient return | N applied at 2% of manure (`:382-387`) | soil N up | source-verified |
| Competition | `intercropFactor` 0.6-0.97 for 60 days (`:496-514`) | cash-crop quality drag | source-verified |
| Termination | profile N credit + 0.6x residue (`:463-480`) | nutrient/residue return | source-verified |
| Yield | `src/farmbench/engine/yield.ts#yieldPotential` and harvest settlement | production | source-verified |
| NAV | `src/farmbench/engine/scoring.ts#computeNav` (feed reserve included) | asset marks | source-verified |
| Year boundary | absolute-day ordinals for age/rest/termination (`:455-462`, `:275-291`) | survives rollover | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | field/herd shapes validated | source-verified |

## Repeat cycle

Plant -> graze (21-day rest, 8 records) -> terminate -> replant is repeatable within a year and across the year boundary because ages and rest use absolute ordinals. No runtime evidence proves a second full cycle completes without a harness fault; **not re-probed**.

## Economic viability

Source-derived: seed 1,900-4,600c/ac, labor ~0.4c/kg/ha, competition 3-40% for 60 days, return from grazed feed (currently area-inflated, F-60-01) and N credit 20-70 kg/ha. Because the feed credit is inflated, any source-derived profit would be an artifact; a corrected model's profitability is **not established** and requires an authorized fixed-seed run.

## Verdict

Technical support: wired with a Critical credit defect (source-verified). Economic result: **not established**.
