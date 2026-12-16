# Findings and fixes - livestock cold-winter ration

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Confined housing silently assumes heated water

- Evidence: `src/farmbench/engine/grazing.ts#winterRationForHousing` resolves
  `heated = input.waterHeated ?? housing === 'confined'`; the live tick call
  (`livestock-tick.ts` line 1358) supplies no `waterHeated`, so confined herds
  get zero frozen-water fraction and zero ice-breaking hours for free, while the
  paid path (`water-operations.ts#checkStockWater`, trough heater 3,500 cents)
  and `livestock-reserves.ts#waterFreezeFraction(tMinC, heated)` treat unheated
  water as freezing below -5 C.
- Impact: the agent gets a cost and labour benefit simply by choosing confined
  housing, and the reserve readout can disagree with the ration about water.
- Fix: default `heated` to the persisted heater state
  (`herd.waterQuality?.heated ?? false`) and let housing affect only shelter,
  not water heating; add a test with -10 C confined housing and no heater.

## Medium

### M1. Herd status is regime-blind

- Evidence: herd/reserve readouts do not apply the climate regime to the cold forecast (the prompt's caveat); only explicit `weatherForStateRead` callers get regime-adjusted temperatures.
- Fix: resolve the herd card's weather through `weatherForStateRead` with the field's climate and publish the wind-chill index.

### M2. Winter ration switch is calendar-only

- Evidence: `winterActive = !isPastureGrowingSeason(cropYearDay)` ignores actual temperature and regime.
- Fix: also require a temperature or pasture-biomass condition (e.g. tMin < threshold or standing forage < floor) before forcing winter rations, or label it a calendar rule.

## Low

### L1. Cold uplift is not wind-chill-scaled

- Evidence: the uplift is a flat 0.12/0.2 below 0 C.
- Fix: scale by the cold-stress index between the published bands.

### L2. Bedding is a flat 1.5x multiplier

- Evidence: `WINTER_BEDDING_MULTIPLIER`.
- Fix: scale by temperature and precipitation (wet bedding spoils faster).

## Checked and working

- Ruminant/monogastric cold uplifts are applied in the live Night tick.
- Winter rations, silage quality adjustment and top-up accounting are real.
- Bedding demand and stale-bedding health/mastitis penalties settle.
- Wind chill uses the standard formula, shares the -12 C danger threshold with the detail bands, and is reduced by shelter.
- Reserve coverage and shortage mortality are live and consistent with their alerts.
