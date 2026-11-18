# 05 — Water, irrigation, frost, and storm operations

Operating water as a daily system: pivots/drip/canal, chemigation, frost protection, storm-evasion calls, and livestock drinking water.

## What's covered today

- Water rights (annual cap, well flow, energy cost), well capacity, stage-weighted demand, irrigation windows, variable-rate irrigation, fertigation, sensor advice — [[land-water#Water rights]], [[land-water#Irrigation timing]], [[land-water#Farm utilities]].
- Frost-tender gates, winterisation/burst-pipe, pivot uniformity factor — [[land-water#Irrigation hazards and frost]].
- Tile drainage, trafficability, blowouts — [[land-water#Drainage]].
- Weather/forecasts, hail swaths, drift, climate regimes, extremes packs, automations (irrigation timer) — [[weather#Daily weather]], [[weather#Forecasts]], [[weather#Field weather]], [[weather#Climate regimes]], [[events-markets#Events]], [[scheduler#Standing night automations]].
- Frost protection via protected structures (frost buffer, energy cost) — [[crop-operations#Specialty post-harvest and protected cultivation]].
- Perennial dormancy/prune/thin windows — [[crops#Orchard and perennial husbandry]].

## Missing farmer/worker tasks

1. **Pivot/drip operation.** Nozzle-package condition, end-gun vs corner arm, pressure regulation, pivot-speed/water-depth setting, wheel-track repair, leak patrol. Uniformity exists as a factor; operating it as crew work does not.
2. **Chemigation/fertigation execution.** Injection-pump calibration, backflow-preventer check, label compliance for chemigation (parallel to [[compliance-trade#Application label checks]]), worker exclusion during injection.
3. **Canal/ditch ordering.** Order water 24–48 h ahead, headgate setting, ditch-runner assignment, tailwater management — the surface-water analogue of well-capacity checks.
4. **Frost-night action.** Wind-machine/frost-fan start, overhead irrigation for frost protection, row-cover deployment/removal on vegetables, smudge/high-tunnel close — with labor call-out at 02:00 and energy/fuel cost. Current frost handling is mostly gates and buffers, not night operations with crew.
5. **Storm-evasion harvest/cover.** Cut hay early, bale before rain, tarp piles/bales, move equipment under cover, open/close high-tunnel sides — timed off [[weather#Forecasts]] confidence intervals.
6. **Livestock drinking water.** Trough cleaning/algae, float-valve repair, winter heater/freeze rounds (ties to [[nutrient-herd-detail#Reserves and mortality]] thirst tiers), well-water testing (nitrate/coliform), rural-water bills.
7. **Energy timing.** Time-of-use pumping (night irrigation for tariff), generator-backed irrigation during [[land-water#Farm utilities]] outages with fuel burn already modeled for automation.

## Crop/animal care at stake

Irrigation uniformity and timing errors compound the water-stress yield factors in [[crops#Yield and harvest]]; frost-night inaction kills buds/blossoms that dormancy/pruning work in [[crops#Orchard and perennial husbandry]] was meant to protect. Drinking-water failure is a fast welfare/mortality trigger. Storm handling decides between forage premium and rain haircut in [[crop-operations#Harvest losses and field history]].

## Implementation sketch

- **State seams:** `irrigationSystems` (pivot/drip/canal assets with condition, nozzle age, backflow cert date), `frostAssets` (fans/covers), `livestockWater` (troughs/heaters/test dates). Follow [[state-seams#Field and records]] and [[land-water#Farm utilities]] patterns; validate per [[invariants#Foundation and extra]].
- **Scheduler/Night:** `patrol_pivot`, `repair_leak`, `order_canal_water`, `run_frost_protection`, `cover_crop_emergency`, `test_stock_water` as orders/tools; Night energy/outage interaction via [[land-water#Farm utilities]] power seam and [[scheduler#Capital automation]] asset wear.
- **Tools:** `set_pivot_depth`, `order_canal_water`, `run_frost_night`, `deploy_row_cover`, `log_trough_round`. Sensor/error reduction can reuse [[information-programs#Sensors and subscriptions]] and [[land-water#Farm utilities]] sensor-irrigation advice.
- **Ledger:** energy TOU cost, call-out premium, cover/wind-machine fuel, water-order fees through [[finance#Ledger]]; yield effects through existing quality/yield factors so no scoring change is needed per [[scoring#NAV and outcomes]].
- **Accelerators:** [[land-water#Water rights]], [[land-water#Irrigation timing]], [[scheduler#Standing night automations]], [[crop-operations#Specialty post-harvest and protected cultivation]], [[runner-scripts#Emergency response playbooks]] (frost/flood playbook analogue).

## Agent test

"Three-night frost risk on apples at pink bud, one wind machine + limited crew, irrigation pond low. Choose nights to run, roster call-outs, log energy, and show bud-survival vs cost tradeoff."
