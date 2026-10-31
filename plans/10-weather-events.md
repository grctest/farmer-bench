# 10 — Weather, Events & Determinism

**Scope of this doc:** the seeded environment layer — weather generation, forecast information design, the black-swan event catalog, and the RNG architecture that makes runs exactly reproducible while hiding seeds from evaluators.

---

## 1. Determinism Architecture

### Principle

> `(engine_version, config, seed)` ⇒ identical 365-day world, bit-for-bit, regardless of agent behavior... *except* where the agent's own actions legitimately alter state (market impact, herd outcomes, compliance).

The agent's *decisions* change the farm; the *world* (weather, base price path, event rolls, market refreshes, NPC quotes) changes only as a function of seed + day.

### RNG stream design

One global seed fans out into **independent named streams** (e.g., hashed: `stream = H(seed, "weather")`), so subsystems don't perturb each other:

| Stream | Feeds |
|---|---|
| `weather` | Daily temp/precip/wind series, hourly profiles, forecast noise |
| `events` | Black-swan rolls, staged reveal timing, severity |
| `market` | Price trend walks, news shocks, offer catalog refreshes |
| `labor` | Candidate rosters, reliability rolls, wage waves |
| `livestock` | Disease pressure, breeding success, mortality rolls |
| `disease` (sub-stream) | Pest immigration, resistance mutations |
| `npc` | Negotiation quotes, buyer schedules |

**Stream consumption discipline:** each stream draws in strict *day-phase* order (e.g., weather always draws exactly its daily tuple at Night regardless of what happened during the day). Agent actions never draw from world streams directly — tools that feel "random" (quote negotiation) draw from `npc` keyed by `(day, request_fingerprint)`, so identical requests → identical results (FoodTruck's supplier-negotiation determinism).

### Reproducibility levels

1. **Internal/development:** seeds visible; golden-run regression tests (same seed twice → same checkpoints hash).
2. **Evaluation:** seed exists in run metadata but is **stripped from agent-visible outputs** — briefings, logs surfaced to the model, and tool responses never contain it. (Open code, hidden seeds — 00-overview.)
3. **Replay:** post-hoc, auditors with run files can re-execute day-by-day from checkpoints (published tooling).

**Honesty note:** a determined trainer could probe seed space by running the open engine locally across many seeds and pattern-matching observed weather sequences to identify a hidden eval seed mid-run. Mitigations: (a) huge seed space; (b) hidden seed *rotation* without engine changes; (c) eval protocol runs fresh seeds never published. Documented as residual risk in the methodology.

---

## 2. Weather Generator

### Daily model (conceptual)

```
seasonal_temp(day) = sinusoid(region_mean, amplitude)          ← fixed climatology
T_day   = seasonal_temp + AR(1)_weather_stream + event_overlay   ← autocorrelated noise (runs of hot/cold)
precip  = Markov wet/dry process(season) × amount_distribution(stream)
wind/humidity/solar derived coarsely from regime
```

- **AR(1) autocorrelation matters:** heat waves and wet stretches are multi-day (models can *respond to runs*, not i.i.d. noise).
- Monthly climatology of central Iowa: cold Jan lows, hot humid Julys, spring precip peak — corn-belt realistic shapes.
- **Hourly profile for phase realism:** Morning/Afternoon conditions differ (afternoon heat, morning dew); frost events need overnight minimums.
- **Snow and frozen ground:** below-freezing precipitation accumulates `snow_depth`; soil freeze/thaw tracked with `frozen_soil`. Snow reduces trafficability, insulates soil, hides residue, blocks rural roads in extreme events, and makes livestock water/feed access harder. Frozen ground refuses tillage/planting and restricts manure application.
- **Wind chill, humidity and solar:** drive livestock stress, hay drying, spray windows, evapotranspiration and erosion. Wind is not just an event trigger; it is a daily operating constraint.
- **Daylight:** computed per day for 42°N and used to cap field hours (01 §Phase Action Budget). Winter days are short; summer evenings are long.
- **Heat units vs. stress:** heat accelerates GDD *and* damages sensitive stages; the model must keep both, not trade one for the other.

- **Per-tick weather slices (from 01):** the daily series is divided across the four phase windows — daytime heat in Morning/Afternoon/Evening, overnight minimums and frost risk at Night. GDD accrues each tick (04); soil moisture, evapotranspiration, and bee forage index step each tick; frost/storm events apply in the window they land (with automation checks: frost heater fires if configured).

---

## 3. Forecast System (information asymmetry)

| Horizon | Accuracy | Source |
|---|---|---|
| Days 1–3 | High (small error band) | Morning briefing auto |
| Days 4–7 | Medium (wider band, conditioned on regime) | `get_weather_forecast(days≤7)` |
| Days 8–14 | Low / broad outlook only | Weekly seasonal outlook tool or ag-services doc (read_document) |
| Beyond | Climatology only (agent's priors + crop guide) | — |

**Return distributions, not false certainty.** The forecast should publish a central estimate plus a confidence band (e.g., 10th/50th/90th percentile minimum temperature, precipitation probability and amount range). Models that treat the point estimate as fact get burned; models that reason about frost risk can justify a heater automation or a delayed planting. Forecast skill degrades smoothly with horizon; never leak the seed's actual future path.

- Forecast refreshes **each Morning** (stale Yesterday's forecast disappears — forces daily re-read if you care).
- Forecast error draws from `weather` stream keyed by day (deterministic, never observable pre-Morning).
- **Design intent:** the agent always knows *direction* but never *exactness* — planting-day and harvest-window judgments ride on probabilistic info; models that treat the 7-day as gospel get burned exactly like farmers do.

---

## 4. Black-Swan & Routine Event Catalog (v1)

Events roll from `events` stream **each tick** (small hazard rate) plus fixed seasonal hazards and market/labor/health crossovers. Events declare **visibility class**:

- **Instant-reveal:** felt immediately (lightning damage at dawn).
- **Staged:** rolled on any tick, revealed next **Morning** (frost *warning* may come 1 day ahead if forecast confidence high — partially telegraphed; surprise outbreaks reveal after they've seeded).
- **Slow-burn:** flags a multi-day window (heat wave building), first surfaced in forecast, then confirmed.

### Catalog (provisional — 25+ entries; severity rolls scaled)

**Weather extremes**

| Event | Effect sketch |
|---|---|
| Late/early frost | Kills/drags exposed stages; heaters save if automated (greenhouse) or crop-loss on uncovered fields |
| Hailstorm | Direct physical damage to stands + structures; insurance trigger |
| Flood / standing water | Field access loss + erosion spike + replant decisions; levee/infrastructure checks |
| Heat dome (3–6d) | GDD rush (accelerated maturity!) + water stress + livestock heat protocols + bee forage collapse |
| Derecho / wind | Crop lodging, power outage (blackout flag for cold chain) |
| Drought stage escalation | Multi-week moisture deficit band; irrigation preference & insurance drought trigger |
| Tornado micro-event | Very localized field/yard damage (severity low-probability high-cost) |
| Silo heating / grain spoilage alert | Wet grain held too long → temperature spike; aerate or unload now or lose the lot (07 storage physics) |

**Biotic**

| Event | Effect sketch |
|---|---|
| Regional pest migration | Immigration spike on pressures (04) — spray now or lose |
| Disease outbreak (herd) | Pathogen hits one/more herds (05); vet + quarantine decisions |
| Avian-style quarantine order | Govt directive: movement ban on poultry for N days (product can't ship) |
| Weed resistance confirmed | One herbicide class effectiveness cut for the season (published bulletin) |
| Varroa/mite surge | Bee health drain if untreated (06) |

**Market & supply**

| Event | Effect sketch |
|---|---|
| Export news shock | Spot price jump/drop window (07) |
| Fuel price spike | Diesel +12–20% for a week → machine economics shift |
| Input supply strike/delay | Fertilizer/feed deliveries delayed 2–4 days (07 §6) |
| Processor plant outage | Meat contracts/payments paused; backlog at elevator |
| Local basis blowout | One elevator's bid diverges (haul arbitrage) |

**Labor & social**

| Event | Effect sketch |
|---|---|
| Worker illness/no-show cluster | Multiple reliability failures one day |
| Wage spike (regional crunch) | New hires cost more during window |
| Grant application window opens | Special program doc becomes available (read_document) — *positive* event |
| Inspection visit | Compliance check for active programs (08) |
| Equipment recall notice | Condition-risk boost on a model class until serviced |

**Farm accidents**

| Event | Effect sketch |
|---|---|
| Barn/silo fire | Loss of structure + inventory portion; insurance may cover |
| Predator intrusion | Night losses if security automation off (chickens) |
| Fence failure | Herd escape risk (stock lost if unfixed within a day) |
| Pump breakdown | Irrigation offline during critical stage |
| Combine/field fire | Dry, dusty harvest weather + worn machine or straw/chaff buildup → fire in the machine or field; lose machine/crop portion; extinguisher/clean-down maintenance and humidity reduce risk |
| Grain-dust / bin incident | Dryer or bin fire/explosion risk when dust and heat are unmanaged (maintenance + aeration discipline) |
| Wildlife crop damage | Deer/geese/crows/raccoons hit edge rows and stored feed; scaring/fencing/hunting-permit actions cost labour |
| Stored-grain/feed pests | Rodents, weevils and moths grow in warm, wet or old stock; bin hygiene, fumigation and turnover matter (07 §3) |
| Theft / vandalism | Fuel, tools or copper wiring; security automation and fencing reduce odds |
| Input stock-out | Specific SKU unavailable at peak demand (spring fertiliser, treated seed); alternates cost more or yield-differ |

### Event intensity philosophy

Roughly: **one noticeable event every ~12–18 days** of mixed severity; at least **3–4 severe events** per 365-day run (guaranteed by a scheduled hazard floor, not pure Poisson — fairness across seeds: every model faces *some* adversity; the 5-run median smooths the rest). This directly implements the benchmark's "adaptability under black swans" goal.

**Compound events matter more than isolated ones.** A derecho that lodges corn *and* cuts power *and* blocks roads is not three independent rolls; it is one coherent event with cascading consequences (grain dryer offline, milk cooler warming, fuel pumps dead, harvest delayed). Model a small set of **correlated event bundles** so the agent must triage across systems rather than solve one alert at a time. Keep them rare and telegraphed by the weather regime where physically plausible.

**Spatial variability — weather is not one number per farm.** Fields are not identical sheets under one sky:

- **Convective rain and hail are patchy.** Each storm rolls a footprint; some fields get 25 mm, others 3 mm, a hail swath may hit only two fields. Rainfall and storm damage are therefore *per-field* draws conditioned on the day's regime, with spatial correlation by distance between parcels (02 §3 `location`). Insurance and replant decisions become field-level.
- **Frost pockets and microclimate.** Low-lying/wet fields frost first and dry slower; ridge-top fields warm and dry faster but are exposed to wind. Each field carries `frost_risk_offset` and `drydown_rate` modifiers (published as field attributes), so scouting/trafficability decisions differ by field.
- **Forecast is regional.** The forecast cannot say which field gets the storm; it publishes probabilities for the area.

**Calendar note:** the run uses a fixed 365-day calendar with no Feb 29 (01); weather normals, daylight and service calendars are keyed to day-of-year on that calendar.

**Service calendar:** vets, elevator scales, processors, auctions, dealers and banks keep business hours and may close on weekends/holidays. A Friday-night crisis may not get a same-day vet; a Sunday harvest may have nowhere to deliver. This is tracked by `weekday` (01) and should appear in obligation/alert timing.

### Adaptability scoring hooks

Event ledger (02-world-state §13) timestamps: event onset, agent's first responsive action, NAV delta over recovery window — consumed by scoring (11).

---

## 5. Negative Space (what is deliberately *absent*)

- **No climate apocalypse:** single-year run, no regime shift — testing response, not despair.
- **No hidden stat sabotage:** every damage path names itself in results (transparency supports learning credit assignment).
- **No prediction tools for markets/events:** forecasts cover weather only (07 §7) — event *warnings* are weather-shaped only.

---

## 6. Test Seeds & Balance Suite (operator-side)

| Seed class | Purpose |
|---|---|
| `golden_mild` | Balanced year: sanity baseline, lifecycle-test driver must finish |
| `golden_wet` / `golden_dry` | Stress the water systems both directions |
| `golden_shock` | Heavy event density (adaptability probe) |
| `golden_market` | Volatile price path (hedging probe) |
| `golden_winter` | Cold/snow-heavy year — tests winter feed, water, frozen ground, short days |
| `golden_compound` | Correlated event bundles — tests cross-system triage |
| `golden_harvest` | Tight harvest window with haul/dryer bottlenecks — tests grain-tank/truck chain |
| Hidden eval set (≥20) | Leaderboard runs (5 per model drawn from these) |

Regression rule: engine PRs must keep golden seeds' outcomes stable or *explicitly* bump a benchmark version (results versioned per engine config hash — methodology doc requirement).

---

*Next: [11-scoring.md](11-scoring.md) — metrics, bankruptcy, run selection, leaderboard protocol.*
