# Stage 3: Reserves - cover projections, quality, nominal value

## Intended behavior

Project feed and water cover days, report quality (feed spoilage, water freeze, nitrate/
salinity), value stored feed at a nominal rate, and warn before the mortality line.
The design names `reserveCoverageDays`, `conditionDrift`, `reserveQualityReport`, and
`NOMINAL_FEED_VALUE_CENTS_PER_KG = 30`
(`lat.md/nutrient-herd-detail.md#Reserves and mortality`;
`lat.md/livestock-systems.md#Nutrition and growth`). `lat.md/crops.md#Forage enterprise`
adds the home-grown feed budget. Tools: `manage_livestock action=reserves`, `manage_water`,
`order_input`, `manage_forage action=budget|status`.

## What works now (seed 1)

- `manage_livestock action=reserves` is exposed and reachable
  (`src/farmbench/tools/livestock/registry-livestock-depth.ts:147-172`). It calls
  `reserveQualityReport` with real weather `tMinC` (seed-derived `dailyWeather`,
  lines 151-161) and returns feed quality, water quality, frozen fraction, usable kg/L,
  days remaining, and an alert list. Probe day 1 (empty reserves, `tMinC:-1.8`) returned
  `{feedQuality:1, waterQuality:0.613, frozenWaterFraction:0.43, usableFeedKg:0,
  usableWaterL:0, feedDaysRemaining:0, waterDaysRemaining:0,
  alerts:["water frozen","feed under one day","water under one day"]}`.
- Quality math is correct and live: `feedQualityFromValue` (nominal 30 c/kg),
  `waterFreezeFraction`, `waterQualityFromTest`, `usableReserve`
  (`livestock-reserves.ts:52-109, 255-308`). The freeze fraction is applied in the Night
  tick through `waterAvailability` (`livestock-tick.ts:689-691`).
- Nominal valuation is exposed: `NOMINAL_FEED_VALUE_CENTS_PER_KG` is used in
  `feedQualityFromValue` and in `get_herd_status` fallback; `feedReserveValueCents` is
  settled on feed (`registry-livestock.ts:444-468`).
- Top-ups settle: `manage_livestock action=feed` with `inventoryLotId:"L-002"`,
  `quantityKg:500` credited `feedReserveKg:500`, `feedReserveValueCents:19000`;
  `manage_water` with `quantityL:4000` set `waterReserveL:4000`. `order_input`
  (`src/farmbench/tools/registry/inputs.ts:30-43`) expresses product/quantity and delivers
  next morning, so feed can be replenished mid-season. Quantity, timing, and budget
  arguments are all expressible and settle into reserves/ledger.

## What is broken or missing now

- **F-01 (High): cover days are inflated by the head count.** The caller passes the
  catalog *per-head* rates as the daily need:
  `dailyFeedKg: animal?.daily_feed_kg_per_head`, `dailyWaterL: animal?.daily_water_l_per_head`
  (`registry-livestock-depth.ts:168-169`). `reserveQualityReport` divides the *herd-total*
  usable reserve by that per-head need (`livestock-reserves.ts:288-305` via
  `reserveCoverageDays`, lines 240-252). Probe with 500 kg feed + 4000 L water on 56 head
  returned `feedDaysRemaining:4545.5` and `waterDaysRemaining:9808`; correct herd-level
  values are ~76 and ~163 days (catalog layer: 0.11 kg and 0.25 L per head per day). The
  `feed under one day` / `water under one day` alerts (livestock-reserves.ts:288-293)
  therefore fire only at literal zero. This disables the watcher's core projection: it
  will never see a low-cover warning until reserves are already exhausted.
- **F-02 (Medium): status hides the same data** - no water reserve, no cover days, freeze
  hardcoded to 0 (see 01-orientation.md).
- **F-05: no reserve/freeze alert in `buildObservation`** (see 01-orientation.md).
- Freeze timing note: `manage_livestock action=reserves` uses `dailyWeather(seed, day)`
  tMinC, so freeze detection is live and earlier than any care penalty, but only if the
  agent polls that specific action.

## Exact fixes

1. In `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`
   (`action === 'reserves'`), multiply needs by head:
   `dailyFeedKg: (animal?.daily_feed_kg_per_head ?? 0) * Math.max(0, herd.head)` and
   `dailyWaterL: (animal?.daily_water_l_per_head ?? 0) * Math.max(0, herd.head)`.
   Add a regression test asserting e.g. 500 kg / 56 layer head -> ~81 cover days (using
   feed quality) and that a 3-day reserve raises the "under one day" alert.
2. Alternatively (cleaner API) change `reserveQualityReport` to accept `head` plus per-head
   rates and compute `dailyNeed = perHead * head` internally; update both callers.
3. Apply the F-02/F-05 fixes so the corrected cover numbers and freeze alert appear in
   `get_herd_status` and `buildObservation`, not only in the reserves action.
