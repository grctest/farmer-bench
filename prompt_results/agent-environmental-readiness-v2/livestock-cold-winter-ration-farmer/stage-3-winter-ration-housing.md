# Stage 3 - Winter ration and housing

Goal: `winterRationForHousing`, housing placement and winter rationing mutate state rather
than just warn.

## What works

- `winterRationForHousing` is a pure projection returning `winterActive`,
  `hayKgPerHeadDay`, `silageKgPerHeadDay`, `beddingKgPerHeadDay`, `frozenWaterFraction`
  and `iceBreakingHoursPerDay`, with silage quality adjustment.
- The tick uses the stored ration for real: it sets `feedNeedPerHead` from hay+silage, tops
  up the reserve from inventory via `topUpWinterReserve` when short, and charges only the
  consumed stored-feed value. Unconsumed top-ups stay in reserve.
- Housing is mutable state: `create_housing` builds a facility and `move_herd` assigns a
  herd, enforcing capacity (`housing.ts#checkHousingCapacity`); `herdHousingSeams`
  reconciles ration heating, shelter relief and fox exposure from the housing kind.
- `get_winter_ration` passes the real heater state (`effectiveWaterHeated`), so the
  projection and status agree.

## What is broken or missing

- **Confined housing silently assumes heated water.** `winterRationForHousing` defaults
  `heated = input.waterHeated ?? input.housing === 'confined'`, but the tick calls it
  without `waterHeated` (livestock-tick.ts 1342-1347), so a confined herd with no heater is
  projected as having zero frozen water and zero ice-breaking hours, while the live tick's
  water availability freezes the reserve unless `waterQuality.heated` is true or a trough
  heater was bought. `get_winter_ration` returns a third answer because it passes the
  effective heater. An agent can provision a confined herd perfectly and still lose it to
  thirst. See CW-01.
- Bedding demand from `winterRationForHousing` is charged to every herd, including range
  herds with no housing (livestock.ts 409-425). See CW-04.
- No tool applies the winter ration as a plan: the agent reads it, then must buy feed and
  assign housing manually.

## Evidence

`src/farmbench/engine/grazing.ts#winterRationForHousing` (547-590),
`src/farmbench/engine/livestock-tick.ts` (1333-1400),
`src/farmbench/engine/livestock.ts` (400-520),
`src/farmbench/engine/housing.ts#herdHousingSeams` (55-70),
`src/farmbench/tools/registry/field-work.ts#get_winter_ration` (1849-1900).
