# Findings and fixes — hay windrow weather (source-verified re-run)

**Verdict: READY-WITH-GAPS.** The windrow → Night cure → bale → spoilage/combustion →
sale/feed chain is real, wired and deterministic. Two High defects in the public read
surface and three Medium seams remain. **No tests, dispatcher probes or live model calls
were run**; all findings are source-verified in this checkout and runtime behaviour was
not re-probed.

Counts: **2 High, 4 Medium, 2 Low** (8 findings), plus 3 resolved-since-prior items.

---

## F1 [High] Year-end forecast overflow breaks forage status and observation

- **Where:** `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` (status
  forecast, lines 268–270); `src/farmbench/engine/observe.ts#buildObservationTail`
  (forage forecast, lines 568–570); called by `src/farmbench/engine/observe.ts#buildObservation`
  (line 4019) and `src/farmbench/runner/play.ts#playBriefing` (line 176).
- **Why:** both build a seven-day array with `dailyWeather(seed, clock.day + offset)` for
  offsets 0–6. `src/farmbench/engine/weather.ts#dailyWeather` (line 424) throws
  `RangeError` when `day > 365`. On days 360–365 of every year the forage status read and
  `buildObservation` throw, so the agent loses orientation, the cut-window verdict, the
  bale-window estimate and the feed-cover readout exactly when final winter-feed decisions
  are due. Other forecast readers already guard this (`registry-work-order-harvest.ts:215`
  uses `Math.min(365, ...)`; `field-work-advisory.ts:195` checks `day + horizon <= 365`).
- **Fix:** introduce one bounded helper (e.g. `forageForecastFor(seed, day)`) that resolves
  `targetDay = Math.min(365, day + offset)` and use it in both sites; or switch to
  `forecastWeatherWithConfidence`, which also needs a 1–365 target, so clamp there too.
- **Evidence:** source-verified.

## F2 [High] Forage status and observation expose future weather truth, not forecast bands

- **Where:** `src/farmbench/tools/registry-work-order-forage.ts:268-270` and
  `src/farmbench/engine/observe.ts:568-570` (both `dailyWeather`), feeding
  `src/farmbench/engine/forage.ts#projectForageWindrows` and `#forageCutWindow`.
- **Why:** `lat.md/weather.md#Forecasts` defines the agent surface as `forecastWeather` /
  `forecastWeatherWithConfidence` with `forecastErrorScale(horizon) = 0.05 + 0.12*h` and
  p10/p50/p90 intervals; `README.md` promises "no hidden state and no free oracle". Using
  `dailyWeather` for future days gives an exact seven-day `daysToBaleWindow`,
  `rainRiskDays` and `cutWindow` — a perfect oracle that makes the cut window trivially
  optimal and contradicts the published uncertainty contract.
- **Fix:** build the status/observation forecast with
  `forecastWeatherWithConfidence(seed, targetDay, horizonDays, clock.day)` (field-aware
  where `fieldId` exists), pass the `point` days to `projectForageWindrows`, and publish
  the confidence bands beside `daysToBaleWindow`/`rainRiskDays`. Keep `dailyWeather` as
  the settlement truth only.
- **Evidence:** source-verified.

## F3 [Medium] Cut moisture ignores rain/heat and contradicts the published cut band

- **Where:** `src/farmbench/engine/forage.ts#beginForageCut` (lines 511–513) vs
  `#FORAGE_CROPS` (lines 73–96); unused production helper
  `src/farmbench/engine/harvest-moisture.ts#estimateHayHarvestMoisturePct` (lines 190–205),
  whose only caller is `src/farmbench/engine/crop-completion.ts:634`.
- **Why:** the windrow starts at `clamp(68 + (RH-70)*0.25, 55, 88)` using only the cut
  day's humidity. Rain before/on the cut, temperature and VPD are ignored. Yet status
  advertises `cutMoistureBandPct: [20,30]` for alfalfa (catalog
  `typical_harvest_moisture_pct`) and `lat.md/crops.md#Forage enterprise` says "cut 20–30".
  No windrow can ever start in that band; the two forage paths (`manage_forage` windrow vs
  `harvest_crop use:"forage"`) use contradictory moisture models. The narrow lens — rain,
  humidity and heat at cutting — is only half-wired.
- **Fix:** in `beginForageCut`, call `estimateHayHarvestMoisturePct` with the four prior
  weather days from `weatherForStateRead` (seed/regime aware) and the catalog ideal/safe/
  typical bands; then set `cutMoistureBandPct` from the same helper so the agent-facing
  band matches the windrow truth. Add a cut-window warning when `forageCutWindow` sees rain
  in the next three days.
- **Evidence:** source-verified.

## F4 [Medium] Windrow crop coverage is narrow; silage branch is unreachable

- **Where:** `src/farmbench/engine/forage.ts#FORAGE_CROPS`, `#forageSourceMatches`,
  `COVER_FORAGE_STANDS` (lines 106–124), `#baleForage` `productId` (line 1140–1141);
  `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` `manage_pasture cut`
  (lines 1605–1684).
- **Why:** only `alfalfa` and `cover_mix` are public forage ids; `clover`, `vetch` and
  `cereal_rye` in `COVER_FORAGE_STANDS` are not plantable crop ids (no catalog crop row),
  so the windrow seam effectively serves two crops. `baleForage`'s
  `cropId === 'corn_silage' ? 'silage' : 'hay'` branch cannot fire: `corn_silage` is not a
  forage id and fails both `isForageCropId` and `forageSourceMatches`. A non-alfalfa
  forage can only be cut through `manage_pasture`, which mints an inventory lot directly
  and bypasses windrow, Night cure, bale provenance, lab test and combustion. The operator
  note calls this out as the remaining high-priority caveat.
- **Fix:** either add a plantable silage id end-to-end (catalog + `FORAGE_CROPS` + source
  match) and widen `FORAGE_CROPS` to every crop with a forage profile, or delete the dead
  `corn_silage` branch and route `manage_pasture cut` through the windrow seam so every
  forage crop gets cure/combustion physics. At minimum, refuse an uncuttable crop with an
  enabling alternate (`graze_cover_crop`) in the tool result.
- **Evidence:** source-verified + committed-artifact (prompt remediation note).

## F5 [Medium] No hay windrow/weather counterfactual lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  (line 1613); only forage entry is `saleLens('58-forage-seed-byproduct-farmer', ...)`
  (lines 1513–1522).
- **Why:** that lens uses synthetic `hay` lots and a generic sale, not a windrow. There is
  no `hay_dry_cured`/`hay_rained_on` pair running the real cut → Night cure → bale chain
  under forced weather, so the feed/cash/combustion delta that
  `lat.md/environmental-systems.md#Environmental readiness integration` claims for this
  lens is never published as evidence.
- **Fix:** add a paired lens with a forced-rain arm and a dry arm over several Night ticks,
  price NAV/feed-cover/combustion deltas with `lensMetric`, and regenerate the reference
  artifact.
- **Evidence:** source-verified + committed-artifact (prompt note).

## F6 [Low] Caller moisture/quality labels silently ignored, not echoed

- **Where:** `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`
  (`schedule` builds `effectData` with only `kind/operation/cropId/storageId`);
  `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` `ignoredArgs`
  (lines 1313–1331).
- **Why:** a caller can pass `moisturePct`/`qualityPct` to `manage_forage schedule`; the
  engine correctly derives both from state, but the arguments are neither used nor
  reported as ignored, so the agent gets no feedback that its label was discarded.
- **Fix:** in the forage schedule branch, echo supplied `moisturePct`/`qualityPct` in
  `ignoredArgs` alongside the existing condition/width/speed entries.
- **Evidence:** source-verified.

## F7 [Low] Sale-side wet-bale block is unreachable for engine-minted bales

- **Where:** `src/farmbench/engine/forage.ts#forageLotSaleBlockReason` and
  `#haySiloHeatingRisk` (lines 303–342) vs `#baleForage` wet refusal (line 1015).
- **Why:** the sale block tests `moisturePct >= 22` (or `> 22` with warm holding), but
  `baleForage` refuses to mint any lot at `>= 22`. Forage lots therefore always pass the
  block. It is harmless defence-in-depth, but it means the promised sale-side combustion
  refusal contributes no real downside for a legitimate bale.
- **Fix:** keep as defence-in-depth and explicitly document its unreachability, or move
  the sale threshold below the bale threshold so a marginal wet bale is refused at sale
  rather than only at baling.
- **Evidence:** source-verified.

## F8 [Low] Night spoilage rounds small lots to zero mass loss

- **Where:** `src/farmbench/engine/forage.ts#advanceForageNight` `lossKg` computation
  (lines 813–819).
- **Why:** `Math.floor(trackedKg * dailyLossRate)` means a lot below roughly `1/rate` kg
  loses zero mass forever while its quality still decays; `FORAGE_STORAGE.monthlyLossPct`
  is exact only for large lots.
- **Fix:** carry a fractional loss remainder on the lot record or use seeded stochastic
  rounding so small lots lose mass at the published rate.
- **Evidence:** source-verified.

---

## Resolved since prior audit

- **Prior F2 — "Night cure ignores humidity, heat and solar".** Partly resolved. Current
  `src/farmbench/engine/forage.ts#cureWindrowDay` (lines 575–577) uses mean temperature
  `(tMaxC+tMinC)/2` and `relativeHumidityPct` in its drying term. Humidity and heat are
  now live; **solar/field microclimate are still absent** (tracked in stage 03). The prior
  report's "constant drying term + rain" description is no longer accurate.
- **Prior F5 — "Combustion cap may under-price a bad bale".** Resolved. `baleForage`
  now applies `baleMustinessGradeCap` through `applyBaleGradeCap`
  (`src/farmbench/engine/harvest-moisture.ts#baleMustinessGradeCap`,
  `#applyBaleGradeCap`) to the minted hay lot grade, so a wet bale is docked at sale in
  addition to the capped nightly combustion loss.
- **Prior stage 02 claim — "cut moisture from the profile's typical harvest moisture
  band".** No longer accurate: cut moisture now comes from a single-day RH formula in
  `beginForageCut` (see F3). The prior "weather-derived, not a caller label" part still
  holds.
- **Prior stage 01 claim — "forage status reports storage capacity".** Only partly true:
  `manage_forage status` publishes spoilage bands and cost, while `capacityKg`/
  `availableKg` come from `src/farmbench/tools/registry/storage.ts#storageIntakeRuleReadout`.
- **Still true from the prior report:** cut moisture is weather-derived, Night cure
  dries/rewets and sets readiness, baling refuses severe-moisture hay and stamps bounded
  combustion risk, `forageAlerts` surfaces risk before the bale, and the seam is optional
  so default hashes stay frozen.

## Verified working (this run, source-verified)

- `src/farmbench/engine/forage.ts#FORAGE_CROPS` and
  `#forage-constants.ts#FORAGE_STORAGE` publish the bands consumed by both tool and engine.
- `advanceForageNight` is called from `labor-system.ts#runNightDomainPasses` on real
  Night ticks with the authoritative seed.
- `applyForageWorkOrderCompletion` + `registry-work-order-forage.ts#forageToolEntries`
  expose and settle mow/rake/bale as real work orders, including `STORAGE_FULL` and
  resumable `FORAGE_BALE_BLOCKED` notices.
- `dailyWeather` produces seeded rain/humidity/heat; cut moisture and Night cure both read
  it; `forageAlerts` feeds `buildObservation`.
- `sell_forage` settles cash from the catalog price and published RFV, ignoring caller
  prices; combustion and spoilage post real ledger losses.
