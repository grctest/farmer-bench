# Core proposal 02 - Crops, weather, agronomy and drying

> Theme: the biological clock. Modules: `crop-completion`, `weather`, `drying`, `pests`,
> `agronomy`, `field-history`, `perennial-blocks`, `markets`.
> Source: [`gameplay_ux_reports/CORE_BACKLOG.json`](../gameplay_ux_reports/CORE_BACKLOG.json).
> Items: 119 clusters.

## 1. Why this theme

Almost every crop report ends with some version of "the yield model, the weather and the pest
pressure are engine-owned; the UI can only display them". That is correct and should stay true.
The proposals here are therefore rarely "add a model". They are about making an existing model
**reachable, honest and legible**:

- if a number is advisory (degree-day bands, provisional pest pressure), it must be labelled so;
- if a rule can go either way (cold-soil planting allowed with a penalty or blocked), the UI must
  adapt to whichever the engine chose;
- if state crosses a year boundary (harvest, history, seedbank), it must survive save/load.

## 2. Where this sits today

- The field observation (`engine/observe.ts#FieldObservation`) already publishes GDD, soil
  water/temperature, trafficability, vernalization, stand age, cover-mix truth, stone and weed
  decision fields, and pest incident advisories.
- `TurnContext.fields` passes the whole observation through, so the UI can read everything the
  engine publishes; the triage's projection bucket is for the few things it does not publish.
- Drying is a real subsystem (`engine/drying.ts`), and the persisted dryer asset is now
  projected to the equipment desk (`desks.equipment.dryer`).
- Field history is bounded to four seasons and merged from zone histories
  (`engine/field-history.ts`), and rotation acceptance is now projected to the crop desk.
- Weather is seeded and deterministic (`engine/weather.ts`), and the 7-day forecast is in
  `TurnContext.weather.days`.

## 3. Proposals

### P-02-1 Publish the biological model's inputs, not just its outputs `[exposure]`

**Backlog items:** B061, B094, B096, B098, B123, B137, B208, B210, B344, B596, B640, B655,
B254, B214.

**Today:** the UI receives final yields and settlement, but not the components that explain
them (pest suppression, harvest quality/moisture split, pollination). The degree-day band items
(B640, B655) are explicitly advisory-only today.

**Change:** extend the existing per-field observation with a bounded `explain` block:
`{ yieldLimiters: [{factor, magnitudePct, source}], qualitySplit: {moisturePct, testWeight,
damagePct}, pollinationPct? }`. Values come from the same computation that settles the harvest,
never recomputed. Advisory bands carry `advisoryOnly: true` so the UI cannot present them as
settlement.

**Acceptance:** every field of the explain block is produced by the settlement code path in a
test that compares the explain value to the settled value; advisory entries are flagged.

**Risks:** partial observability must still hold - the explain block is inside the same
redaction and observability level as the rest of the observation.

### P-02-2 One harvest summary across the year boundary `[state]`

**Backlog items:** B204, B441, B269, B547, B665.

**Today:** a harvest that crosses the crop-year boundary, cross-year delivery deadlines and
plant-back windows are persisted but not surfaced as a single summary. Reports ask for a year
recap and for history that survives the boundary.

**Change:**

1. Persist a harvest summary record per crop-year (`{fieldId, cropId, acres, bushels, moisture,
   quality, revenueCents, costCents, netCents}`) at completion.
2. Project open contract deadlines that fall in the next year.
3. Keep the four-season history bound and the ordering invariant documented; extend only if
   the rotation preview needs it.
4. Surface plant-back and carryover dates from the existing residue/label state.

**Acceptance:** a December harvest appears in the year recap after rollover; the same field
history reads identically before and after save/load.

### P-02-3 Weather uncertainty is displayed, never smoothed away `[exposure]`

**Backlog items:** B133, B191, B036, B041, B053, B060, B077, B082, B125.

**Today:** the forecast has a confidence band in the engine, and the UI shows a 7-day table.
Stress signals (heat, cold, THI) come from the weather system.

**Change:** display the forecast band (not a point value) wherever a decision depends on future
weather; show the accuracy/bias draw only as a confidence label, never as a hidden factor.
Bloom calendars and drift exposure stay engine outputs.

**Acceptance:** planting/spraying decision surfaces show the band and the uncertainty label;
no UI code computes its own forecast.

### P-02-4 Drying: real batch state and honest moisture signals `[state]`

**Backlog items:** B083, B131, B211, B356, B403, B728, B917, B1000.

**Today:** the dryer asset is projected; there is no persisted batch queue, so the UI can only
show the asset. Moisture-test and pre-bale signals are engine verbs. The moisture-discount
helper must not be shown as applied unless a sale actually consumes it.

**Change:**

1. Persist a drying batch queue (`{batchId, lotId, startMoisture, targetMoisture, hours,
   fuelUsed, status}`) written by `dry_batch` and the Night controller.
2. Project it next to the dryer asset.
3. Verify with a test whether the moisture-discount helper reaches settlement; if not, the UI
   marks it as advisory only.
4. If no pre-bale moisture verb exists, show post-bale moisture and quality instead of promising
   a pre-bale reading.

**Acceptance:** a batch started, progressed and finished survives save/load; the UI never shows
a moisture discount as applied when settlement did not consume it.

### P-02-5 Pest pressure: provisional by construction `[exposure]`

**Backlog items:** B228, B239, B769, B775, B648.

**Today:** the pest profile card (added this session) lists profiles and flags provisional ones.
Shared pathogen pressure between sunflower and dry bean exists in the model; resistance
feedback from sprays is engine state.

**Change:** ensure every provisional profile is labelled wherever it appears (desk, alerts,
triage), and that resistance feedback is visible after a spray. Buyer pricing of a settled lot
stays engine truth.

**Acceptance:** no provisional profile reaches a settlement-facing surface without the label;
a spray updates the resistance record shown to the student.

### P-02-6 Perennial bearing gates are stated, not hidden `[exposure]`

**Backlog items:** B019 (2 reports), B630, B636.

**Today:** the bearing-age gate and horizon are engine rules; whether a block can bear within a run depends on them.

**Change:** show "bears in N years, run horizon M years" on the block card so a student never plants a block that cannot pay back within the run.

**Acceptance:** the block card shows the bearing countdown and whether the horizon reaches it.

### P-02-7 Market close and futures settlement integrity `[state]`

**Backlog items:** B863, B895, B898.

**Today:** the seeded mean-reverting path and seasonal factor set the evening close; margin rates, mark-to-market posting and liquidation enforcement keep cash balanced; delivery rules exist only if futures ever go to delivery.

**Change:** keep the single authority; the futures-curve board (added this session) reads it. Add a test that mark-to-market plus liquidation never leaves cash unbalanced, and document that physical delivery is not implemented unless the engine adds it.

**Acceptance:** a forced liquidation posts exactly once and cash reconciles; the curve board and the close agree.

## 4. Full item inventory

All 119 items in this theme. Items marked `low` confidence deserve a module re-hunt in the core session.

## 5. Cross-theme dependencies

- Harvest summary feeds the sales theme (settlement) and the settlement theme (NAV).
- Field history is shared with the leases/rotation persistence proposal (theme 01).
- Drying depends on storage lots (theme 05).
- Weather uncertainty feeds every decision surface; it is a cross-cutting contract.

## 6. Risks

| Risk | Mitigation |
|---|---|
| Explain block leaks hidden model internals | Bound it to factors the settlement already uses; redaction/observability stay applied |
| Harvest summary changes scoring | Summary is a record, not a score input; golden-run comparison |
| Drying batch state breaks old saves | Optional additive state with a default |
| Advisory bands read as settlement | `advisoryOnly` flag enforced by a test |

## 7. Owner questions

1. Should harvest summaries be per crop-year only, or retained for several years? (Proposal: per
   crop-year, bounded to four like field history.)
2. Is physical futures delivery in scope at all? (Proposal: no; document the refusal.)
3. Should the explain block be visible at every observability level or only where the underlying
   value is visible? (Proposal: same level as the underlying value.)

| Item | Module | Sub-type | Conf | Reports | Bullet |
|---|---|---|---|---|---|
| B019 | perennial-blocks | rules-model | low | 2 (perennial-02-vineyard-grape, perennial-03-peach-orchard) | The bearing-age gate and horizon are engine rules. |
| B214 | agronomy | persistence-lineage | medium | 1 (crops-04-winter-wheat) | Vernalization gating and cross-year stand persistence in the engine. |
| B254 | agronomy | rules-model | medium | 1 (crops-14-alfalfa) | Per-cut GDD windows and stand-age decay must keep coming from the engine (`alfalfaStandAgeFactor`, `alfalfaForageStageForGdd`); the UI can only display them. |
| B596 | agronomy | rules-model | high | 1 (land-09-flower-field-zones) | GDD targets and per-zone advancement for flower crops are engine phenology. |
| B640 | agronomy | rules-model | medium | 1 (pest-01-corn-rootworm) | Rootworm pressure math, degree-day accumulation and the 550-degree-day band (advisory-only today). |
| B655 | agronomy | rules-model | medium | 1 (pest-05-fusarium-head-blight) | Pressure math, flowering-stage gating and the 400-degree-day band (advisory-only today). |
| B061 | crop-completion | rules-model | medium | 1 (animals-09-honey-bees) | Crop yield effects are engine seam rules; the UI shows the resulting change. |
| B065 | crop-completion | scheduler-night | medium | 1 (animals-10-fish-pond) | Harvest work-order resource binding is a scheduler/worker system detail. |
| B085 | crop-completion | rules-model | medium | 1 (automation-07-egg-collector) | The 0.08 dozen/head yield, condition decay and power gating are engine rules. |
| B094 | crop-completion | rules-model | medium | 1 (beneficial-01-lady-beetle) | Pest-pressure modelling, suppression arithmetic and the harvest-quality link are core-owned; the UI can present only the provisional band and observed outcomes. |
| B096 | crop-completion | settlement-nav | medium | 1 (beneficial-02-lacewing) | Suppression math, pest-pressure modelling and harvest settlement live in the core; the UI presents the provisional band and observed outcomes. |
| B098 | crop-completion | settlement-nav | medium | 1 (beneficial-03-parasitic-wasp) | Suppression, pest pressure and harvest settlement are core-owned; the UI displays the provisional band and observed results. |
| B1077 | crop-completion | rules-model | medium | 1 (59-florist-direct-bunch-farmer) | Storage decay and vase life come from the postharvest systems; the UI shows remaining days and condition. |
| B123 | crop-completion | settlement-nav | medium | 1 (contractors-01-custom-combine-harvest) | Harvest quality and moisture rules are engine-owned; the UI reflects them in the settlement rather than recomputing them. |
| B137 | crop-completion | rules-model | medium | 1 (contractors-07-custom-tillage) | Residue decomposition, compaction, erosion and the real effect of tillage on yield are engine-owned. This prompt asks only that the player sees an honest seedbed report. |
| B141 | crop-completion | rules-model | medium | 1 (contractors-08-custom-planting) | Whether a cold-soil planting is allowed with a yield penalty or fully blocked is a core rule; the UI adapts to either. |
| B204 | crop-completion | persistence-lineage | medium | 1 (crops-01-corn) | Cross-year save semantics for harvests that cross the season boundary. |
| B208 | crop-completion | rules-model | medium | 1 (crops-02-corn-early) | Market pricing for the earlier harvest window. |
| B210 | crop-completion | rules-model | low | 1 (crops-03-soybean) | Pollination modeling for a light-dependent crop. |
| B215 | crop-completion | rules-model | medium | 1 (crops-04-winter-wheat) | `year_offset` harvest scheduling and Day-365 save semantics. |
| B217 | crop-completion | rules-model | medium | 1 (crops-04-winter-wheat) | The grain-handling profile and market pricing. |
| B219 | crop-completion | rules-model | low | 1 (crops-05-oats) | The nurse-crop interaction model. |
| B221 | crop-completion | rules-model | low | 1 (crops-05-oats) | Feed and food market pricing. |
| B223 | crop-completion | rules-model | medium | 1 (crops-06-sorghum) | The 56 lb/bu grain-handling profile and storage spoilage model. |
| B224 | crop-completion | rules-model | low | 1 (crops-06-sorghum) | Market pricing for sorghum and the corn comparison. |
| B229 | crop-completion | tool-contract | low | 1 (crops-07-sunflower) | Specialty oil contract terms and market pricing. |
| B231 | crop-completion | rules-model | medium | 1 (crops-08-canola) | The tiny-seed stand, crusting and shatter models. |
| B233 | crop-completion | rules-model | low | 1 (crops-08-canola) | Pollination and specialty oil terms. |
| B234 | crop-completion | rules-model | medium | 1 (crops-09-pumpkin) | The strongest-pollination yield model. |
| B235 | crop-completion | rules-model | low | 1 (crops-09-pumpkin) | The produce holding and chilling-injury model. |
| B236 | crop-completion | settlement-nav | low | 1 (crops-09-pumpkin) | Contract-gated settlement and direct-market pricing. |
| B241 | crop-completion | rules-model | low | 1 (crops-10-dry-bean) | Market pricing for dry beans. |
| B245 | crop-completion | rules-model | low | 1 (crops-11-barley) | Malting and feed market pricing. |
| B248 | crop-completion | settlement-nav | low | 1 (crops-12-potato) | Contract-gated settlement and potato market pricing. |
| B249 | crop-completion | rules-model | low | 1 (crops-12-potato) | The mandatory next-season tillage rule in the engine. |
| B250 | crop-completion | rules-model | low | 1 (crops-13-sugar-beet) | The sugar/tare quality model and clamp storability. |
| B251 | crop-completion | settlement-nav | low | 1 (crops-13-sugar-beet) | Cooperative contract settlement and the value-factor cap. |
| B253 | crop-completion | rules-model | low | 1 (crops-13-sugar-beet) | The mandatory next-season plow rule. |
| B261 | crop-completion | rules-model | low | 1 (crops-16-cut-flowers) | The cut counter must be published in field status for the four-cut UI to be truthful. |
| B262 | crop-completion | rules-model | low | 1 (crops-16-cut-flowers) | A hard cooling gate immediately after cutting is a core guarantee; without it the UI can warn but cannot enforce. |
| B266 | crop-completion | rules-model | low | 1 (crops-17-ornamental-sunflower) | The pollination-boost response and the bloom-stage cut gate must be live mechanics, not notices. |
| B309 | crop-completion | rules-model | medium | 1 (equipment-06-combine-class9) | Grain receiving and wet-holding clocks are server-side. |
| B340 | crop-completion | rules-model | medium | 1 (equipment-15-planter-16row) | The exact emergence, population-error, compaction and crop-yield math are engine-owned. |
| B348 | crop-completion | rules-model | medium | 1 (equipment-17-chisel-plow-12ft) | The exact residue-incorporation, compaction-relief and seedbed math, fuel burn and crop-yield response are engine-owned. |
| B350 | crop-completion | rules-model | medium | 1 (equipment-18-field-cultivator-15ft) | The exact seedbed-quality, weed-flush, residue and yield math, fuel burn and crop response are engine-owned. |
| B352 | crop-completion | rules-model | medium | 1 (equipment-19-subsoiler) | The exact compaction-relief, root-uptake and yield response, fuel uplift and draft math are engine-owned. |
| B361 | crop-completion | rules-model | medium | 1 (equipment-22-mulcher) | The exact biomass-N, residue, establishment-bonus and yield math, fuel burn and cover growth are engine-owned. |
| B364 | crop-completion | persistence-lineage | medium | 1 (equipment-23-stone-picker) | Today stone removal is consumed by harvest dockage; a potato bruise/blight-quality effect should be shown only if the engine actually consumes persisted stone state. Do not promise a quality change the simulation does not model. |
| B371 | crop-completion | rules-model | medium | 1 (equipment-25-mechanical-weeder) | The exact weed pressure, seedbank, crop-injury and yield math, fuel burn and weed growth are engine-owned. |
| B373 | crop-completion | rules-model | medium | 1 (equipment-26-row-hoe) | The exact weed removal, crop injury, yield and fuel math are engine-owned. |
| B522 | crop-completion | rules-model | medium | 1 (input-01-nitrogen-fertilizer) | Harvest-to-nutrition attribution requires engine result data; if the run report does not expose it, the UI cannot invent it. |
| B526 | crop-completion | rules-model | medium | 1 (input-02-phosphate-potash-fertilizer) | Harvest-to-removal attribution depends on engine result data. |
| B534 | crop-completion | rules-model | medium | 1 (input-04-compost) | Harvest-to-amendment attribution depends on engine result data. |
| B589 | crop-completion | settlement-nav | high | 1 (land-07-field-zones) | Soil sampling, zone soil derivation, yield-potential effect on harvest and zone NAV are engine models. |
| B707 | crop-completion | settlement-nav | medium | 1 (seams-04-soil-test-nitrate-credit-recommendation) | Turnaround randomness, composite math, sampling-condition rules, credit decay, recommendation math, nutrient uptake and yield/quality settlement are engine-owned. |
| B730 | crop-completion | settlement-nav | high | 1 (sensor-04-yield-monitor) | Harvest yield settlement is owned by the crop system; the monitor observes it but cannot change it. |
| B764 | crop-completion | rules-model | medium | 1 (water-07-pivot-irrigation-field-seam) | Soil-water response and crop yield effects are engine models. |
| B772 | crop-completion | persistence-lineage | medium | 1 (weed-02-herbicide-carryover) | Injury to a planted crop from carryover is engine yield modelling. |
| B780 | crop-completion | settlement-nav | medium | 1 (wildlife-01-deer) | Crop loss reaching yield or lot quality is engine settlement (`wildlife.ts:522-531`). |
| B921 | crop-completion | rules-model | medium | 1 (15-mycotoxin-phi-downgrade-farmer) | PHI enforcement at harvest and the residue-test outcome model. |
| B083 | drying | rules-model | medium | 1 (automation-06-grain-dryer-controller) | Drying rates, fuel consumption, heat damage and mycotoxin risk are engine rules. |
| B1000 | drying | rules-model | medium | 1 (40-malting-barley-settlement-farmer) | Lab sampling turnaround and drying physics are engine rules. |
| B131 | drying | rules-model | medium | 1 (contractors-05-custom-baling) | Hay-curing, moisture and spoilage math, and whether a baling hire produces real feed inventory, are engine-owned; the UX can only promise that whatever happens is shown honestly. |
| B211 | drying | rules-model | medium | 1 (crops-03-soybean) | The calibrated drydown/equilibrium-moisture model and the 60 lb/bu oilseed profile. |
| B356 | drying | rules-model | medium | 1 (equipment-20-baler-hay-equipment) | A moisture-test verb and pre-bale moisture signal must come from the engine; if they are not live, show post-bale moisture and quality as read-only feedback instead of a fake gauge. |
| B403 | drying | tool-contract | medium | 1 (equipment-35-grain-dryer) | The automation purchase schema may not carry dryer-specific targeting; that is a core schema dependency. |
| B728 | drying | rules-model | medium | 1 (sensor-03-rain-gauge) | Moisture and forecast truth belong to the probe and station; this prompt only points at them. |
| B917 | drying | rules-model | medium | 1 (14-moisture-shrink-drying-farmer) | Whether the published moisture-discount helper reaches a sale; if it has no live caller, the UI must not show it as an applied discount. |
| B256 | field-history | rules-model | medium | 1 (crops-14-alfalfa) | The rotation quality bonus is engine-side; the UI can only preview it once it is exposed. |
| B269 | field-history | persistence-lineage | high | 1 (crops-18-corn-soybean-rotation-seam) | Field history persistence beyond the current four-season window and the rotation acceptance/bonus are server-side state. |
| B441 | field-history | persistence-lineage | medium | 1 (finance-06-forward-marketing-contract) | Cross-year delivery deadlines must be visible for open contracts. |
| B547 | field-history | persistence-lineage | medium | 1 (input-08-crop-protection) | Label rules, PHI/REI/buffer enforcement, resistance factor, carryover dates and drift tolerance are engine-owned. |
| B665 | field-history | persistence-lineage | medium | 1 (pest-08-waterhemp) | Seedbank and resistance models, carryover plant-back windows. |
| B863 | markets | rules-model | high | 1 (01-seasonal-price-path-farmer) | The seeded mean-reverting path and seasonal factor that set the evening close (`engine/markets.ts#seasonalMarketFactor`); the UI can display them but cannot create them. |
| B895 | markets | settlement-nav | high | 1 (09-futures-margin-liquidation-farmer) | The margin rates, mark-to-market posting and liquidation enforcement that keep cash balanced (`engine/markets.ts`, `engine/market-system.ts`). |
| B898 | markets | settlement-nav | medium | 1 (09-futures-margin-liquidation-farmer) | Delivery and physical-settlement rules, if futures ever go to delivery. |
| B630 | perennial-blocks | rules-model | low | 1 (perennial-01-apple-orchard) | Whether a block can bear within a run is set by the bearing-age rule and the horizon. |
| B636 | perennial-blocks | rules-model | low | 1 (perennial-04-cherry-orchard) | The five-year bearing gate and horizon are engine rules. |
| B228 | pests | rules-model | medium | 1 (crops-07-sunflower) | Shared pathogen pressure between sunflower and dry bean. |
| B239 | pests | rules-model | medium | 1 (crops-10-dry-bean) | The shared Sclerotinia pathogen model across sunflower and dry bean. |
| B344 | pests | rules-model | high | 1 (equipment-16-pull-type-sprayer-60ft) | The exact pest/disease pressure model, efficacy haircut, drift model, residue decay and yield response are engine-owned. |
| B648 | pests | rules-model | low | 1 (pest-02-soybean-aphid) | Buyer pricing of the settled lot across outlets. |
| B769 | pests | rules-model | low | 1 (weed-01-weed-seedbank) | Resistance feedback from sprays is engine state. |
| B775 | pests | tool-contract | low | 1 (weed-03-weed-resistance) | Tool economics and stage legality are engine rules. |
| B036 | weather | rules-model | medium | 1 (animals-03-beef-cow-calf) | Pasture growth, THI weather and predation come from environmental systems. |
| B041 | weather | rules-model | high | 1 (animals-04-feedlot-cattle) | THI weather and storm/power events come from environmental systems. |
| B053 | weather | rules-model | medium | 1 (animals-07-dairy-cow) | Heat and cold stress come from the weather system; the UI displays the signal. |
| B060 | weather | rules-model | medium | 1 (animals-09-honey-bees) | Bloom calendars, weather and drift exposure come from environmental systems. |
| B077 | weather | rules-model | high | 1 (automation-04-ventilation-controller) | Barn temperature, humidity and frost come from the weather system. |
| B082 | weather | rules-model | medium | 1 (automation-05-irrigation-controller) | Soil moisture and weather come from the environmental systems. |
| B1003 | weather | rules-model | medium | 1 (41-value-added-goods-farmer) | Cold-chain and storage-temperature modelling are engine rules; the UI only shows resulting shelf life. |
| B1051 | weather | settlement-nav | medium | 1 (53-solar-wind-electricity-farmer) | Weather-linked generation would require engine work connecting daily radiation/wind to settlement; the UX only shows weather honestly. |
| B125 | weather | rules-model | medium | 1 (contractors-02-custom-spraying) | Label, residue, weather and pollinator rules are engine-owned; the UI presents their decisions and never bypasses them. |
| B133 | weather | rules-model | medium | 1 (contractors-05-custom-baling) | Weather forecast precision is a simulation dependency; the UI must show uncertainty rather than pretend certainty. |
| B170 | weather | rules-model | medium | 1 (contractors-18-insurance-adjuster) | Loss estimation, coverage math, weather triggers and adjuster timing are engine-owned; the UX presents their results. |
| B191 | weather | rules-model | medium | 1 (contractors-24-paid-weather-service) | The weather simulation and the accuracy/bias draw. |
| B274 | weather | rules-model | medium | 1 (energy-01-solar-array) | Site condition loss, storm damage and decommission discharge are engine-side. |
| B278 | weather | rules-model | medium | 1 (energy-02-wind-turbine) | Site condition, storm damage and decommission discharge are engine-side. |
| B310 | weather | compliance | medium | 1 (equipment-07-grain-truck-25t) | Axle/GVW limits, frost restrictions and exemption rules are engine/compliance logic. |
| B317 | weather | rules-model | medium | 1 (equipment-09-skid-loader) | Structure condition, storm-damage cap, spoilage contributions and resale are server-side. |
| B379 | weather | rules-model | high | 1 (equipment-28-potato-planter-4row) | Potato emergence and stand modelling (soil temperature, crusting, frost) lives in the engine; the UI can only present what the engine exposes. |
| B387 | weather | rules-model | medium | 1 (equipment-30-beet-defoliator-lifter) | Clamp frost-loss modelling and delivery windows are engine-side. |
| B390 | weather | rules-model | medium | 1 (equipment-31-grain-header-20ft) | Weather-derived loss inputs and lodging modelling are engine-side. |
| B393 | weather | rules-model | medium | 1 (equipment-32-corn-header-8row) | Lodging and weather loss inputs are engine-side. |
| B405 | weather | rules-model | medium | 1 (equipment-36-barn-and-machine-shed) | Storm/flood damage math and structure failure rules live in the engine. |
| B409 | weather | rules-model | medium | 1 (equipment-37-fuel-tank-and-water-system) | Water-system failure and storm/flood damage are engine-side. |
| B476 | weather | rules-model | medium | 1 (infra-01-ditch) | Storm and flood damage must target infrastructure assets in the engine. |
| B480 | weather | rules-model | medium | 1 (infra-02-culvert) | Weather events must target infrastructure assets and respect protection. |
| B591 | weather | rules-model | medium | 1 (land-07-field-zones) | Per-zone weather and microclimate come from the weather system; the UI displays them. |
| B594 | weather | rules-model | medium | 1 (land-08-field-rotation-history) | Weather and per-zone environmental effects come from the simulation; the UI attributes them, it does not compute them. |
| B616 | weather | rules-model | high | 1 (manure-03-manure-stockpile) | Storm runoff is a weather-driven engine effect; the UI can warn but not compute it. |
| B631 | weather | rules-model | high | 1 (perennial-01-apple-orchard) | Frost and chilling come from the weather system; the UI displays the signal. |
| B633 | weather | rules-model | high | 1 (perennial-02-vineyard-grape) | Frost and chilling come from the weather system. |
| B634 | weather | rules-model | high | 1 (perennial-03-peach-orchard) | Frost exposure and hardiness come from the weather and water-rights systems; the UI shows the signal. |
| B637 | weather | rules-model | high | 1 (perennial-04-cherry-orchard) | Weather-driven chilling and frost come from the simulation. |
| B639 | weather | rules-model | high | 1 (perennial-05-strawberry-planting) | Frost exposure for tender crops comes from the weather and water-rights systems. |
| B714 | weather | rules-model | medium | 1 (seams-08-crop-insurance-evidence-indemnity) | Weather/crop-loss events come from the environmental and crop systems; acreage reports from the FSA filing system. |
| B760 | weather | rules-model | high | 1 (water-06-tile-drainage-system) | Storm intensity and soil temperature come from the weather engine. |
| B808 | weather | rules-model | medium | 1 (workers-06-logistics-driver) | Road distance, axle and GVW enforcement, frost-season dates, queue draws and the exact exemption radius are engine rules. The UX displays and explains them. |
