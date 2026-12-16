# Stage 3 - Winter ration and housing

## What works (source-verified)

- `winterRationForHousing` switches herds to hay/silage outside the pasture growing season, raises need on poor silage quality, and returns the bedding demand and frozen-water fraction. It is called in the live Night tick.
- Moving stock into housing (`move_herd`, `assign_housing`) mutates state, and housing capacity is enforced (`checkHousingCapacity`).
- Winter top-ups cover only the ration remaining after pasture and existing reserves; unconsumed top-ups stay in reserve and only consumed stored feed is charged (`lat.md/livestock-systems.md#Nutrition and growth`).

## Gaps for an agent

- **Confined housing silently assumes heated water.**
  `winterRationForHousing` resolves `heated = input.waterHeated ?? housing === 'confined'`, so a confined herd never freezes water and never needs the paid trough heater that `manage_water_ops` sells (`checkStockWater` + 3,500-cent heater, `waterFreezeFraction` below -5 C). The cost and labour disappear with the housing kind (High).
- The winter/season switch uses `isPastureGrowingSeason(day)`, a calendar test, not the regime or the actual temperature, so a warm winter still forces winter rations (Low).

## Fix

Default `heated` to the persisted trough-heater state (`herd.waterQuality?.heated`)
rather than the housing kind, so confined herds must actually own a heater.
