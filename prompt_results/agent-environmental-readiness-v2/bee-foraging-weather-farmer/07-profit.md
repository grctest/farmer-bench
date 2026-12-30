# 7. Profit

**Lens question:** Does a fixed-seed 365-day year reward placing hives and
timing harvest to flyable weather and punish ignoring rain and wind, or is
weather purely cosmetic?

**Verdict:** Weather is **not** cosmetic — it is a live multiplier on honey
quantity and therefore revenue. Placement is rewarded; harvest is not
weather-gated, so the real timing lever is harvesting before the winter ration
draws the hive down.

## Design intent (docs)

- `lat.md/livestock.md#Apiary` — honey saleability, oversupply discount and
  carryover cost; `HONEY_OVERSUPPLY_DISCOUNT_SHARE` and
  `HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK`.
- `lat.md/livestock.md#Winter ration and honey storage` — the calibrated 60
  lb/hive winter reserve and starvation.
- `lat.md/weather.md#Daily weather` — same seed produces the same weather, so
  a fixed-seed comparison is meaningful.

## Current implementation (source)

- The daily apiary tick (`src/farmbench/engine/bees.ts#createApiarySystem`)
  multiplies nectar by `placementFactor`, `bloomMultiplier` and the
  weather-gated `settlementForageIndex`.
- Winter (`src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`)
  drains a calibrated daily ration from colony honey/syrup and applies
  starvation health/population loss; a hive that is not fed and not harvested
  loses its honey.
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`
  creates the saleable lot; `sellLivestockProduct` settles cash at
  `priceCentsPerUnit` (500¢/lb base) times grade/buyer standing.
- `resolveHoneyOversupply` (`src/farmbench/engine/bees.ts`) discounts lots
  above the channel cap and charges weekly carryover.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` adds the
  `bee-foraging-weather-farmer` NAV counterfactual, but as a direct honey-lot
  patch (see 06-harvest-grade).

## Evidence (fixed seed `1`)

- `runtime-probed`: 2 established hives, no watering, no placement, to day 240
  → **12.06 kg** honey; with `site: near_bloom` → **13.87 kg** (+15%).
- `runtime-probed`: in-season honey gain was `0` on every grounded day and
  `~0.097 kg/day` at index 1.0; the weather-determined spread over the season
  is the entire honey crop.
- `runtime-probed`: harvest of the near-bloom crop yielded a **30 lb** lot
  (`13,500¢` value at grade B); a 10 lb sale credited **4,500¢** cash.
- `runtime-probed`: leaving the honey on the hive past day 240 drained
  `~0.148 kg/hive/day` and collapsed health; an agent that ignores the winter
  calendar loses the crop and the hive.

## What works

- A fixed-seed year rewards placement (near-bloom +15%) and punishes
  inattention to weather (zero gain on grounded days, weak gain on cold/windy
  days).
- Harvest + sale converts hive honey to cash; the harvest timing window
  (before the winter ration) is real.
- There is no flat/cosmetic honey constant: `forageIndex` moves the crop.

## Gaps / limits

1. **Harvest timing is not weather-timed.** `harvestApiaryHoney` does not
   consult the weather or `forageIndex`; `harvest_field`/work-window weather
   gates apply to crops, not the apiary harvest. The only real timing lever is
   the nectar season end (day 240) and the daily one-harvest limit, not a
   flyable day.
2. **Grade does not reward good weather** (see 06); weather moves pounds, not
   grade, so a wet year is lower-volume but not lower-quality.
3. **Water stress is a hidden 50% haircut.** An agent that never calls
   `manage_bees action=water` forages at `COLONY_WATER_STRESS_NECTAR_FACTOR`
   = 0.5; the seed-1 probe measured **12.06 kg** unwatered vs **24.74 kg**
   with weekly watering (2 hives, day 240).
4. **The synthetic counterfactual can overstate or misattribute the lens.**
   The `bee-foraging-weather-farmer` NAV pane is a direct lot patch, not a
   simulated wet/dry season.

## Fixes

- Either gate harvest on the same work-window `harvest` status for apiary
  operations (so timing to a flyable dry window matters) or document that
  apiary harvest is weather-independent indoors.
- Add a `waterStressed` alert with `manage_bees action=water` (see
  04-nectar-collection).
- Consider a weather-linked grade term or clearly document that weather affects
  yield only.
- Replace the lot-patch lens with a real seeded apiary run for
  `bee-foraging-weather-farmer`.
