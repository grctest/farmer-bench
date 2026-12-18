# Stage 3 - Ration and nutrition: good and bad

**Verdict: pass (source-verified).** No runtime probe.

## Evidence matrix

| Requirement | Expected | Actual source | Class | Verdict |
|---|---|---|---|---|
| TMR needs four components | hay, silage, cattle-grain, mineral-mix | `src/farmbench/engine/livestock-ration.ts#TMR_COMPONENTS` = exactly those four; `#SPECIES_RATIONS.dairy_cow` requires `tmr-ration` with those four as substitutes | source-verified | met |
| Missing component cuts yield | yes | `#evaluateRation('dairy_cow', ...)`: missing any of four returns `outputMultiplier` 0.75 (some present) or 0.5 (none); a label-only TMR without a recorded mix is 0.75 | source-verified | met |
| Missing component cuts health | yes | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`: for dairy, `!completeness.complete` multiplies `yieldMultiplier` by the ration output and adds `(1 - outputMultiplier) * DAIRY_TMR_HEALTH_PENALTY_MAX` to health penalty; note the missing line is published in the notice | source-verified | met |
| Yield penalty reaches milk | yes | `livestock-tick.ts#advanceHerdForTick` -> `effectiveYieldMultiplier` (includes `discipline.yieldMultiplier`) -> `#productUnitsPerHead` -> `tick.updateLivestock` product units | source-verified | met |
| Intake numbers | 22 kg/day feed, 80 L/day water, 6.5 FCR | `animals.json` `daily_feed_kg_per_head 22`, `daily_water_l_per_head 80`; `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES.dairy_cow.feedConversionRatio 6.5` (live growth path uses `calibratedFeedConversionRatio(...) ?? GROWTH_RATIO`, and dairy has no calibrated baseline - see D-F8) | source-verified | met with D-F8 |
| Heat depresses intake | `heatIntakeFactor` | `#heatIntakeFactor` slides from 32 °C (0.95) to 38 °C (floor), floor clamped ≥0.35; called live with `tMaxC` only (`livestock-tick.ts` line 872 is the layer baseline; dairy heat enters through `thermalFactor`/`discipline`). See stage 4/D-F6. | source-verified | partial wiring |
| Colostrum window | `COLOSTRUM_WINDOW_DAYS` | `src/farmbench/engine/livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS = 2`; `#colostrumStatus` closes the window when the birth stamp is ahead of the clock; `#giveColostrum` is dispatched by `manage_livestock action=colostrum` (`registry-livestock-followups.ts`); calving records `COLOSTRUM_LITRES_PER_CALF` and `#colostrumMortalityInputs` prices missed colostrum into neonatal mortality | source-verified | met |
| Bad practice is priced | component shortfall, water restriction, overconditioning | Ration shortfall priced above; water shortfall through `herdSufficiency`/`waterAvailabilityForHerd`; abrupt ration switch adds acidosis health penalty (`#rationSwitchPenalty`); bunk space limits intake (`#assessBunkSpace`) | source-verified | met |

## Trace

- Tools: `manage_livestock action=feed` (`components`, `rationId`, `inventoryLotId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`, `moldRisk`), `mix_tmr`, `manage_livestock action=colostrum`, `sell_product`.
- Handler: `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` -> feed handler; `registry-livestock-followups.ts` for colostrum.
- Engine: `livestock-ration.ts#evaluateRation`, `#SPECIES_RATIONS`, `#TMR_COMPONENTS`, `#heatIntakeFactor`; `livestock-husbandry.ts#herdDiscipline`; `livestock-tick-helpers.ts#herdSufficiency`.
- Night: `advanceHerdForTick` consumes the discipline multipliers; `advanceHerdDetail` carries per-animal feed share.
- Persisted: `HerdState.feedLot.components`, `feedReserveKg`, `feedReserveValueCents`, `minerals`.
- Observation: ration completeness notices (`RATION_INCOMPLETE`), feed-safety and hazard notices, `get_herd_status` detail.
- Ledger/NAV: winter top-up and consumed feed post `feed`/`inventory`; purchased feed moves cash at `order_input`.
- Invariants: herd reserve values are non-negative; feed lots are inventory-bounded.

## Notes / limits

- A persisted mix composition is authoritative over the bare `tmr-ration` label, so a caller cannot claim a complete TMR without recording the components.
- Dairy has no `SPECIES_LIFECYCLE_BASELINES` row, so the calibrated FCR is `undefined` and the growth curve's 6.5 is the fallback (D-F8).
