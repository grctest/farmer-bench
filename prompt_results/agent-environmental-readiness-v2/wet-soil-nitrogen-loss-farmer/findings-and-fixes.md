# Findings and fixes - wet-soil nitrogen loss (re-audit)

Severity-ranked. Every item is **source-verified** against the current working
tree unless labelled **committed-artifact** or **historical**. No runtime probe
was run: no test, no full check chain and no 365-day simulation was executed in
this audit. The evidence is static reads of `lat.md`, `README.md`, `src/` and
committed reference artifacts.

## Resolved since previous audit

- **H1 (daily N process rates run on every quarter-day tick) - Resolved.**
  `src/farmbench/engine/soil.ts#updateSoilWithFlux` now multiplies
  mineralization, denitrification and leaching by
  `hoursScale = hours === undefined ? 1 : min(1, hours / 24)` (soil.ts ~526-531
  and ~593-616), and
  `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  passes `hours: 6` (line ~323). The committed test
  `tests/unit/engine/w2-soil-water-nutrient-physics.test.ts` ("quarter-day
  annual budgets", ~517-583) pins a four-tick year to the daily-rate year
  (**committed-artifact**, not executed here).
- **H2 (tile drainage ignores the quarter-day hours) - Resolved.** The same
  call site passes `hours: 6` to `tileDrainageForSoilWater`
  (agronomy-field-weather.ts ~309-318) and
  `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm` scales capacity
  by `min(1, hours / 24)` (~206-221). The same committed test asserts one
  design day of tile water per simulated day (**committed-artifact**, not
  executed here).
- **L1 (wet-spring retention does not reach settlement) - Resolved.**
  `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication`
  (~31-47) multiplies the booking-persisted retention factor with split-N and
  urea-incorporation efficacy, and both settlement paths apply it:
  `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder`
  (~561-575) and the zoned commit in
  `src/farmbench/engine/crop-zone-commit.ts` (~1397-1408). The booking persists
  the factor in `src/farmbench/tools/registry-work-orders.ts` (~1831-1833).

## High

### F1. Wet-spring retention is caller-asserted, defaults to a dry spring, and the inhibitor is free (was M1 - Still present)

- Evidence: `src/farmbench/tools/work-order-planning.ts#fallNitrogenOrderCheck`
  passes `springPrecipMm: input.springPrecipMm ?? 0` (line ~425).
  `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` reads
  only the caller's value (lines ~1792-1806), persists the resulting
  `nitrogenRetentionFactor` (~1831-1833) and the settlement
  (`crop-operations.ts` ~561-575, `crop-zone-commit.ts` ~1397-1408) trusts it.
  `src/farmbench/engine/nutrient-timing.ts#inhibitorUsed` adds +0.1 retention
  for a boolean that costs nothing (line ~48). `wetSpringRetentionFromHistory`
  (nutrient-timing.ts ~91-100) and
  `fallNitrogenAssessmentFromState` (nutrient-recommendations.ts ~395-414)
  exist with no production caller (grep-verified).
- Impact: the agent chooses how much applied N survives. Omitting the argument
  (0 mm) gives the most favourable retention (0.875 for fall N, up to 0.975
  with the free inhibitor); declaring a realistic 250 mm spring drops it to
  ~0.67 (~0.77 with the inhibitor). The persisted factor is also not visible in
  the work-order readout, so the haircut happens silently at settlement. A wet
  spring is then charged twice - once as this expected-value haircut at
  application and again by the live denitrification/leaching model.
- Fix: derive `springPrecipMm` from persisted state when the caller omits it
  (e.g. `field.seasonPrecipMm` or a published Ames seasonal normal) through
  `wetSpringRetentionFromHistory`, treat an explicit caller value as an
  override that is echoed with its basis, price or reject the inhibitor flag
  unless an inhibitor product is actually applied, and publish the persisted
  `nitrogenRetentionFactor` on the work-order observation.

### F2. Controlled drainage inverts the tile-drainage threshold

- Evidence: `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater`
  computes `excessMm = max(0, waterMm - fieldCapacityMm * (1 - retention))`
  (~241-244), so a higher retention *lowers* the water level at which tile
  starts draining. The same retention is also applied as a capacity cut
  through `effectiveDrainageCoefficientMmPerDay#outletControlFactor`
  (~185-203). `src/farmbench/engine/water-operations.ts#controlledDrainageRetention`
  returns 0.35-0.6 (~794-807), and `outletControlFactor` resolves its age with
  `field.outletSetDay ?? 0` so the capacity factor is stuck at the 0.35
  minimum while the threshold factor grows to 0.6.
- Impact: on a loam at field capacity (200 mm), a free outlet drains 0 mm but a
  controlled outlet (retention 0.6 on the threshold, capacity still at the
  stuck 0.35 minimum) drains `min(200 - 200*0.6, 12*0.65) = 7.8` mm/day; it
  keeps draining down to the 0.6-available tile floor (~136 mm), i.e. well
  below field capacity. The "retention" tool is a drainage pump, it removes
  the WFPS window that drives denitrification and waterlogging, and it wastes
  the water it is supposed to hold. Reachable for free through
  `manage_water_ops action=outlet` (`setDrainageOutlet`, water-operations.ts
  ~726-762).
- Fix: keep retention out of the excess term
  (`excessMm = max(0, waterMm - fieldCapacityMm)`) and apply it once to the
  drained depth, or use a genuinely raised threshold
  (`fieldCapacityMm + retention * (saturationWaterMm - fieldCapacityMm)`);
  thread the current day into `effectiveDrainageCoefficientMmPerDay` so the
  outlet age does not reset; add a test asserting controlled drainage removes
  no more water than free drainage for water between field capacity and
  saturation.

### F3. No nitrification: mineralized N is permanently exempt from denitrification and leaching

- Evidence: `src/farmbench/engine/soil.ts#updateSoilWithFlux` books
  mineralization into `ammoniumNitrogenKgHa` and `nitrogenKgHa` only
  (soil.ts ~645-651); `src/farmbench/engine/soil.ts#applyNutrientFlux` draws
  losses from nitrate first and ammonium only after nitrate is exhausted
  (~797-807). A grep for `nitrif` finds no conversion step anywhere in
  `src/` - only calibration metadata. The only sources of ammonium are
  mineralization, harvest credits and opening scenarios.
- Impact: the dominant N source (active organic N of 1,200-4,000 kg/ha at
  0.5%/day) accumulates as ammonium that neither the denitrification curve
  (`dailyDenitrificationLossKgHa` reads nitrate only, ~911-958) nor the
  leaching curve (`nitrateLeachingKgHa`, ~494-517) can touch. The nitrogen-loss
  lens therefore only bites the fertilizer/initial nitrate fraction, and a
  player can outrun losses by relying on mineralization. All applied
  fertilizer (including manure and urea) is also booked as nitrate
  (`applyNutrientFlux` ~798), so the pool split is not physical.
- Fix: add a first-order nitrification step in `updateSoilWithFlux`
  (`ammoniumToNitrate = min(ammonium, ammonium * ratePerDay * tempFactor *
  waterFactor) * hoursScale`), move ammonium to nitrate, record it in
  `nitrogenProcessFlux`/the ledger as an internal transfer, and split applied
  N by product form (anhydrous/urea/manure to ammonium, nitrate salts to
  nitrate).

## Medium

### F4. Denitrification onset has three different values in circulation

- Evidence: live settlement uses
  `src/farmbench/engine/soil.ts#DENITRIFICATION_ONSET_WFPS = 0.5` and
  `#DENITRIFICATION_FULL_WFPS = 0.75` (lines ~455-456). The agent readout
  `src/farmbench/tools/registry/observability.ts#getNitrogenBalance` hardcodes
  `anaerobicGateOpen: wfps > 0.6` (~2721) and calls
  `dailyDenitrificationLossKgHa` without onset arguments (~2673-2677), so it
  uses the 0.6/1.0 defaults (soil.ts ~937-938). The field-observation
  projection does the same (`observe-views.ts` ~3660-3664). The calibration
  record says the engine onset is 0.60
  (`src/farmbench/validity/calibration.ts` ~1544-1556) against a source band of
  0.8-0.9 WFPS (~493-504).
- Impact: between WFPS 0.5 and 0.6 the engine books denitrification (and the
  `soil:wfps` alert fires) while `anaerobicGateOpen` reads false; above 0.6 the
  projected loss is systematically below the booked curve. The agent cannot
  trust the gate boolean it is given.
- Fix: import `DENITRIFICATION_ONSET_WFPS`/`FULL_WFPS` in both readouts, pass
  them to `dailyDenitrificationLossKgHa`, replace the literal 0.6, and update
  the calibration band record to whatever value is adopted.

### F5. N readouts price leaching from drainage capacity, not actual drainage

- Evidence: `getNitrogenBalance` feeds
  `effectiveDrainageCoefficientMmPerDay(field.drainage)` as `drainageMm`
  (observability.ts ~2696-2710); `observe-views.ts` does the same (~3665-3676).
  With no tile it substitutes yesterday's rain (`rainMmLast24h`).
- Impact: a tiled field with no surplus water still reports
  `min(0.15, capacity/50)` of its nitrate leached every day (12 mm/day design
  capacity already hits the 15% cap), and yesterday's rain is not drainage.
  An agent reading this to decide whether to hold fertilizer sees loss that is
  not happening - or misses loss that is.
- Fix: publish the settled tick's `waterFlux.drainageMm`/`tileDrainageMm` on
  the field and use it for the projection (fall back to the persisted pond/rain
  model only when no drainage exists); share one
  `projectNitrogenLoss(field)` helper between the tool and the observation.

### F6. Urea volatilization rain branch is unreachable at settlement, and the history helpers are dead

- Evidence: `src/farmbench/engine/crop-operations.ts#nitrogenRetentionEfficacyForOrder`
  calls `ureaIncorporationEfficacy({ ..., rainMmBeforeIncorporation: 0 })`
  (~507-514), so the 0.55 loss for >= 15 mm rain
  (`nutrient-timing.ts#ureaIncorporationEfficacy` ~304-330) can never fire;
  the unincorporated result is always 0.8, and omitting `incorporationPlanned`
  skips even that. `ureaIncorporationEfficacyFromHistory`
  (nutrient-timing.ts ~106-126) has no production caller.
- Impact: an agent that declares no incorporation is charged a fixed 20%
  volatilization regardless of rain, and one that says nothing is charged 0%.
  The rain-aware branch the docs describe is dead.
- Fix: call `ureaIncorporationEfficacyFromHistory` at settlement with the
  field's rain history and the application day; make the omission of
  `incorporationPlanned` resolve to the actual operation record rather than 1.

### F7. Time basis is fixed for the three N rates but not for the rest of the N path

- Evidence: (a) soil temperature still relaxes 0.3 of the gap on every tick
  (`soil.ts#updateSoilWithFlux` ~570-574), so a quarter-day day approaches air
  temperature by `1 - 0.7^4 = 76%` instead of 30%, and that temperature drives
  both mineralization and denitrification; (b) the per-cell organic-matter
  credit is `0.125 kg/ha` per tick (`spatial-nutrients-spray-health.ts`
  ~361-364, `grid-tick.ts` ~877) while `lat.md/nutrient-herd-detail.md` calls it
  per day; (c) the ponded-water credit is
  `(drainageRateMmPerHour * hoursScale) / 24` (soil.ts ~586-589), i.e. a
  per-hour rate divided by 24 before being passed as a mm/day drainage amount.
- Impact: soil warms/cools up to 2.5x too fast per day (warping the two N
  process rates the H1 fix just corrected), the OM credit is 4x the documented
  daily figure, and ponding is barely credited.
- Fix: scale the temperature relaxation
  (`hours === undefined ? 0.3 : 1 - 0.7 ** (hours/24)`), scale or relabel the
  OM credit, and convert the ponding credit with explicit units
  (`drainageRateMmPerHour(texture) * hours` if the table is hourly).

### F8. No forward-looking N-loss warning (was M2 - Partially resolved)

- Evidence: `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts`
  now raises `soil:wfps:<field>` once `wfps > DENITRIFICATION_ONSET_WFPS`
  (~1231-1240) with `enablingTool: get_drainage_risk`, and it is merged into
  the observation alerts (`observe-views.ts` ~5089, `observe.ts` ~4676+).
  But the alert is current-state only - no forecast rain band, nitrate level or
  expected loss - and `get_drainage_risk` (observability.ts ~2449-2517)
  publishes WFPS and drainage facts, not an N-loss projection.
- Impact: the agent is told it is already anaerobic, not that tomorrow's rain
  will push it there; there is no single read that says "expect N loss".
- Fix: add a `soil:n-loss-risk:<field>` alert that combines the published
  forecast band (`forecastBandDay` / `publishedForecastBand`), WFPS and nitrate,
  names a drainage/cover action, and add the same projection to
  `get_drainage_risk`.

## Low

### F9. `fallPlan` is accepted by the schema but silently ignored

- Evidence: `src/farmbench/tools/input-schema-fallbacks.ts` declares
  `fallPlan`/`fall_plan` objects (~1709-1732) and the generated per-tool surface
  admits them on `fertilise_field` and `plant_field`; no handler reads them
  (grep: only `cornNitrogenRecommendation` consumes `fallPlan`, and it is not
  on those tools' read path), and they are not echoed in `ignoredArgs`
  (`registry-work-orders.ts` ~1364-1382, ~1909-1912).
- Impact: violates the documented ignored-argument policy
  (`lat.md/tool-domains.md#Schema fallbacks#Ignored argument policy`): an agent
  sending `fallPlan` believes the inhibitor/spring-rain inputs were applied.
- Fix: read `fallPlan` in `createFertilizerWorkOrder` (merge it into the
  `fallNitrogenOrderCheck` inputs) or drop it from those tools' schemas and
  echo it in `ignoredArgs`.

### F10. Drainage observation drifts from settlement

- Evidence: the `DRAINAGE_NIGHT` notice says tile drainage is "charged once
  through the soil-water flux" (agronomy-field-weather.ts ~327-348) while
  drainage settles on every quarter-day tick and only the night sample is
  reported. `get_drainage_risk` projects blowout probability without the storm
  multiplier (observability.ts ~2470-2473) that the nightly roll applies
  (`blowoutProbabilityForField({ ..., storm: true })`,
  agronomy-field-weather.ts ~174-179).
- Impact: an agent reading the notice believes one posting per day and an
  agent reading the risk tool underrates storm blowouts.
- Fix: reword the notice to "night sample; drainage settles every tick", and
  pass `storm: true` (with the day's wind) in the risk projection or label it
  a calm-day figure.

### F11. `get_nutrient_status` is the named orientation read but omits the mineral-N split and WFPS

- Evidence: `getNutrientStatus` publishes `soil: { nitrogenKgHa,
  phosphorusKgHa, potassiumKgHa, ph }` (observability.ts ~2629-2634) - total N
  only - while `get_field_status` (~589-674) publishes WFPS and the drained
  state, and `get_nitrogen_balance` holds the nitrate split. The usable
  split is discoverable only through a low-severity alert
  (`nutrient:status:<field>`, observe-alerts.ts ~1271).
- Impact: the tool an agent would naturally call to orient on N does not show
  what the loss model acts on, and the only pointer to the balance tool is a
  low-severity alert.
- Fix: add `nitrateNitrogenKgHa`, `ammoniumNitrogenKgHa`,
  `waterFilledPoreSpace` and an `enablingTool: 'get_nitrogen_balance'` pointer
  to `getNutrientStatus`, or merge the two reads.

### F12. The nitrogen process ledger is run-to-date, not seasonal (was L2 - Still present)

- Evidence: `src/farmbench/engine/soil.ts#postNitrogenProcessFlux` (~1113-1126)
  accumulates into `SoilState.nitrogenProcessLedger` with a `tickKey` de-dupe;
  nothing resets it at year rollover (the ledger is only ever accumulated,
  never cleared), and `getNitrogenBalance` labels the fields
  `seasonMineralizedKgHa`/`seasonDenitrifiedKgHa`/`seasonLeachedKgHa`
  (observability.ts ~2714-2720).
- Impact: in a multi-year run the "season" totals are lifetime totals and
  `processEvents` grows without bound; an agent cannot reconcile one season.
- Fix: reset the ledger on year rollover (or rename the fields
  `runToDate*`) and add per-year fields; publish the reset rule in
  `get_nitrogen_balance`.

## Checked and working

- Warm/wet mineralization and saturated denitrification really move the N
  pools, and `nutrientMassBalance` is asserted inside `updateSoilWithFlux` on
  every tick (soil.ts ~658).
- Leaching nets out denitrification so the same kg is never lost twice
  (`nitrateLeachingKgHa` ~512-516).
- `SOIL_NITROGEN_BASELINES` seeds per-texture pools consistently with
  `createSoil` (~103-146, ~191-217).
- The `soil:wfps` alert, the field WFPS readout and the settlement gate all
  agree once F4 is fixed (alert and settlement already share 0.5).
