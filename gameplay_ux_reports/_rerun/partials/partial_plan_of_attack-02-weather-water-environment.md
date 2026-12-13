# Partial plan of attack - Weather, water & environment

> Scope: the 67 partially-supported reports grouped because they share weather-driven decision surfaces (the HUD weather line, the field water card, the apiary/storage/water desks and the weather-event journal). Parent plan: `PLAN_OF_ATTACK.md`.

## Wave status (2026-12-13)

- **Delivered in the wave run** (per the wave report): regime-aware 7-day weather strip, band gauge, field environment board, storage threshold honesty, weather recap.
- **Still open in this area**: `environmental-prompts/48-flood-machinery-emergency-farmer.md` and `71-transplant-chill-establishment-farmer.md` (Not supported); `78-yard-runoff-ditch-contamination-farmer.md` (Needs core work - yard containment is not wired into the Night caller).
- **Verified state:** the ledger now reads 697 partially supported, 28 not supported, 13 needs core work, 0 fully supported, so this doc's remaining items are still live.

## Why these belong together

Every report here starts from the same loop: the engine has already computed a weather or water number, and the player has to decide something with it - plant, spray, replant, irrigate, feed, treat, store, repair. The dashboard currently reduces that number to one HUD line, one chip or one alert sentence, so the decision is made blind. Fixing the weather surface, the event card and the per-domain desk views once unlocks the whole group; the remaining per-crop and per-herd cards then ride the same foundations.

## Reports covered (67)

- Weather, climate & hazards (16): `environmental-prompts/02-rainfall-regime-farmer.md`, `environmental-prompts/13-heat-dome-extreme-farmer.md`, `environmental-prompts/14-hail-swath-farmer.md`, `environmental-prompts/15-frost-chain-farmer.md`, `environmental-prompts/16-wind-drift-downwind-exposure-farmer.md`, `environmental-prompts/17-humidity-leaf-wetness-disease-farmer.md`, `environmental-prompts/18-smoke-lightning-work-window-farmer.md`, `environmental-prompts/19-multi-year-climate-regime-farmer.md`, `environmental-prompts/20-compound-disaster-campaign-farmer.md`, `environmental-prompts/21-field-microclimate-farmer.md`, `environmental-prompts/34-drought-heat-at-bloom-farmer.md`, `environmental-prompts/40-smoke-and-bees-farmer.md`, `environmental-prompts/53-weather-spray-stop-breaches-farmer.md`, `environmental-prompts/60-warm-winter-vernalization-failure-farmer.md`, `environmental-prompts/65-potato-late-blight-wet-canopy-farmer.md`, `environmental-prompts/79-summer-heat-spike-farmer.md`
- Soil, water & crop stress (13): `environmental-prompts/01-heavy-rain-crusting-farmer.md`, `environmental-prompts/03-soil-erosion-runoff-farmer.md`, `environmental-prompts/04-wet-soil-nitrogen-loss-farmer.md`, `environmental-prompts/05-spatial-convective-rain-farmer.md`, `environmental-prompts/06-flood-waterlogging-farmer.md`, `environmental-prompts/07-soil-texture-water-physics-farmer.md`, `environmental-prompts/08-soil-class-ceiling-stones-farmer.md`, `environmental-prompts/09-nutrient-sufficiency-uptake-farmer.md`, `environmental-prompts/10-sunlight-day-length-farmer.md`, `environmental-prompts/11-dryland-water-stress-farmer.md`, `environmental-prompts/12-flowering-heat-shatter-farmer.md`, `environmental-prompts/61-wet-traffic-compaction-farmer.md`, `environmental-prompts/67-controlled-drainage-retention-farmer.md`
- Livestock, dairy & people (13): `environmental-prompts/22-livestock-heat-load-farmer.md`, `environmental-prompts/23-livestock-cold-winter-ration-farmer.md`, `environmental-prompts/24-cold-wet-newborn-farmer.md`, `environmental-prompts/25-stock-water-freezing-farmer.md`, `environmental-prompts/26-heat-milk-cold-chain-farmer.md`, `environmental-prompts/27-weather-fly-lameness-farmer.md`, `environmental-prompts/28-drought-pasture-failure-livestock-farmer.md`, `environmental-prompts/29-weather-livestock-sale-logistics-farmer.md`, `environmental-prompts/30-seasonal-predation-farmer.md`, `environmental-prompts/31-thermal-index-early-warning-farmer.md`, `environmental-prompts/58-worker-heat-safety-farmer.md`, `environmental-prompts/75-layer-photoperiod-egg-output-farmer.md`, `environmental-prompts/76-graze-rest-parasite-load-farmer.md`
- Apiary & pollination (6): `environmental-prompts/35-honey-humidity-storage-farmer.md`, `environmental-prompts/36-beekeeper-coordination-bloom-spray-farmer.md`, `environmental-prompts/37-winter-colony-survival-farmer.md`, `environmental-prompts/38-pollination-contract-timing-farmer.md`, `environmental-prompts/39-mite-seasonality-farmer.md`, `environmental-prompts/73-hive-water-stress-forage-dearth-farmer.md`
- Storage & postharvest (9): `environmental-prompts/51-grain-bin-dust-fire-farmer.md`, `environmental-prompts/52-ambient-humidity-aeration-farmer.md`, `environmental-prompts/56-hay-windrow-weather-farmer.md`, `environmental-prompts/59-manure-storage-weather-farmer.md`, `environmental-prompts/62-root-crop-frost-cellar-loss-farmer.md`, `environmental-prompts/63-postharvest-don-mycotoxin-sample-grade-farmer.md`, `environmental-prompts/66-silo-heating-warm-wet-grain-farmer.md`, `environmental-prompts/72-open-air-staged-grain-exposure-farmer.md`, `environmental-prompts/74-produce-holding-grade-decay-farmer.md`
- Water infrastructure (3): `environmental-prompts/49-storm-tile-blowout-farmer.md`, `environmental-prompts/50-irrigation-winterisation-farmer.md`, `environmental-prompts/64-drought-well-capacity-irrigation-supply-farmer.md`
- Equipment, power & structures (5): `environmental-prompts/42-solar-radiation-generation-farmer.md`, `environmental-prompts/43-weather-damage-to-panels-farmer.md`, `environmental-prompts/44-storm-outage-automation-farmer.md`, `environmental-prompts/45-cold-start-machinery-farmer.md`, `environmental-prompts/47-mud-trafficability-machine-wear-farmer.md`
- Community & market (2): `environmental-prompts/54-nuisance-complaint-farmer.md`, `environmental-prompts/55-ecosystem-credit-integrity-farmer.md`

## Shared gaps

- **Dead projections.** The engine publishes the number and no frontend reads it: `sprayStop`, `drainageRetention`, `spikeProbabilityBand`, `graze`, `manureReadiness`, `solarMj`, `vernalizationReadout`, `leafWetnessHours`, `targetPlantsPerAcre`, `coldStartRiskPct`, `predationRiskBand`, `flyRiskBand` (02, 13, 16, 17, 27, 30, 42, 45, 60, 67, 76, 79). This is the single largest pattern in the group.
- **The weather UX in Guided Farm is one line.** `Hud` prints high/low/rain only (`farm-summary.tsx:83-89`); the rich `WeatherCard` is mounted only in the Manual play screen (`PlayScreen.tsx:522`), so the 7-day list, work-window verdicts, smoke, humidity, regime and heat-dome arming exist but are unreachable where the player plans (02, 13, 18, 19, 34, 40, 52, 56).
- **Events have no identity.** Hail, frost, heat dome, crust, flood, tile blowout and storm damage arrive as one alert sentence with no severity, per-field list, numbers or response verbs, and are not reconciled at harvest (01, 06, 13, 14, 15, 20, 43, 49, 79).
- **No typed view for the new domains.** `desks.apiary` is `unknown` and rendered by a scalar-key filter that cannot draw arrays (`protocol.ts:936`, `neighbours-desk.tsx:285-291`); storage lot views omit `clampCondition`, `grainTemperatureC` and `oilseed`; the Office desk registry has no apiary, structures or safety entry (35-39, 43, 58, 62, 66, 74).
- **Mitigation verbs are Manual-only.** `refuel`, `winterise_irrigation`, `dip_footbath`, `manage_bees`, aeration, `repair_tile`, `report_grid_outage`, `protect_clamp` and `store_root_crop` are absent from `action-catalog.ts`, so a card that offers the fix cannot link to a Guided action (25, 27, 36, 42, 44, 45, 50, 62, 74).
- **The UI re-derives engine thresholds and gets them wrong.** Silo heating is recomputed as 15.5%/30 °C (`storage-desk.tsx:187-204`) against engine gates of 20/20/24 for grain and 15/15/12 for oilseed; the milk alert fires at 3 °C while the safe maximum is 4 °C (26, 66).
- **Estimates are not distinguished from settled values.** Forecast days (`precipMm.toFixed(1)`), aeration equilibrium, survivor curves and yield previews print as promises; several reports ask for an `estimate` tag and a band instead (02, 19, 37, 52, 63).
- **Caps hide the evidence.** Field live status stops at 20 scalars, record fields at 14, agronomy hints at 10 rows and the alert tab at 10 summaries, so exactly the water, weather and safety numbers these reports need are the ones most likely truncated (03, 06, 31, 49, 54).
- **The recap closes nothing.** Money and score only (`season-recap.ts:295-303`), so weather decisions - keep vs replant, fan vs dryer, protect vs write off - are never compared with their settled outcome (01, 14, 19, 20, 24, 27, 28, 31, 37, 44, 50, 56, 64, 67, 79).

## Shared foundations (build once)

- **One weather surface.** Extend `WeatherView` (`protocol.ts:1152-1166`) with the 7-day rows already generated in `observation.ts:1118-1139`, plus `forecastBand`, `smokeIndex`, humidity, `heatDome` arming and `spikeProbabilityBand`, and mount a `WeatherStrip` in the Guided shell beside `farm-summary.tsx`. Every hazard card links back to it; no per-hazard weather panel.
- **One event-card pattern.** A `WeatherEventCard` (severity chip, day, affected entities with per-entity intensity, estimate-labelled loss, two response verbs, harvest link) used by the journal for crust, hail, frost, heat dome, flood, blowout, storm damage and spike; the per-field list is the same component at one layer down.
- **One typed desk projection per domain.** Replace the `unknown`/scalar-filter pattern with typed `ApiaryView`, `StorageDerivedView`, `WaterDerivedView` and `EquipmentWeatherView` on `DeskViews`; the server already computes most fields in `observe-views.ts` (apiary, `drainageRetention`, `graze`, `spikeProbabilityBand`, `manureReadiness`, `power`).
- **One two-anchor gauge.** Generalise `MetricGauge` (`game-ui.tsx:45-85`) into a band gauge with min/target/settled markers, so soil-water (FC-WP), THI, bin moisture, population-vs-target and retained-drainage share all share one honest visual with units and an `est.` marker.
- **One threshold source.** Cards read engine gate constants from the projection instead of recomputing them in the client; where a constant is not projected, show `Threshold unavailable` rather than a guessed number.
- **Guided catalog coverage.** Add the mitigation verbs above to `action-catalog.ts` with pre-filled targets, so every card's primary button opens a real Guided dialog rather than "More tools".
- **One recap section.** A `Weather and environment` block in `season-recap.ts` fed by the same event records the cards use (event, choice, settled outcome), so the lesson is generated once rather than written per report.

## Plan of attack

Sequencing: the three P0 surfaces first (weather strip, event card, typed desks), then the per-domain decision cards, then the two long-tail pairs. Every item is source-only and read-only over observations the engine already publishes unless a core dependency below says otherwise.

- **Phase 1 - weather & water foundations (P0):**
  - `[S]` **Weather strip + Morning Window.** Expand the HUD line into today + 7-day rows (icon, high/low, mm, estimate tag) and a work-window chip per day with its cause word (smoke, lightning, spray stop), plus regime, heat-dome arming and spike-probability chips. - serves: 02, 13, 18, 19, 34, 40, 79 (7)
  - `[M]` **Weather event card in the journal.** Severity, day, per-field/herd intensity, estimate-labelled loss, `Keep`/`Protect`/`File claim`/`Replant…` verbs and a link into the recap. - serves: 01, 06, 13, 14, 15, 20, 43, 49, 79 (9)
  - `[L]` **Field environment tab.** Soil-water band gauge (FC/WP/stress line), texture ribbon, infiltration split, Ky onset, ponded depth with reopen estimate, drainage retained share, microclimate profile, drydown trajectory and per-field rain totals side by side. - serves: 05, 06, 07, 11, 21, 47, 61, 67 (8)
  - `[L]` **Typed apiary desk tabs.** Replace `desks.apiary: unknown` with a typed view and add Winter, Mites, Honey house, Contracts and Spray-notice tabs to the Apiary desk shell from the parent plan. - serves: 34, 35, 36, 37, 38, 39, 40, 73 (8)
  - `[M]` **Thermal card (herd + crew).** THI and wind-chill gauges with named bands, `hot day` vs `herd suffering` separated, shelter-relief drawer, newborn cohort row, trough water card, crew heat band with PPE coverage. - serves: 22, 23, 24, 25, 31, 58, 79 (7)
  - `[M]` **Bin climate card.** Moisture dial with target and tonight's equilibrium marker, 7-night aeration window, fan run with cost preview, dust-fire gauge with the five entry gates, mycotoxin index with its inputs. - serves: 51, 52, 63, 66 (4)
  - `[M]` **Water operations & drought card.** Winterisation countdown with close-out verb, drainage capacity/blowout chip with repair, drought-discounted well capacity with per-pass check, outlet toggle with retained share, drought banner with pasture growth and aid status. - serves: 28, 49, 50, 64, 67 (5)

- **Phase 2 - decision loops (P1):**
  - `[S]` **Stand & replant decision.** Population meter against target with the trigger line and the engine's reason, crust event identity tied to the rain day, Keep/Replant quote with seed, machine, crew and window. - serves: 01, 14 (2)
  - `[M]` **Phenology & canopy card.** Stage ladder with anthesis marker and projected dates, day-length ribbon, photoperiod gate reason, vernalization bank with shortfall projection, flowering heat outlook and shatter meter, leaf-wetness hours and infection pressure with the driver sentence, blight pressure band. - serves: 10, 12, 17, 34, 60, 65 (6)
  - `[M]` **Nutrition panel.** Sufficiency bars naming the limiting nutrient, stage demand curve, itemised product units, P/K pools, harvest export ledger. - serves: 04, 09 (2)
  - `[M]` **Soil & tillage card.** Class ceiling versus management split, compaction meter with wet-pass preview and relief choices, erosion card with storm attribution, lime age. - serves: 03, 08, 61 (3)
  - `[M]` **Livestock pressure board.** Fly and lameness meters with footbath membership and relief countdown, predation band with protection ladder, per-paddock parasite load with rotation map, poultry light/molt/egg panel. - serves: 27, 30, 75, 76 (4)
  - `[M]` **Power, cold & mud card.** Outage banner with reserve hours, critical loads and night ledger; solar production strip, contract card and payback; per-machine cold-start risk with winter-diesel mitigation; field-fit strip with wear, fuel and stuck preview. - serves: 42, 44, 45, 47 (4)
  - `[M]` **Storage & holding passport.** Clamp card with projected grade and decay strip, staged-lot rows with cover state and wet-bin clock, curing windrow and bale dialog, manure facility gauge with overflow receipt and turn button. - serves: 56, 59, 62, 72, 74 (5)

- **Phase 3 - long tail (P2):**
  - `[M]` **Dairy & livestock sales.** Milk tank trend with hours-in-danger, dump receipt and quality-discount ticket; livestock sale wizard with pickup schedule, weather pickup risk and weight/readiness rows. - serves: 26, 29 (2)
  - `[S]` **Neighbour, spray & market trust.** Complaint card with kind, source, date, standing delta and respond verb; spray-stop gauge with drift cone and rainfast countdown; ecosystem portfolio with per-record NAV, verification evidence and permanence banner. - serves: 16, 53, 54, 55 (4)

## Core dependencies

- Engine must persist what the cards want to show: ponded days, outlet blocked day, staged-lot cover/vermin state, trough entities, brooder/creep fields, milk hours-in-danger and per-colony loss cause. Until then each card shows an honest `not tracked` row, never a derived guess.
- `WeatherView.days` must become regime-aware (`dailyWeather(seed, day)` currently ignores `state.climate`), or the strip will contradict the regime chip.
- Block heating / warm-up has no engine seam (45); the mitigation dialog shows `Warm-up not modelled` and offers shed or winter diesel only.
- The forage-lot projection is keyed wrong (`id` versus `lotId`, 56) and the manure facilities array is mis-named for the desk filter (59); these are projection fixes, not new UI.
- Map positions exist in the engine but not in the UI; per-field rain, hail swath and microclimate overlays need a positioned map layer before they can be drawn.
- Several cards need one engine readout rather than new physics: `thirstTierForShare`, hours-in-danger, per-colony loss cause and the worker exposure block already exist behind tools and only need projecting into the typed views.

## Quick wins

- **Weather strip rows** (item 1): render `weather.days` with estimate tags - seven reports immediately show the forecast they already have.
- **Population meter + trigger reason** (item 8): replaces the destructive "Replant recommended" badge with a comparison line, the cheapest trust fix in the group.
- **Bin equilibrium marker** (item 6): one line (`Tonight's air: equilibrium 13.8% - drying`) fixes the "the fan always dries" misconception for 52, 66 and 51.
- **Complaint card** (item 16): turns an anonymous count into a readable story with a respond verb for 54.

## Exit criteria

- Re-run the 67 prompts; every verdict stays the same or improves, and `python3 gameplay_ux_reports/_rerun/rebuild_ledger.py` regenerates the ledger.
- No weather-derived number in the UI is computed client-side: every forecast carries an `estimate` tag and every threshold cites an engine constant or says unavailable.
- Every mitigation verb shown on a card is reachable as a Guided action, or is explicitly labelled Manual-only.
- Each event card's loss is reconciled at harvest or in the recap, so the same event can be traced from the rain day to the money.
- A student can answer, from the UI alone: why did this field flood, why did this herd suffer, why did this bin heat, and what would the alternative have cost?
