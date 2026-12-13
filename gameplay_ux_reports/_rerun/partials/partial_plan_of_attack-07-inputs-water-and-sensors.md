# Partial plan of attack - Inputs, water & sensors

> Scope: the 23 partially-supported reports grouped because they share the input purchase/application forms, the Water desk, the field detail card and the Info desk instrument tables. Parent plan: `PLAN_OF_ATTACK.md`.

## Wave status (2026-12-13)

- **Delivered in the wave run** (per the wave report): amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open in this area**: No area report is below Partially supported. Sensor sparkline history, water-right acquisition detail and the remaining input-market `[L]` items are still open.
- **Verified state:** the ledger now reads 697 partially supported, 28 not supported, 13 needs core work, 0 fully supported, so this doc's remaining items are still live.

## Why these belong together

Every one of these reports follows the same player loop: buy an input or instrument, apply/install it on a field, read the effect on a gauge or desk, then see the outcome at harvest. They all fail the same way - the engine already models rate, retention, runoff, drought cut, sensor noise and amendment persistence, but the dashboard hides the decision inputs behind Expert JSON and never renders the price, unit, band or reason. One input card, one guided form, one water view and one instrument hub improve all 23 at once.

## Reports covered (23)

- Inputs & amendments (10): `plan-prompt/input-01-nitrogen-fertilizer.md`, `plan-prompt/input-02-phosphate-potash-fertilizer.md`, `plan-prompt/input-03-lime.md`, `plan-prompt/input-04-compost.md`, `plan-prompt/input-05-biochar.md`, `plan-prompt/input-06-biologicals.md`, `plan-prompt/input-07-seed-and-varieties.md`, `plan-prompt/input-08-crop-protection.md`, `plan-prompt/inputs-09-flower-seed-and-plugs.md`, `plan-prompt/input-12-diesel.md`
- Sensors & information feeds (6): `plan-prompt/sensor-01-soil-moisture-probe.md`, `plan-prompt/sensor-02-farm-weather-station.md`, `plan-prompt/sensor-03-rain-gauge.md`, `plan-prompt/sensor-04-yield-monitor.md`, `plan-prompt/sensor-05-market-data-terminal.md`, `plan-prompt/sensor-06-prepaid-subscription-feeds.md`
- Water & irrigation (7): `plan-prompt/water-01-domestic-well.md`, `plan-prompt/water-02-river-surface-right.md`, `plan-prompt/water-03-water-right-acquisition.md`, `plan-prompt/water-04-irrigation-window-and-energy.md`, `plan-prompt/water-05-frost-and-winterisation.md`, `plan-prompt/water-06-tile-drainage-system.md`, `plan-prompt/water-07-pivot-irrigation-field-seam.md`

## Shared gaps

- **The shop cannot sell.** `shop-dialog.tsx` lists name and category only - no price, unit, stock or purpose - and `Order` opens a form with no quantity field while the handler rejects a zero quantity. This repeats in input-01/-02/-03/-04/-05/-07/-12 and inputs-09.
- **The guided form asks for nothing.** `action-catalog.ts` declares no decision inputs for fertilise, lime, amend, plant, spray or water-right actions, so `deriveInputs` yields only the field target and product/rate/stage/amendment/lot/variety sit in the Expert JSON drawer (`action-dialog.tsx`). Named in input-01/-03/-04/-05/-06/-07/-08 and water-03.
- **Gauges are numbers without agronomy.** The Crop desk N/P/K/pH gauges (`input-plan.ts`, `crop-desk.tsx`) can show a band only if `get_field_status` publishes one; it publishes bare soil values (`observability.ts:590-600`), so no `low / on target / high` word ever appears (input-01, input-02, input-03).
- **Engine facts are computed, projected, then unread.** `waterService` and `irrigationWindowAdvice` (`observe-alerts.ts:3296-3440`) are fully projected yet no water component reads them; the same holds for amendment profiles and caps, sensor advice, tile condition/effective drainage/outlet, and `availableSubscriptions` (water-01/-04/-06/-07, sensor-01/-06, input-04).
- **Refusals arrive as codes.** `language.ts` has no copy for `population_out_of_band`, `SEED_LICENSE_REQUIRED`, `LABEL_VIOLATION`, `LIME_SPREADER_REQUIRED`, `TANK_CAPACITY`, `WATER_RIGHT_EXPIRED` or `SOURCE_UNAVAILABLE_DROUGHT`, and `glossary.ts` has no nutrient, water or sensor entries (input-02/-03/-04/-07/-08/-12, water-03).
- **The field is not the home of anything.** The field card (`selected-entity.tsx:13-42`) shows crop, stage and acres only - no sensor chip, amendment chip, water chip or stage-weight badge - and none of these appear on the map tile.
- **The loop never closes at harvest.** Nutrition, amendment effect, variety performance and irrigation outcome are settled in the engine but absent from the lot report and season recap (`season-recap.ts:295-303`) - input-01/-04/-07, water-04, sensor-04.
- **Expiry is an alert, not a decision.** Compost/biochar expiry, water-right expiry and feed lapse give a notice but no `Renew` / `Let it lapse` with the product and field pre-chosen (input-04, input-05, water-03, sensor-06).

## Shared foundations (build once)

- **Input catalogue projection** (`observation.ts:1168-1177` in `src/_elysia/app/src`): product price, unit, stock, supplier and purpose for every input, fuel and sensor - one shop card and quantity sheet consumes it.
- **Guided decision fields** (`src/_astro/src/game/action-catalog.ts` + `action-dialog.tsx`): a declared per-action list of decision inputs with unit, default, range and help text; Expert JSON remains the escape hatch.
- **Field status bands** (`get_field_status` in `src/_elysia/app/src` -> `nutrientGauges` / `phStatus` in `src/_astro/src/game/input-plan.ts`): stage target for N, sufficiency for P/K, band for pH, plus MRTN and credit breakdown.
- **Typed water view** (`waterService` + `irrigationWindowAdvice` from `src/farmbench/engine/observe-alerts.ts`): one projection feeding the source dossier, the planner, the pass-wizard checks and the sensor advice card.
- **Instrument registry** (`src/_astro/src/game/sensor-plan.ts` + `info-desk.tsx`): one `FieldSensorView` per installed device, reused by the field Sensors strip, the shop cards, the Info hub and the read badges.
- **Amendment profile slice** (`soil-amendments.ts:28-75` into `TurnContext`): profile, duration, caps and penalty shared by the amendment drawer, the picker and the harvest line.

## Plan of attack

### Phase 1 - One input decision surface (P0)

Do this first: eight of the ten input reports and the sensor purchases all block on the same shop card and the same empty guided form. Fixing those two surfaces makes every later item a readout instead of a workaround.

- `[M] Shop input product card + order sheet` - price, unit, stock, purpose and supplier on the card; `Order` opens a quantity sheet with running total, `Max` and delivery day. Serves: all 10 input reports, plus the sensor rows in Phase 3.
- `[M] Guided decision fields` - product, rate, stage, method, amendment, seed lot, variety, population, depth and nozzle rendered as unit-labelled controls with defaults, instead of Expert JSON. Serves: all 10 input reports, water-07.
- `[S] Nutrient gauge bands` - N stage target, P/K sufficiency, pH band, status word, MRTN band and the credit line `Soybean 40 · Organic matter 30 · Cover 38`. Serves: input-01, input-02, input-03.
  - Gauge reads `118 lb/ac · below target 135-160 · low`, the band edges as ticks, and the source of each number (soil test, credit, stage target).
  - P/K card moves from the farm-wide panel to the field being worked, with last season's removal beside the bank.
  - pH gauge gains the 6.8 ceiling marker and the `extra lime is wasted` note.
- `[M] Amendment drawer + comparison picker` - active rows with profile (`+4% uptake · +8% water · 18 kg/ha N`), `Day 20 of 365` duration bar, `3 of 6 slots · uptake 1.06 of 1.20`, `Renew / Let it lapse`, and a four-product compare table with a `best for` line each. Serves: input-04, input-05, input-06.
- `[M] Variety & seed-lot chooser` - variety table with traits and price, lot picker showing quantity versus seed needed with disabled reasons, population dial with its band, and a variety performance report from harvest lots. Serves: input-07, inputs-09.
- `[M] Crop-protection label panel` - shelf grouped by label, per-product max rate, a pass/caution/fail checklist (wind, rainfast, buffer, pollinator, stage, plant-back, max rate, inversion, RUP), buffer bearing/distance ring, PHI countdown and the application log. Serves: input-08.
- `[S] Diesel depot card` - 2,000 L tank gauge, tier ladder with the active tier highlighted, elevator-pump premium, delivery review with tank-after and `Max N L`, shock banner attached to the diesel price line, and per-machine L/hour burn. Serves: input-12.
- `[S] Refusal copy + glossary` - plain sentences in `language.ts` for the codes this group meets and glossary entries (`nitrogen`, `leaching`, `split application`, `MRTN`, `P2O5`, `build-up`, `lime`, `pH band`, `incorporation`, `runoff`). Serves: every member.

### Phase 2 - The Water desk becomes a place (P0-P1)

Water is the largest sub-area and the only one where every report already has engine truth projected into the client. Build the dossier and the planner as the two water surfaces, then let frost and drainage ride them.

- `[L] Water source dossier + map/field presence` - one dossier per source (well, river, pivot): field, kind, flow, tariff, reliability in words ("about 3 years in 4"), drought band and surface cutoff, right with acres/limit/used/expiry, condition and last test, in-place `Renew`, setbacks before an order, and a water chip on the field card and map tile. Serves: water-01, water-02, water-03.
  - A right row reads `WR-4 · 120 ML left of 180 · 55 ac · expires year 3` with `Renew` opening the priced form; re-buying warns that mid-year use resets.
  - The well/river comparison shows deliverable mm, tariff and drought state side by side, so source choice is a decision, not a text field.
- `[L] Irrigation planner + engine-checked pass` - cross-field planner (stage-weight badge and multiplier, days left, soil water `34 / 60 mm`, suggested mm, source cents, `Irrigate`), and a pass dialog that renders the engine's own refusal block (saturation, wilting, pivot clog, uniformity, curtailment, enabling tool), compares sources for the same pass, exposes a per-zone depth table and returns a settled per-zone receipt with field water after. Serves: water-04, water-07, sensor-01.
  - Planner rows sort by stage weight then days left; the field chip (droplet + stage) links straight to the row.
  - A refused pass pins its blocker to the field instead of vanishing with the banner.
  - The receipt separates estimate (before confirm) from settled (after), and posts water, energy and moisture delta exactly once.
- `[M] Frost & winterisation board` - an `Arm frost protection` verb with per-night cost and `2 of 4 arms used`, per-field hardiness threshold, a morning protected/untouched/hit report, a 14/7/2-day winterisation countdown from `get_winterisation_status`, and a blowout banner with repair. Serves: water-05.
- `[M] Drainage card from engine facts` - waterlogging band (`dry / moist / waterlogged / ponded`), tile condition, effective mm/day, outlet state and control, trafficability link, blowout banner with storm warning, and a `Pay / Defer` maintenance badge; the install sheet shows price and either accepts the design keys or says they are fixed. Serves: water-06.

### Phase 3 - Instruments that read (P1-P2)

Instruments last: they are valuable only once the shop, the field card and the water surfaces exist to attach to. Until then a sensor has nowhere to live and no read to improve.

- `[M] Field Sensors strip + install flow` - a sensor chip on field detail (`28% ± 4 · moist`, sparkline, band, `default band` when expired, `Replace`), a product card in Shop > Sensors, and an install picker that previews cash/hours and disables duplicates with a reason. Serves: sensor-01, sensor-03.
- `[L] Info desk instrument hub` - one card per instrument: weather station (forecast band with source and unit, spray/harvest/bale/outdoor windows with reasons, `next good window in N days`, station-backed label), yield monitor (pass yield as estimate + band + confidence word, variety overlap comparison, "what would raise confidence"), market terminal (covered sources, 1% cap stated, delivered date, advice-versus-price line, advice shift inside the sale preview) and the subscription marketplace (four feeds compared, coverage matrix, term bar, fee/lag on each read, renew after lapse). Serves: sensor-02, sensor-04, sensor-05, sensor-06.
  - Every sensor-backed number carries a `Station-backed` / `Probe-backed` / `Farm estimate` label and the confidence word, never a bare precision.
  - Variety comparison uses band overlap (`bands overlap` vs `bands separated`) as the honesty lesson, not a winner badge.
  - The terminal card states `advice nudges the price at most 1%` beside the cap, and the sale preview shows quote and advice shift separately.
- `[M] Harvest & season-recap evidence lines` - `Nutrition` (N available, yield response, retention, labelled estimate), amendment effect against the field's own five-season average, variety performance and irrigation mm/kWh/cents; each line names the input and never claims a scripted ideal. Serves: input-01, input-04, input-07, water-04, sensor-04.

## Core dependencies

- The public sensor catalog ships only the probe, weather station and yield monitor (`catalog/data/sensors/sensors.json`); the rain gauge and market terminal rows cannot be sold until it carries them - show "not available from this supplier", never invent a product.
- No sensor record publishes `residualCents`, so the Info desk's honest NAV residual sentence cannot render; keep "residual not published" until the projection carries it.
- Amendment `untilDay` is a day-of-year capped at 730 while `durationDays` / `untilYearIndex` hold the truth - fix the projection before the duration bar can be trusted, especially for biochar's two seasons.
- `SeedLotState.seedTreatment` is not declared and nothing in `src/farmbench` writes it, so the biological treated-seed path stays unavailable until the field exists.
- Tile install design keys and water-right `acres` / `energyCostCentsPerKwh` are accepted then ignored (`ignoredArgs`); label them fixed until the engine honours them.
- `WeatherView.today` is typed `unknown` and `TurnContext.fields` is untyped; the station and planner cards need typed views before they can show source and interval.
- No published maximum N application rate exists - the burn warning stays advisory. The fuel tank slice is not in `TurnContext`, so the depot gauge is honest-unavailable until it is.

## Quick wins

- Nutrient gauge bands (`[S]`) - three input reports gain a status word immediately.
- Refusal copy + glossary (`[S]`) - every member gets a readable reason.
- Shop product card with price/unit/stock (`[S]`) - the first order stops failing on a zero quantity.
- Render `waterService` in the existing pass wizard (`[S]`) - water-07's engine-check gap closes without a new screen.

## Exit criteria

- Re-run all 23 prompts; each verdict stays the same or improves, then regenerate the ledger with `python3 gameplay_ux_reports/_rerun/rebuild_ledger.py`.
- A first pass of every input action is completable without opening Expert JSON.
- Every input gauge shows value, unit and band word; every shop row shows price, unit and stock.
- The pass wizard cannot be submitted into a refusal the engine already published (`waterService.nextRejectionCode`), and every sensor-backed read is labelled with the device that backed it.
