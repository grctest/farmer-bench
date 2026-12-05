# Stage 6 — Production (chicken)

**Gate verdict: Partial.** The live tick consumes persisted poultry state and publishes alerts — for registered flocks. The seeded-batch age bug (CHK-V6-01) makes registered bought flocks unproductive for 126 days.

| Trace element | Evidence (exact symbol) | Class |
|---|---|---|
| Tick entry | `advanceHerdForTick` (`engine/livestock-tick.ts:717`) via `createLivestockSystem` in canonical order (`tick.ts:33-50`); sufficiency resolved first (`livestock-tick-helpers.ts#herdSufficiency`), product accrued once (`updateLivestock`, `engine/livestock.ts:321-324`) | source-verified |
| Unregistered layers | `layerCycle = null` → `productUnitsPerHead` returns full `daily_product_units_per_head` (0.85 eggs/head/day catalog, `animals.json:15`) scaled by sufficiency/yield (`livestock-tick-helpers.ts:554-556`) — immediate accrual from day 0 for bought pullets (age 126) | source-verified |
| Registered layers | `layerProductionFactor(herd, clock)` (`poultry.ts:507`): laying head capped at live head; multiplier = bird-weighted `layerLayMultiplier` (photoperiod vs 14 h stimulatory point, shell %, age curve) or 0.15 in forced molt. `layerAgeFactor` returns **0 for age <126 d from placement** (`:499`) | source-verified |
| Pullet→lay timing | Hatchery path: incubate 21 d → place → rearing 126 d → `laying` in `advanceLayerProgramNight`. Bought path: seeded batch is already `laying` but placement=today → age factor 0 until day 126 (CHK-V6-01) | source-verified (arithmetic) |
| Shell / molt | `shellQualityPct` starts 96 (placed) / 100 (seeded), −6 on molt, +4 after 45 d recovery in Night pass; shell <80% alert (`poultry.ts:799-806`) | source-verified |
| Mortality / reserves | `settleMortality` (`livestock-tick-helpers.ts:365`): `dailyMortality` + hazard/disease/thermal/cohort rates, integer head loss with debt carry; herd value written down via `removeHeadAndValue` in `updateLivestock` (`livestock.ts:328-332`) and `herdValueAfterMortality` (`livestock.ts:539-540`). Reserves: `reserveCoverageDays`/`dailyMortality` in `engine/livestock-reserves.ts` (3-day starter from purchase, then feed/water care) | source-verified |
| Housing pressure | Welfare space score uses `HERD_HOUSING_CAPS` denominator; overstock priced via condition/mortality uplifts (`lat.md/livestock-systems.md#Housing and grazing`) | source-verified |
| Alerts | `poultryAlerts` (place/hatch/molt/shell/light/housing) + `poultryNextActions` merged into observation; floor-egg degradation publishes `FLOOR_EGG_DEGRADED` naming `collect_eggs` (`lat.md/livestock-systems.md#Floor eggs and broodiness`) | source-verified |

**Economics-relevant arithmetic (source only, not a runtime claim):** at catalog anchors, an unregistered layer grosses 0.85 × 320¢/12 = 22.7¢/day against feed 0.11 kg × 38¢ = 4.2¢/day before care/labor/mortality — the *catalog* margin is wide, which is precisely why the missing fixed-seed persona run (CHK-V6-02) matters: sufficiency, care labour, mortality, and whole-farm fixed costs (household, rent, debt) decide the real 365-day result, and none of that was executed.
