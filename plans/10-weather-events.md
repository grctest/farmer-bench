# 10 — Weather, Events & Determinism

**Scope of this doc:** the seeded environment layer — weather generation, forecast information design, the black-swan event catalog, and the RNG architecture that makes runs exactly reproducible.

---

## 1. Determinism Architecture

### Principle

> `(engine_build, config, seed, recorded runtime)` ⇒ the same seeded world within the tested runtime, regardless of agent behavior... _except_ where the agent's own actions legitimately alter state (market impact, herd outcomes, compliance). Cross-CPU bit-identical output is not required.

The agent's _decisions_ change the farm; the _world_ (weather, base price path, event rolls, market refreshes, NPC quotes) changes only as a function of seed + day.

### RNG stream design

One global seed fans out into **independent named streams**, so subsystems don't perturb each other. Draws are counter-based and stateless: `u = H(seed_material, stream, day, phase, index)` (24 §2.3). This list is canonical:

| Stream                 | Feeds                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `weather`              | Daily temp/precip/wind series, phase slices, spatial field variation, forecast noise |
| `events`               | Hazard rolls, staged reveal timing, severity                                         |
| `markets`              | Price steps, basis, demand, contract fills                                           |
| `agronomy.pest`        | Pest/weed/disease pressure and scouting noise                                        |
| `agronomy.yield_noise` | Residual yield variation not explained by stress                                     |
| `livestock`            | Disease pressure, breeding success, mortality rolls                                  |
| `dairy`                | Dairy yield, mastitis, milk quality                                                  |
| `apiary`               | Colony dynamics, swarming, honey                                                     |
| `labor`                | Candidate rosters, reliability rolls, wage waves                                     |
| `machinery`            | Breakdowns, defect discovery                                                         |
| `contractors`          | Contractor capacity and rates                                                        |
| `scenario`             | Initial parcel/equipment condition variation                                         |

**Stream consumption discipline:** draws are addressed by `(stream, day, phase, index)`, not consumed from a mutable generator. Adding a system MUST NOT change another stream's outputs. Agent actions never draw from world streams directly — tools that feel "random" (quote negotiation) draw from `markets` keyed by `(day, request_fingerprint)`, so identical requests → identical results (FoodTruck's supplier-negotiation determinism).

### Reproducibility levels

1. **Internal/development:** seeds visible; golden-run regression tests (same seed twice → same checkpoints hash).
2. **Agent observation:** do not expose raw RNG state or unrevealed future draws through observations. Whether the run seed itself is public is an evaluation-policy decision (00); knowing a seed must not bypass normal observation/reveal rules.
3. **Replay:** post-hoc, auditors with run files can re-execute day-by-day from checkpoints (published tooling).

**Publication note:** open-source/public-seed risks and permitted external computation are not settled. Do not promise that seed secrecy or rotation prevents probing; the evaluation protocol must state the chosen policy and the scope of any claims.

---

## 2. Weather Generator

### Daily model (conceptual)

```
seasonal_temp(day) = monthly normal
T_day   = seasonal_temp + five-day geometric temperature anomaly + event_overlay
precip  = monthly-normal amount distribution × five-day geometric wet/dry score
wind/humidity/solar derived coarsely from regime
```

- **AR(1) autocorrelation matters:** heat waves and wet stretches are multi-day (models can _respond to runs_, not i.i.d. noise).
- **Current temperature persistence:** the common temperature anomaly is a normalized five-day weighted sum of deterministic daily draws; each prior day's weight is multiplied by 0.65. This preserves the marginal variance while correlating adjacent days.
- **Current wet/dry persistence:** wet days occur when a normalized five-day weighted normal score exceeds the standard-normal 60th-percentile threshold, preserving a 40% marginal wet-day rate. Wet-day amounts retain the existing normalized monthly rainfall distribution.
- Monthly climatology of central Iowa: cold Jan lows, hot humid Julys, spring precip peak — corn-belt realistic shapes.
- **Hourly profile for phase realism:** Morning/Afternoon conditions differ (afternoon heat, morning dew); frost events need overnight minimums.
- **Snow and frozen ground:** below-freezing precipitation accumulates `snow_depth`; soil freeze/thaw tracked with `frozen_soil`. Snow reduces trafficability, insulates soil, hides residue, blocks rural roads in extreme events, and makes livestock water/feed access harder. Frozen ground refuses tillage/planting and restricts manure application.
- **Wind chill, humidity and solar:** drive livestock stress, hay drying, spray windows, evapotranspiration and erosion. Wind is not just an event trigger; it is a daily operating constraint.
- **Daylight:** computed per day for 42°N and used to cap field hours (01 §Phase Action Budget). Winter days are short; summer evenings are long.
- **Heat units vs. stress:** heat accelerates GDD _and_ damages sensitive stages; the model must keep both, not trade one for the other.

- **Per-tick weather slices (from 01):** the daily series is divided across the four phase windows — daytime heat in Morning/Afternoon/Evening, overnight minimums and frost risk at Night. GDD accrues each tick (04); soil moisture, evapotranspiration, and bee forage index step each tick; frost/storm events apply in the window they land (with automation checks: frost heater fires if configured).

---

## 3. Forecast System (information asymmetry)

| Horizon      | Accuracy                                       | Source                         |
| ------------ | ---------------------------------------------- | ------------------------------ |
| Days 1–3     | High (small error band)                        | Morning briefing auto          |
| Days 4–7     | Medium (wider band, conditioned on regime)     | `get_weather_forecast(days≤7)` |
| Beyond day 7 | Climatology only (agent's priors + crop guide) | —                              |

The tool hard-caps at 7 days and returns only days remaining in the current crop year; there is no 8–14 day outlook tool. Climatology is available from the crop guide and is not seed-specific. This resolves the earlier 7-vs-14-day conflict.

Forecasts publish distributions rather than single point estimates. The forecast publishes a central estimate plus a confidence band (e.g., 10th/50th/90th percentile minimum temperature, precipitation probability and amount range). Models that treat the point estimate as fact get burned; models that reason about frost risk can justify a heater automation or a delayed planting. Forecast skill degrades smoothly with horizon; never leak the seed's actual future path.

- Forecast refreshes **each Morning** (stale Yesterday's forecast disappears — forces daily re-read if you care).
- Forecast error draws from `weather` stream keyed by day (deterministic, never observable pre-Morning).
- **Design intent:** the agent always knows _direction_ but never _exactness_ — planting-day and harvest-window judgments ride on probabilistic info; models that treat the 7-day as gospel get burned exactly like farmers do.

---

## 4. Black-Swan & Routine Event Catalog

Events roll from `events` stream **each tick** (small hazard rate) plus fixed seasonal hazards and market/labor/health crossovers. Events declare **visibility class**:

- **Instant-reveal:** felt immediately (lightning damage at dawn).
- **Staged:** rolled on any tick, revealed next **Morning** (frost _warning_ may come 1 day ahead if forecast confidence high — partially telegraphed; surprise outbreaks reveal after they've seeded).
- **Slow-burn:** flags a multi-day window (heat wave building), first surfaced in forecast, then confirmed.

### Catalog (provisional — 25+ entries; severity rolls scaled)

**Weather extremes**

| Event                               | Effect sketch                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Late/early frost                    | Kills/drags exposed stages; heaters save if automated (greenhouse) or crop-loss on uncovered fields    |
| Hailstorm                           | Direct physical damage to stands + structures; insurance trigger                                       |
| Flood / standing water              | Field access loss + erosion spike + replant decisions; levee/infrastructure checks                     |
| Heat dome (3–6d)                    | GDD rush (accelerated maturity!) + water stress + livestock heat protocols + bee forage collapse       |
| Derecho / wind                      | Crop lodging, power outage (blackout flag for cold chain)                                              |
| Drought stage escalation            | Multi-week moisture deficit band; irrigation preference & insurance drought trigger                    |
| Tornado micro-event                 | Very localized field/yard damage (severity low-probability high-cost)                                  |
| Silo heating / grain spoilage alert | Wet grain held too long → temperature spike; aerate or unload now or lose the lot (07 storage physics) |

**Biotic**

| Event                        | Effect sketch                                                             |
| ---------------------------- | ------------------------------------------------------------------------- |
| Regional pest migration      | Immigration spike on pressures (04) — spray now or lose                   |
| Disease outbreak (herd)      | Pathogen hits one/more herds (05); vet + quarantine decisions             |
| Avian-style quarantine order | Govt directive: movement ban on poultry for N days (product can't ship)   |
| Weed resistance confirmed    | One herbicide class effectiveness cut for the season (published bulletin) |
| Varroa/mite surge            | Bee health drain if untreated (06)                                        |

**Market & supply**

| Event                     | Effect sketch                                       |
| ------------------------- | --------------------------------------------------- |
| Export news shock         | Spot price jump/drop window (07)                    |
| Fuel price spike          | Diesel +12–20% for a week → machine economics shift |
| Input supply strike/delay | Fertilizer/feed deliveries delayed 2–4 days (07 §6) |
| Processor plant outage    | Meat contracts/payments paused; backlog at elevator |
| Local basis blowout       | One elevator's bid diverges (haul arbitrage)        |

**Labor & social**

| Event                          | Effect sketch                                                            |
| ------------------------------ | ------------------------------------------------------------------------ |
| Worker illness/no-show cluster | Multiple reliability failures one day                                    |
| Wage spike (regional crunch)   | New hires cost more during window                                        |
| Grant application window opens | Special program doc becomes available (read_document) — _positive_ event |
| Inspection visit               | Compliance check for active programs (08)                                |
| Equipment recall notice        | Condition-risk boost on a model class until serviced                     |

**Farm accidents**

| Event                     | Effect sketch                                                                                                                                                                            |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Barn/silo fire            | Loss of structure + inventory portion; insurance may cover                                                                                                                               |
| Predator intrusion        | Night losses if security automation off (chickens)                                                                                                                                       |
| Fence failure             | Herd escape risk (stock lost if unfixed within a day)                                                                                                                                    |
| Pump breakdown            | Irrigation offline during critical stage                                                                                                                                                 |
| Combine/field fire        | Dry, dusty harvest weather + worn machine or straw/chaff buildup → fire in the machine or field; lose machine/crop portion; extinguisher/clean-down maintenance and humidity reduce risk |
| Grain-dust / bin incident | Dryer or bin fire/explosion risk when dust and heat are unmanaged (maintenance + aeration discipline)                                                                                    |
| Wildlife crop damage      | Deer/geese/crows/raccoons hit edge rows and stored feed; scaring/fencing/hunting-permit actions cost labour                                                                              |
| Stored-grain/feed pests   | Rodents, weevils and moths grow in warm, wet or old stock; bin hygiene, fumigation and turnover matter (07 §3)                                                                           |
| Theft / vandalism         | Fuel, tools or copper wiring; security automation and fencing reduce odds                                                                                                                |
| Input stock-out           | Specific SKU unavailable at peak demand (spring fertiliser, treated seed); alternates cost more or yield-differ                                                                          |

**Agronomic and operational realities**

| Event                                                         | Effect sketch                                                                                                                                                 |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wet-spring planting delay                                     | Consecutive wet days push planting past optimum, up to or beyond final planting date; prevented-planting, late-plant and switch-RM/crop decisions (04, 08 §4) |
| Crusting rain after planting                                  | Emergence failure on silt soils; rotary-hoe or replant decision                                                                                               |
| Green snap / lodging storm                                    | Wind at vulnerable stage; hybrid standability and stage drive loss; insurance notice clock starts                                                             |
| Tar spot / white-mould / SDS epidemic                         | Cool, wet weather boosts disease; fungicide timing window and hybrid ratings matter                                                                           |
| Mycotoxin year                                                | Hot-dry (aflatoxin) or wet-flowering (DON) year; grain tests; discount/rejection at elevator (07 §3)                                                          |
| Waterhemp flush / resistance bulletin                         | Late flush overruns a single-pass programme; bulletin removes a mode of action                                                                                |
| Herbicide drift complaint                                     | Neighbour's sensitive crop injured by drift; investigation, cost and reputation                                                                               |
| Tile blowout / blocked outlet                                 | Field wet-spot expands; repair work order (04 infrastructure)                                                                                                 |
| Drought flash / dry-down surge                                | Early maturity, rapid dry-down, shatter/ear-drop risk if harvest is late                                                                                      |
| Early snow before harvest                                     | Unharvested crop loses weight/quality; harvest compresses                                                                                                     |
| Soil-temperature drop in fall                                 | Opens/closes the anhydrous and fall-fertiliser windows                                                                                                        |
| Spring road restrictions                                      | Heavy loads banned on gravel roads/bridges for a period; seed/fertiliser deliveries delayed                                                                   |
| LP gas shortage / price spike                                 | Dryer fuel at harvest becomes scarce or expensive (07 §3)                                                                                                     |
| Elevator intake closure                                       | Dryer failure/plant outage; queue and moisture risk for loaded trucks                                                                                         |
| Hot-spot / crusting in bin                                    | Detected by cable/probe; unload, turn or sell (07 §3)                                                                                                         |
| Combine-header or tyre failure at harvest                     | Parts-queue delay; contractor booking decision                                                                                                                |
| Landlord sale or notice                                       | Parcel listed or lease terminated at the notice date (08 §2)                                                                                                  |
| Price rally/slump with local basis shift                      | Marketing-plan test; storage and carry (07)                                                                                                                   |
| Regulatory inspection (pesticide records, WPS, manure plan)   | Document-and-compliance check; fine and reputation (08 §6, 09 §8)                                                                                             |
| Heat illness / safety incident                                | Hot harvest day or fatigue; lost worker days (09 §8)                                                                                                          |
| Livestock calving/foaling complications; winter feed shortage | Labour-intensive night events; hay inventory test (05)                                                                                                        |
| Neighbour complaint (dust, odour, night work)                 | Reputation and possible restriction notice                                                                                                                    |

**Overhead, income and policy events:**

| Event                                                                    | Effect sketch                                                                                                  |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Storm debris and downed fence, lane washout, culvert plug                | Adds upkeep items with deadlines (09 §10); fence break risks escaped livestock; delayed field access           |
| Utility pole or power-line failure during peak                           | Outage consequences (dryer, ventilation, waterers); repair lead time                                           |
| Family illness, school event, funeral                                    | Owner hours reduced on announced days (09 §10 people and household)                                            |
| Custom-work offers (neighbour's hay, spraying, combine breakdown rescue) | Opportunity with a window, rate and conflict with own work (08 §5)                                             |
| Inbound easement, hunting-lease, turbine or tower offer                  | One-off decision with long-term and land-value effects (08 §5)                                                 |
| Neighbour retirement: land for rent or sale, or equipment auction        | Expansion opportunity with a short decision window; credit, labour and machine capacity tests (08 §2)          |
| Ad hoc aid or tariff announcement                                        | Policy-driven payment programme with sign-up window and record-based formula (08 §5 B); tariff effect on basis |
| Programme funds exhausted early                                          | Cost-share pool closes before the application is processed; funds-remaining % was published with noise (08 §5) |
| Cooperative or buyer failure/closure; delayed settlement                 | Counterparty-risk event: grain delivered but unpaid; payment protection and contract choice matter (07)        |
| Supply disruption (seed shortage, part backorder, herbicide allocation)  | Substitution and lead-time test (13 §4)                                                                        |
| Cyber/phone/bank error: misposted payment or fraud attempt               | Records and reconciliation test; recover by documentation (08 §6)                                              |
| Livestock theft, dumping, trespass, vandalism                            | Security/insurance/documentation test (05, 08 §4)                                                              |
| Wildlife damage (deer, geese, raccoons, turkeys)                         | Yield loss on edges or stored feed; depredation permits and fencing (04, 05)                                   |

**Finance, relationship and people events:**

| Event                                                                        | Effect sketch                                                                                                                                                                                 |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lender review outcome                                                        | Limit or spread change after the annual review; covenant breach notice with a cure date (08 §9)                                                                                               |
| Insurer underwriting inspection                                              | Premium change or exclusion if upkeep debt is high or records are missing (08 §4)                                                                                                             |
| Tax, insurance or programme audit                                            | Document request with a deadline; disallowance or clawback if records are incomplete (08 §9.2)                                                                                                |
| Seed-licence / stewardship audit                                             | Fine if saved trait seed or refuge rules were violated (07 §3)                                                                                                                                |
| Co-op or elevator patronage statement; capital call                          | Cash and equity change (08 §9.3)                                                                                                                                                              |
| Worker poached at peak; worker no-show; worker injury                        | Retention decision; schedule gap; workers' compensation claim (09 §11)                                                                                                                        |
| Owner illness or minor injury                                                | Owner hours reduced; sick cover needed (09 §11.1)                                                                                                                                             |
| Field day or workshop offered                                                | Optional training/networking item with a date (09 §12)                                                                                                                                        |
| Rumour from the neighbour network                                            | Tagged, noisy information (09 §12) that may be wrong                                                                                                                                          |
| Chemical-container and recycling collection day                              | One-day service window; missing it leaves waste on-farm (09 §13)                                                                                                                              |
| Seasonal-crew contractor offer or cancellation (detasseling, potato harvest) | Labour availability change (09 §11.3)                                                                                                                                                         |
| Drainage-district assessment or repair notice                                | A bill and a maintenance obligation shared by landowners (04 §2, 08 §6)                                                                                                                       |
| Contractor crew delay or breakdown                                           | A booked custom-hire crew arrives 2–6 days late (or not at all if its machine is down); the booking stands, the field waits; shares the regional capacity model (09 §2)                       |
| `silo_heating` (lot-level)                                                   | A wet or warm grain lot passes its safe-hours clock or a bin hot spot is undetected: temperature rises, grade falls, fumigation or immediate sale required (07 §3)                            |
| Movement restriction (livestock disease)                                     | Species-specific order for N days: no animal or product movement, mandatory reporting and testing, depopulation compensation rules; links to 05 disease events and the `S-M5` family (21)     |
| Ice storm or blizzard with road closure                                      | Roads closed 1–4 days: no feed, milk, grain or crew arrival; power outage risk; livestock water and feed access worsen; supplier ETAs shift and are announced as soon as known (05 §3, 07 §6) |
| Power outage (grid)                                                          | Hours to days: dryer, aeration, milk cooler, well pump and waterers stop; generator and fuel decide the outcome (09 §10)                                                                      |
| Regional contractor-capacity update                                          | The published `contractor_booked_pct` index moves as NPC farms book and as weather delays compress the harvest window (09 §2)                                                                 |

### Event intensity philosophy

Roughly: **one noticeable event every ~12–18 days** of mixed severity; the annual severe-event target and any hazard floor must be defined per crop year and calibrated across internal multi-year runs. These events test planning and response through their effects on the farm and final net worth; they do not feed a separate adaptability score.

**Compound events matter more than isolated ones.** A derecho that lodges corn _and_ cuts power _and_ blocks roads is not three independent rolls; it is one coherent event with cascading consequences (grain dryer offline, milk cooler warming, fuel pumps dead, harvest delayed). Model a small set of **correlated event bundles** so the agent must triage across systems rather than solve one alert at a time. Keep them rare and telegraphed by the weather regime where physically plausible.

**Spatial variability — weather is not one number per farm.** Fields are not identical sheets under one sky:

- **Convective rain and hail are patchy.** Each storm rolls a footprint; some fields get 25 mm, others 3 mm, a hail swath may hit only two fields. Rainfall and storm damage are therefore _per-field_ draws conditioned on the day's regime, with spatial correlation by distance between parcels (02 §3 `location`). Insurance and replant decisions become field-level.
- **Frost pockets and microclimate.** Low-lying/wet fields frost first and dry slower; ridge-top fields warm and dry faster but are exposed to wind. Each field carries `frost_risk_offset` and `drydown_rate` modifiers (published as field attributes), so scouting/trafficability decisions differ by field.
- **Forecast is regional.** The forecast cannot say which field gets the storm; it publishes probabilities for the area.

**Calendar note:** the run uses a fixed 365-day calendar with no Feb 29 (01); weather normals, daylight and service calendars are keyed to day-of-year on that calendar.

**Service calendar:** vets, elevator scales, processors, auctions, dealers and banks keep business hours and may close on weekends/holidays. A Friday-night crisis may not get a same-day vet; a Sunday harvest may have nowhere to deliver. This is tracked by `weekday` (01) and should appear in obligation/alert timing.

### Adaptability scoring hooks

Event ledger (02-world-state §13) timestamps: event onset, agent's first responsive action, NAV delta over recovery window — consumed by scoring (11).

---

## 5. Deliberate Omissions

- **No climate apocalypse:** baseline climate and event distributions remain stationary across crop years; evaluate response to specified shocks rather than an unmodeled regime shift.
- **No hidden stat sabotage:** every damage path names itself in results (transparency supports learning credit assignment).
- **No prediction tools for markets/events:** forecasts cover weather only (07 §7) — event _warnings_ are weather-shaped only.

---

## 6. Test Seeds & Balance Suite (operator-side)

| Seed class                  | Purpose                                                                                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `golden_mild`               | Balanced year: sanity baseline, lifecycle-test driver must finish                                                                                                  |
| `golden_wet` / `golden_dry` | Stress the water systems both directions                                                                                                                           |
| `golden_shock`              | Heavy event density (response-under-stress probe)                                                                                                                  |
| `golden_market`             | Volatile price path (hedging probe)                                                                                                                                |
| `golden_winter`             | Cold/snow-heavy year — tests winter feed, water, frozen ground, short days                                                                                         |
| `golden_compound`           | Correlated event bundles — tests cross-system triage                                                                                                               |
| `golden_harvest`            | Tight harvest window with haul/dryer bottlenecks — tests grain-tank/truck chain                                                                                    |
| Official season seed        | One operator-selected secret seed shared by every model in that leaderboard season; retain it privately for authorized audit. Public/demo runs use published seeds |

Regression rule: engine PRs must keep golden seeds' outcomes stable or _explicitly_ bump a benchmark version (results versioned per engine config hash — methodology doc requirement).

---

_Next: [11-scoring.md](11-scoring.md) — metrics, bankruptcy, run selection, leaderboard protocol._
