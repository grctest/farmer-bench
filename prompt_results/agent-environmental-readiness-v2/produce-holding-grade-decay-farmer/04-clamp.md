# Stage 4 — Clamp

**Question:** does a cool, humid clamp reduce the multiplier enough to preserve a premium grade?

**Answer:** for a recorded cool/humid hold, yes — the temperature/RH penalty channels go to zero and
only the bounded time term remains. For a *structure* clamp, no: the produce path ignores
`clampCondition` and structures, and live weather never updates the lot. This is the "cool-clamp
effect resolved" seam from the prompt note, with a physical-coupling caveat.

## What works (source-verified)

- Root path: `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`
  (`src/farmbench/engine/crop-quality.ts:269-276`) maps `protected/warm/wet/frozen` to
  `1 / 1.8 / 2.4 / 3` and is applied to root-lot monthly rot in `advanceStoredCropQuality`
  (`crop-quality.ts:1482-1485`). `protect_clamp` and `store_root_crop` set that paid, validated
  state (`src/farmbench/tools/registry/storage.ts:2802-3121`); `rootCellarConditionMultiplier`
  (`crop-quality.ts:1190-1229`) prices warm/cold/dry cellar readings.
- Produce path: `produceHoldingLoss` (`crop-quality.ts:798-847`) charges `tempC < band.min` as
  chill (bounded 0.30), `> band.max` as heat (0.35), RH below/above the band as dry (0.15) / wet
  (0.25), each scaled by `timeFactor = min(1, hours/48)`. A recorded 10–13 °C / 70–75 % RH hold
  (the catalog pumpkin band at `grain-handling.json:263-264`) therefore produces only
  `base = min(1, hours/336) × 0.22` — meaningfully lower than a warm or wet hold. `hold_produce`
  validates and writes those readings (`storage.ts:3151-3197`).
- `harvestQualityOverlay` seeds the lot at the safe-band midpoint (`crop-quality.ts:1152-1156`), so
  an untouched lot starts with neutral cool conditions rather than an arbitrary hot default.
- Chilling is deliberately non-monotone for pumpkin: below 10 °C a named `chillingPct` share and
  `chilled` grade are stamped (`crop-quality.ts:813-845`), so "cooler is always better" is false —
  the optimum is the published band.

## Gaps

- **No weather coupling (prior F2, still open):** `holdingTempC`/`holdingRhPct` are stamped at
  harvest from the catalog midpoint (`crop-quality.ts:1152-1156`) or written by `hold_produce`
  (`storage.ts:3194-3195`). The Night caller passes `state.structures` into
  `advanceStoredCropQuality` (`agronomy.ts:2196-2200`), but the produce branch never reads them and
  never calls the daily weather resolver (`lat.md/weather.md#Daily weather`: `dailyWeather` /
  `weatherForState` in `weather.ts`). A warm spell while holding changes nothing unless the agent
  calls `hold_produce` again; an unstored lot outside is treated as if it stayed at the recorded
  band.
- **Two authorities for one idea:** produce uses temperature/RH bands and ignores
  `clampCondition`; roots use `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`. A produce lot with
  `clampCondition: 'protected'` receives no protection unless cool readings were also stamped.
- **Agent-reported readings are unverified:** `hold_produce` checks only physical ranges
  (`-30..50 °C`, `0..100 %`) at `storage.ts:3157-3173`, not a structure setpoint or the day's
  weather, so an ideal band can be claimed with no cooler and no cost. Compare the root store,
  whose description states readings are validated against the catalog band (`storage.ts:3233`).

## Fix

- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (produce branch): each Night,
  derive holding conditions from `lot.storageStructureId`'s serviceable setpoint when present, else
  from `weatherForState`/`dailyWeather` mean temperature and RH for an unstored lot, and persist the
  basis (`structure_setpoint` / `outdoor_weather` / `agent_reading`) alongside the readings.
- `src/farmbench/tools/registry/storage.ts#hold_produce`: treat caller readings as an explicit,
  disclosed override (return `temperatureSource`/`humiditySource`) and cross-check against the
  linked structure band where one exists.
- Publish the safe band and the clamp multiplier/basis in the storage readout (Stage 1 fix).

## Intent cited

`lat.md/weather.md#Daily weather` (seeded daily temperature/humidity,
`weatherForState` single resolver), `lat.md/crops.md#Crop quality and rotation memory` (clamp and
nightly storage writer), `lat.md/crop-operations.md#Quality grading` (root clamp multiplier
1/1.8/2.4/3, produce holding bands), `lat.md/enterprise-economics.md#Chains and sale paths`
(grade-adjusted pricing).

## Evidence

**source-verified**; no runtime probe.
