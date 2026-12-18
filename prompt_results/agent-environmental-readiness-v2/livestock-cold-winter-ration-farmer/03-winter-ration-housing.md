# Stage 3 - Winter ration and housing

## What works (source-verified)

- `winterRationForHousing` switches herds to hay/silage outside the pasture
  growing season, raises need on poor silage quality and returns bedding
  demand and a frozen-water fraction
  (`src/farmbench/engine/grazing.ts`:594-637). It is called by the live
  Night/all-phase tick (`src/farmbench/engine/livestock-tick.ts`:1358-1363)
  and by the bedding draw (`src/farmbench/engine/livestock.ts`:438-446).
- Winter top-ups cover only the ration remaining after pasture and existing
  reserves; unconsumed top-ups stay in reserve and only consumed stored feed
  is charged (`src/farmbench/engine/livestock-nutrition.ts#topUpWinterReserve`:
  1046-1086; livestock-tick.ts:1364-1401, 1621-1623).
- Moving stock into housing mutates state: `move_herd`
  (`src/farmbench/tools/registry/housing.ts#invokeMoveHerd`:423-528) writes
  `housingId`, `housing`, `shelterKind` and optionally `paddockId`, and
  `checkHousingCapacity` / `HOUSING_FULL` enforce headroom. `rotate_pasture`
  and `graze_paddock` also persist paddock movement and forage draw.
- `get_winter_ration` is a read-only, all-phase tool that publishes the
  ration, `waterHeated` and each lever's enabling tool
  (`src/farmbench/tools/registry/field-work.ts`:1840-1904).

## Gaps for an agent

- **Confined housing still silently assumes heated water.** The default
  `heated = input.waterHeated ?? housing === 'confined'`
  (grazing.ts:606) remains, and the tick call omits `waterHeated`
  (livestock-tick.ts:1358-1363). The frozen-water and ice-breaking outputs
  have no live consumer, so the documented housing-to-ration-heating link
  (`src/farmbench/engine/housing.ts`:46-51) is currently a no-op; the readout
  and the reserve can still disagree (Medium, N3, prior H1).
- **Water-heating authority is fragmented.** The Night tick honours only
  `herd.waterQuality.heated` and installed trough heaters
  (livestock-tick.ts:844), while the status/ration reads also honour paddock
  heaters and thaw stamps. A paid paddock heater or ice-breaking round does
  not protect the herd at Night (High, N2).
- **Housing economics are published but not settled.** `get_herd_guide`
  advertises per-head/day cost and a feed multiplier that no settlement code
  consumes, `create_housing` is free, and capacity is counted per housing
  entry rather than per barn (`src/farmbench/engine/housing.ts`:188-285,
  258-421, 647-661). Confinement shelter therefore has no operating cost
  (Medium, N5).
- **The winter switch is calendar-only.** A warm winter still forces winter
  rations and a freezing spring day does not (Medium, N9).
- Note for the record: the previous report named an `assign_housing` tool;
  no such tool exists in the current tree. Housing moves go through
  `move_herd` / `rotate_pasture`.

## Fix

Use one heater resolver (N2), default `heated` to persisted heater state and
either consume or delete the frozen-water outputs (N3), and settle the housing
guide bands or remove them (N5).

## Verdict

**Ration mutation is functional; housing is functional as shelter but its
advertised economics are not.** The water-heating seams are the weak link.
