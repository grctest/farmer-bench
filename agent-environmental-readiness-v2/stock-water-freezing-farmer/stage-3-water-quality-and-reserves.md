# Stage 3 — Water quality and reserves

**Verdict: Mostly ready.** Reserve quality reports, graded thirst and freeze-driven mortality all settle; the report is partly caller-supplied and thirst tiers are not surfaced in the standard observation.

## What works

- `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` (`:295-353`) computes feed/water days remaining, frozen fraction and "water frozen solid"/"feed under one day" alerts from the shared freeze curve; `get_herd_status` and `manage_livestock action=reserves` publish it (`tools/registry/foundation.ts`, `registry-livestock-depth.ts`).
- `src/farmbench/engine/livestock-tick-helpers.ts#waterAvailabilityForHerd` (`:157-220`) computes drinkable share from frozen fraction × quality score × trough sizing and posts `WATER_AVAILABILITY_LOW`; the share scales `waterSufficiency` (`livestock-tick-helpers.ts:320-351`).
- `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` (`:380-449`) uses `dailyMortality` with water sufficiency, so frozen water drives real head loss; thirst tiers (`thirstTierForShare`) are consumed in cohort detail (`livestock-reserves.ts`, `livestock-cohorts.ts`).
- Observation publishes `drinkableWaterL`, `drinkableSharePct`, `frozenFraction` and `waterDaysRemaining`.

## What is broken / missing for an agent

- `reserveQualityReport` callers may pass their own `tMinC`/`heatedWater`; the depth handler defaults `tMinC` mildly, so the report can disagree with settled state.
- Graded thirst tiers are materialised only in cohort/individual detail, not in the standard `herds` observation; a standard-ruleset agent sees shares but not `thirstyHeads`/`worstThirst`.
- Water reserve recharge is a flat +30 L per herd per tick (`livestock.ts`) with no head/season dependence, so small herds are carried by free water.

## How to fix

- Source report inputs from the persisted nightly `frozenFraction`; add `thirstyHeads`/`worstThirst` to `HerdObservation`; make recharge head-scaled and priced.

## Citations

`lat.md/nutrient-herd-detail#Reserves and mortality`; `src/farmbench/engine/livestock-reserves.ts:295-353`; `src/farmbench/engine/livestock-tick-helpers.ts:157-220,320-351,380-449`; `src/farmbench/engine/observe-views.ts:1366-1388`; `src/farmbench/tools/registry/foundation.ts`.
