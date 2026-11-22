# Stage 3 — Nectar desiccation

Does a dry regime cut honey gain to near zero? **No.** Drought zeroing exists, but it is keyed to a discrete **drought event** in crop agronomy, never to a climate regime, and the apiary system never consults the drought event. Worse, drier weather *increases* the live apiary forage score. This is the central break in the lens.

## What works

- A real drought-zeroing path exists for **crops**: `createAgronomySystem` computes `drought = isEventActive(state.events, 'drought', ticks)` (`src/farmbench/engine/agronomy.ts:521-525`) and then sets precipitation to zero in the soil flux (`:694-702`), P/K runoff (`:704-712`), tile-blowout rain (`:585`) and the crop's `pollinationForageWeather` (`:737-743`), while raising ET potential ×1.5 (`:696,1129`). That is genuine state mutation, not a notice. [[lat.md/crops#Soil]]
- The apiary does respond to weather: `createApiarySystem` resolves `weatherForRunDay` (`bees.ts:614-619`) and feeds `tMaxC`, `tMinC`, `windMs`, `precipMm`, `blooming` into `apiary-quality.ts#forageIndex:181-215` (`bees.ts:737-743`). `forageIndex` → `updateColony`'s `forageWeather` multiplier → honey gain (`bees.ts#updateColony:191-196`). Hot days above 32 °C and wind/rain penalties therefore move honey. [[lat.md/livestock#Apiary]]
- Bloom linkage is live: a colony's seam `fieldId` drives `bloomBonusForField` (`apiary-quality.ts:419-455`); a mown flower strip drops `nectarMultiplier` to 0.7, a blooming crop lifts it to 1.25 (`bees.ts:714-736`). Colonies on rented pollination contracts are excluded from honey production (`bees.ts:745-753`). [[lat.md/enterprise-economics#Apiary quality]]

## What is broken or missing for an AI agent

- **F-02 — the drought signal never reaches bees.** `createApiarySystem` never imports or calls `isEventActive`; its only drought-like input is `wx.precipMm` from `weatherForRunDay` (`bees.ts:614-619`). Because the drought *event* is the thing that zeros precipitation in agronomy (`agronomy.ts:521,695,741`), and a drought *regime* is inert in year zero (F-01), a drought day leaves bee forage untouched. There is no drought flag on `ApiaryObservation` (`observe.ts:212-225`) either.
- **F-02 — dryness is scored as good foraging.** `forageIndex` returns `rainScore = 1 - precipMm/5` (`apiary-quality.ts:209-210`), so **zero rain gives the maximum score**, and any `precipMm > 5` zeroes the whole index (`:199`). Drought (low/zero precipitation) therefore cannot desiccate nectar in this model; it improves the rain component of honey gain. There is no humidity, VPD, ET or soil-water term in the function signature (`:181-187`).
- **F-08 — no desiccation channel exists anywhere.** `dryStorageSuitability` (`apiary-quality.ts:120-159`) is the only apiary helper that consumes humidity and temperature, and it is a storage-keepability helper with no production caller — it does not touch `updateColony` or honey yield. `applyClimateRegime` leaves humidity unchanged (`weather.ts:609-652,923-946`). [[lat.md/enterprise-economics#Apiary quality]]
- **F-03 — the heat-drought extremes are dead data.** `CALIBRATED_EXTREMES` includes `severe_drought` (`yieldLoss: [0.4,0.6]`) and `heat_dome` (`cornPollinationLossPerDay: [0.05,0.1]`) (`calibrated-weather.ts:255-270`), but caller traces find them only in `tests/unit/engine/calibrated-weather.test.ts`; `extremeEnabled` and `extremeSeverityMidpoint` (`:320-340`) have no production callers. The file header itself says the live generator keeps its legacy path and these tables are "calibrated targets used by the band tests and scenario toggles" (`:1-7`).
- **F-02 — the drought stand-kill gate is unreachable for normal dry spells.** A stand only dies of drought if a `drought` event is active *and* five consecutive quality records have `waterQuality < 0.15` and the stand is ≥14 days past planting in `emergence` (`agronomy.ts:1073-1098`). A dry regime (even if live) cannot satisfy the event test, so no stand kill, no replant trigger, and no notice.

## How to fix

1. Introduce a single `droughtSeverity` input (event severity or regime severity) into `createApiarySystem` (`bees.ts:606-619`) and pass it into a new `forageIndex` field such as `droughtDesiccationFactor` (`apiary-quality.ts:181-215`): multiply the returned index by `1 − k·severity` so zero-rain drought cuts honey rather than raising it. Keep `blooming` gating.
2. Carry humidity/ET into forage: recompute humidity after a regime (`weather.ts:645-651,937-945`) and extend `forageIndex` with `relativeHumidityPct` or `et0Mm`, with a calibrated band (do not invent constants — use a band test and source register).
3. Wire `CALIBRATED_EXTREMES` `severe_drought`/`heat_dome` bands through `extremeSeverityMidpoint` into the apiary forage and crop pollination paths, gated by `extremeEnabled` when an opt-in extreme pack is enabled (`calibrated-weather.ts:232-340`).
4. Surface the resulting nectar/dearth state in `apiaryAlerts` (`bees.ts:513`) and `buildObservation` (`observe.ts:749-763`) so the agent can feed/water/reposition before the honey loss. See [stage-1-orientation.md](stage-1-orientation.md).

## Evidence

Source-verified caller traces across `src/` and `tests/`: `engine/agronomy.ts:521-525,585,694-702,704-712,737-743,1073-1098,1129`; `engine/bees.ts:614-619,714-753,183-207`; `engine/apiary-quality.ts:120-159,181-215,419-455`; `engine/weather.ts:609-652,923-971`; `engine/calibrated-weather.ts:1-7,232-340`; `engine/observe.ts:212-225`. [[lat.md/crops#Planting timing and weather losses]] [[lat.md/weather#Climate regimes]] [[lat.md/livestock#Apiary]]
