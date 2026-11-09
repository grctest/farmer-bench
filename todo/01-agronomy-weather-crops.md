# Weather, agronomy, nutrients and specialty crops — M5

Scope: weather, forecasts, spatial weather, soil, nutrients and tests, phenology,
yield/stress, pests, operations, harvest and drying, root crops, cover crops and
rotations, scripted driver, tile infrastructure, hybrids, timing curves,
nutrient timing, specialty crops, labels and application constraints.

Primary sources:

- `plans/04-agronomy.md`
- `plans/10-weather-events.md`
- `plans/13-content-catalogs.md`
- `plans/15-fs25-reference-data.md`
- `plans/17-implementation-spec.md`
- `plans/24-canonical-spec.md`
- `src/farmbench/catalog/data/crops/`
- `src/farmbench/catalog/data/realism/`
- `src/farmbench/engine/weather.ts`
- `src/farmbench/engine/soil.ts`
- `src/farmbench/engine/soil-test.ts`
- `src/farmbench/engine/phenology.ts`
- `src/farmbench/engine/yield.ts`
- `src/farmbench/engine/pests.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/nutrient-demand.ts`
- `src/farmbench/engine/nutrient-recommendations.ts`
- `src/farmbench/engine/application-constraints.ts`
- `src/farmbench/engine/drying.ts`
- `src/farmbench/engine/harvest*.ts`
- `tests/unit/engine/weather.test.ts`
- `tests/unit/engine/soil-test.test.ts`
- `tests/property/engine/soil.test.ts`
- `tests/unit/engine/drying.test.ts`
- `tests/property/engine/drying.test.ts`
- `tests/unit/catalog/crops.test.ts`

## Implementation pattern in this area

Agronomy is the clearest example of “real code, partial acceptance.” Weather,
GDD, soil mass balance, harvest drydown, drying and several constraint checks
have unit or property tests, but the plan’s calibration tables, per-crop curves,
treatment wiring, specialty-crop chains, and source-backed rates are still missing.

> **Progress update (2026-11-08, continued session):** M5-14 and M5-18 move
> from **Missing** to **Partial** (`tile-drainage.ts`, `timing-curves.ts`).
> M5-06 (vernalization/photoperiod integration), M5-09 (moisture-coupled
> harvest loss), M5-10 (VPD drydown, heat damage, storage value, commercial
> fees), M5-15 (`varieties.ts`) and M5-19 (`nutrient-timing.ts`) remain
> **Partial** with narrowed gaps. No M5 task is **Complete** yet.
>
> **Progress update (2026-11-08, batch 10, core wiring):** M5-06 is now wired
> into the live tick (`agronomy.ts` applies vernalization chilling plus
> photoperiod day length to winter wheat via `effectiveGddForDay`;
> `dayLengthHours`/`chillingHoursSincePlanting` helpers; other crops keep
> byte-identical behavior, golden hashes unaffected). M5-09 is now wired
> into the harvest path (`crop-operations.ts` applies
> `moistureCoupledHarvestLossPct` from profile moisture, safe-moisture max
> and maturity delay instead of neutral factors; one dispatcher expectation
> updated from 160 to 151.04 bu/ac at 24% moisture). Full suite: 636 green.
> Remaining: per-crop curves, treatment economics, rotation behavior, tile
> tick wiring, timing calibration, specialty crops.
>
> **Progress update (2026-11-08, batch 11, core wiring):** planting neutrals
> removed (`plantingFitness` from timing slopes, `seedQuality` from
> germination; soil-class multiplier stays neutral pending calibration).
> Full suite: 636 green.
>
> **Progress update (2026-11-08, batch 12, core wiring):** M5-14 tile
> installation and tick relief are live (`install_tile`, drainage state,
> saturated-field reopening; registry now 99 tools with regenerated
> references). Full suite: 636 green.
>
> **Progress update (2026-11-09, Batch 19, day-to-day-farming closure):** no
> status moves. Thermal/pest/physical/management channels are now wired into the
> live tick (heat/frost stress, 21-day spray-history pest quality, waterlogging;
> `failed` stands with zero NAV and `CROP_FAILED` harvest blocking),
> `spray_field` unblocked with inventory + `sprayer_applicator` cert gating, new
> `irrigate_field`/`terminate_crop` tools, cover-mix plant/terminate with N
> credit, pumpkin repriced per lb and plantable, seed-SKU shop with
> inventory-consuming planting. Still open: per-crop curves and calibration,
> scouting/thresholds/resistance, tillage/residue/erosion consequences,
> forage/hay chain, irrigation equipment/energy gating.

## Tasks

### M5-01 — weather generator
- **Acceptance:** monthly means/variances within tolerance and no discontinuities.
- **Ledger:** historical row claims **Partial**.
- **Code:** deterministic seeded weather, normals, persistence and rain scoring.
- **Tests:** mean, ±0.1/±0.2 °C/mm bands, variance/persistence and deterministic spread.
- **Gap:** extreme events, precipitation-probability calibration, regional-mean conservation and broader climatology remain open.
- **Audit:** **Partial**

### M5-02 — forecast uncertainty
- **Acceptance:** stated probabilities calibrate over 10,000 samples.
- **Ledger:** historical row claims **Partial**.
- **Code:** seeded next-day forecasts and widening confidence bands.
- **Tests:** determinism, horizon sensitivity and a 0.77–0.85 coverage fixture.
- **Gap:** full published-uncertainty calibration and tolerance proof remain open.
- **Audit:** **Partial**

### M5-03 — field-level weather
- **Acceptance:** fields differ while conserving the regional mean in expectation.
- **Ledger:** historical row claims **Partial**.
- **Code:** field-seeded daily weather.
- **Tests:** field determinism and field-identity differentiation.
- **Gap:** mean-conservation proof and hail/frost patchiness are absent.
- **Audit:** **Partial**

### M5-04 — soil water, temperature and trafficability
- **Acceptance:** more rain never increases drought stress; frozen/saturated soil blocks work.
- **Ledger:** historical rows claim **Partial**.
- **Code:** water balance, flux reporting, trafficability, drainage and crop-cover helpers.
- **Tests:** trafficability edges, mass-balance flux and rain/stress metamorphic tests.
- **Gap:** hydraulic effects, compaction dynamics, calibrated infiltration/ET/temperature and broader calibration remain provisional.
- **Audit:** **Partial**

### M5-05 — nutrients, tests and manure application
- **Acceptance:** pool mass balance and nitrogen monotonicity.
- **Ledger:** historical row claims **Partial**.
- **Code:** N/P/K pools, application and loss paths, soil-test model, manure profiles, IDW raster, MRTN credit.
- **Tests:** balance, nitrate/leaching, application windows, composite and turnaround checks.
- **Gap:** source URLs, multiplier/raster/texture assumptions, split-profile Darcy flow, $\mathrm{Ca/Mg/Na/CEC}$, polygons/kriging, organic-matter/legume credits, MMP enforcement and alfalfa fixation all remain open or provisional.
- **Audit:** **Partial**

### M5-06 — phenology
- **Acceptance:** per-crop golden curves and maturity on typical weather.
- **Ledger:** historical rows claim **Partial**.
- **Code:** base/upper GDD caps, staging, daily quality accounting, `effectiveGddForDay` and `advanceStandDayWithClimate`, plus live-tick wiring in `agronomy.ts` (winter-wheat vernalization/photoperiod via `chillingHoursSincePlanting`/`dayLengthHours`; other crops unchanged).
- **Tests:** stage, bounds, warming/GDD and stage monotonicity.
- **Gap:** maturity scale is unresolved and golden curves are absent.
- **Audit:** **Partial**

### M5-07 — stress and yield
- **Acceptance:** metamorphic relations, catalog-max bounded yield and USDA-like ranges.
- **Ledger:** historical row claims **Partial**.
- **Code:** bounded water, nitrogen, heat, frost, waterlogging and lodging helpers, plus live planting wiring (`crop-operations.ts`: `plantingFitness` from timing slopes with `corn_early` fallback, `seedQuality` from germination vs soil temperature; soil-class multiplier stays neutral pending calibration).
- **Tests:** quality bounds and validator checks.
- **Gap:** the active harvest path is now multi-channel (water, nutrient,
  thermal, pest, physical, pollination); per-crop economics integration,
  calibration and golden crops remain absent. Named varieties modulate GDD
  target, yield, germination cold floor, and water/pest sensitivity weights.
- **Audit:** **Partial**

### M5-08 — weeds, pests and disease
- **Acceptance:** untreated versus treated scenarios produce expected loss bands.
- **Ledger:** no ledger claim under M5-08; related rows describe only the neutral yield path.
- **Code:** pest pressure/efficacy helpers plus spray-history and mechanical-weed
  quality terms wired into the agronomy tick (unsprayed floor 0.55, sprayed or
  weeded 1.0, outbreak floor 0.3 with sprayed ceiling 0.85); `scout_field` exposes
  seeded weed/insect/disease components with a provisional threshold, repeated
  chemistry reduces spray reset (resistance), and drift-flagged sprays lose
  deposit efficacy.
- **Tests:** accumulator math plus `holes-closure` spray end-to-end,
  `round2-holes` weed/contract paths and `round3-holes` scouting/resistance/
  label-violation coverage.
- **Gap:** per-crop drivers, scouting noise and full economic thresholds, seed-bank
  dynamics, treatment economics and label buffer/inversion/rainfast enforcement
  remain absent; over-rate damage is now priced but P/K burn is unwired.
- **Audit:** **Partial**

### M5-09 — operation effects
- **Acceptance:** each operation changes only its claimed state; harvest loss follows moisture and timing.
- **Ledger:** historical combined rows claim **Partial**.
- **Code:** planting (incl. named varieties with trait-weighted yield/stress), harvest (residue + provisional grade, PHI sample-grade dockage), fertilization (plus N acidification, over-rate burn), `apply_lime`, spray (inventory-reserved, cert-gated; over-rate phytotoxicity, wind/bloom violations, resistance counters), irrigation (soil-water credit), terminate/cover-termination, till (failed-stand clearing, residue incorporation, organic matter, compaction relief), mulch/roll (residue reduction), weed (pest relief via history), bale (residue → bedding inventory), and haul-to-elevator work-order effects with public field tools; `moistureCoupledHarvestLossPct` in the harvest path; plus erosion, weed-seedbank, herbicide-carryover and phosphorus-stratification state advanced by the tick/harvest/tillage paths.
- **Tests:** crop-operation, fertilizer/spray work-order and dispatcher creation tests; dispatcher harvest expectation reflects coupled loss (151.04 bu/ac at 24% moisture); `holes-closure` spray/irrigate/terminate plus `round2-holes` residue/bale/till/weed and `round3-holes` burn/drought-kill/lime/label coverage.
- **Gap:** planting depth, calibrated erosion/seedbank/carryover magnitudes, no-till vs tillage indistinguishability beyond residue, seedbed emergence effects and forage/hay chains remain absent. Full label enforcement (buffer/inversion/rainfast/plant-back/RUP) is now wired and tested in `stream-b-markets`.
- **Audit:** **Partial**

### M5-10 — harvest, drydown and drying
- **Acceptance:** mass conservation and model/table-matched moisture behavior.
- **Ledger:** historical row claims **Partial**.
- **Code:** harvest moisture model, drydown ceiling, dry-matter-conserving estimates, dryer estimates, catalog grain-handling data, plus VPD drydown (`vaporPressureDeficitKpa`, `estimateFieldHarvestMoistureWithHumidityPct`), heat-damage realization (`heatDamageShare`), storage valuation (`storageValueCents`) and commercial fee schedules (`commercialDryingFeeCents`).
- **Tests:** drydown monotonic/bounded behavior and dry-matter conservation.
- **Gap:** the weather generator still emits no humidity series, profiles are explicitly unverified, and capacity operations remain open.
- **Audit:** **Partial**

### M5-11 — root crops
- **Acceptance:** crop-specific tests and payout effects from quality and sugar content.
- **Ledger:** no ledger row.
- **Code:** potato and sugar-beet catalog entries only.
- **Tests:** catalog window/identity tests only.
- **Gap:** seed pieces, hilling, defoliation, bulking, skin set, curing, lifter/pile handling and payout effects are absent.
- **Audit:** **Partial**

### M5-12 — cover crops and rotations
- **Acceptance:** rotation metamorphic tests, especially soybean after different preceding crops.
- **Ledger:** no ledger row.
- **Code:** cover-mix plantable as a soil-service cover (terminate grants the
  catalog N credit in kg/ha, no harvest lot) plus nutrient shape helpers.
- **Tests:** shape/flag-presence tests plus `holes-closure` cover plant/terminate.
- **Gap:** rotation disease/yield effects and the required metamorphic tests are absent.
- **Audit:** **Partial**

### M5-13 — scripted crops-only driver
- **Acceptance:** annual cycle, multi-year state preservation and deterministic annual results.
- **Ledger:** historical rows claim **Partial**.
- **Code:** seeded one-field corn/soybean rotation plus layer care, direct-versus-dispatcher parity, CLI scripted-run support; driver now orders real seed SKUs in Evening and plants from inventory (provisional fallback preserved).
- **Tests:** one-to-two-year rotation, rent/flock behavior and hash parity.
- **Gap:** this is not a strictly crops-only or canonical `survivalist` driver; multi-field/crop calendars, broader sales and whole-farm acceptance remain open.
- **Audit:** **Partial**

### M5-14 — tile, wet spots and waterways
- **Acceptance:** drained-versus-undrained metamorphic test and catalog-cost installation work.
- **Ledger:** no ledger row.
- **Code:** `src/farmbench/engine/tile-drainage.ts` (design/installation, catalog-cost install, drainage coefficient, drained waterlogging relief, wet-spot ponding, waterway conveyance, trafficability gain, `tileReopensField`), now wired: `FieldState.drainage`, `install_tile` tool (frozen-ground refusal, reinstall refusal, funds check, structures/cash settlement), and agronomy-tick reopening for saturated tiled fields within one coefficient-day (frozen and over-coefficient stay shut; untiled fields byte-identical).
- **Tests:** none.
- **Gap:** tile blowout, waterway tick effects and the drained-versus-undrained metamorphic test are absent.
- **Audit:** **Partial**

### M5-15 — hybrids and varieties
- **Acceptance:** full-season versus late/cold-stress tradeoff across relative maturity.
- **Ledger:** no ledger row.
- **Code:** `src/farmbench/engine/varieties.ts` (RM/GDD maturities, `rankVarieties` frost-vs-season tradeoff, `germinationFactor`, `maturityDay`) wired into planting (`seedQuality` from germination; `timingSlopeForCrop` alias table) beyond the seed-SKU stub data.
- **Tests:** none; planting fitness/quality are live but untested.
- **Gap:** trait ratings, seed treatments, ordering and availability are absent, and the tradeoff has no acceptance test.
- **Audit:** **Partial**

### M5-16 — per-crop pest and disease complex
- **Acceptance:** untreated, threshold and blanket strategies have expected economic ordering; repeated modes build resistance.
- **Ledger:** no ledger row.
- **Code:** generic pest helper plus unintegrated calibration/resistance helpers and stub catalog.
- **Tests:** generic math only.
- **Gap:** per-crop drivers, scouting noise, thresholds, seed banks, treatment economics and bee hazards are absent.
- **Audit:** **Partial**

### M5-17 — label and application constraints
- **Acceptance:** every constraint refuses with `LABEL_VIOLATION` and a rule reference; drift produces a neighbour complaint.
- **Ledger:** historical row claims **Partial**.
- **Code:** wind, drift, inversion, rainfast, temperature, rates, restricted-use, stage, plant-back, pollinator, buffer, PHI and REI checks.
- **Tests:** constraint behavior and pollinator blocking tests exist.
- **Gap:** the full checker is wired into spray creation (`tools/work-order-label-checks.ts`), plant-back is checked when planting, and three neighbour complaint events exist; remaining gaps are calibrated fine magnitudes, severity/history escalation and full spatial drift geometry.
- **Audit:** **Partial**

### M5-18 — timing and weather-damage curves
- **Acceptance:** per-crop published slopes reproduce within tolerance.
- **Ledger:** no ledger row.
- **Code:** `src/farmbench/engine/timing-curves.ts` (per-crop planting slopes, soil-temperature gating, crusting, frost kill, green snap, flowering heat, shatter and lodging curves).
- **Tests:** none.
- **Gap:** published-slope tolerance proof, calibration and agronomy wiring are absent.
- **Audit:** **Partial**

### M5-19 — nutrient timing and recommendations
- **Acceptance:** overly early fall nitrogen loses more in wet springs; MRTN output matches catalog tables.
- **Ledger:** historical row claims **Partial**.
- **Code:** provisional corn MRTN bands, nitrate-credit half-life, nitrogen recommendation and manure helpers, plus `src/farmbench/engine/nutrient-timing.ts` (fall-anhydrous gating, wet-spring retention, nitrate half-life decay, side-dress rescue, explicit P/K/lime deferrals).
- **Tests:** band, credit-half-life and inspection/manure tests exist.
- **Gap:** bands use two rotations only; calibration, price ratios, fees and deadlines remain open or unconfigured.
- **Audit:** **Partial**

### M5-20 — specialty and root-crop agronomy
- **Acceptance:** each crop reproduces yield and cost bands; rotation intervals raise inoculum.
- **Ledger:** no ledger row.
- **Code:** potato, beet, barley, bean, sunflower and pumpkin nutrient baselines/shapes plus catalog windows.
- **Tests:** only baseline/shape-presence checks were found.
- **Gap:** blight, skin set/curing, canopy sugar, storage, protein rules, quality-linked payout and disease-interval inoculum are absent.
- **Audit:** **Partial**

## Area verdict

Do not treat the agronomy ledger rows as near-complete. The engine correctly
models conserved quantities and several important gates, but Plan 04’s
calibrated agronomy—per-crop curves, treatment economics, rotation behavior,
tile, timing, and specialty crops—is still largely unimplemented.
