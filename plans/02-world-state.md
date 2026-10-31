# 02 — World State Model

**Scope of this doc:** every category of state the simulation tracks, its sub-entities, key fields, and lifecycle notes. This is the domain model the Python engine will embody — no code here, just the complete inventory of "what exists."

State is conceptually one document (`FarmState`) persisted per checkpoint; child structures are referenced below. Field/section names are provisional but should be treated as the canonical vocabulary for tools and observations.

**Timing model reminder (01-game-loop):** the world **ticks at the end of every phase** — Morning, Afternoon, Evening, and Night. All "nightly" processes below mean "each tick unless noted"; processes that are truly daily (fixed-cost posting, wage accrual) run once at the Night tick.

---

## 1. Run / Clock

| Field | Notes |
|---|---|
| `run_id` | UUID per evaluation run |
| `seed` | Hidden in evaluation; shown in replay for verification |
| `day` | 1–365 |
| `phase` | morning/afternoon/evening/night |
| `tick_count` | Monotonic tick index (day × 4 + phase offset) — used for all rate math |
| `season` | Derived from date |
| `rng_streams` | Named seeded streams (weather, events, market, livestock, labor, disease, npc) — see 10-weather-events |

---

## 2. Farm Identity & Standing

| Field | Notes |
|---|---|
| `farm_name` | Cosmetic |
| `region` | Single region v1: Central Iowa (13-content-catalogs) |
| `acreage_owned`, `acreage_leased` | Totals; parcels below |
| `reputation` | 0–100 — affects labor quality offered, lender terms, grant scores |
| `compliance_status` | Environmental program flags (cover-crop obligations, etc.) |
| `credit_rating` | Derived tier (08-finance-land) |

---

## 3. Land & Fields

**Entity: `Parcel`**

| Field | Notes |
|---|---|
| `parcel_id`, `name`, `acres` | |
| `owned` / `lease` (rate, term_days, next_payment_day) | |
| `purchase_price`, `market_value` | Value drifts with regional index |
| `soil_class` | A/B/C yield-ceiling multiplier (13) |
| `distance_from_yard_km` | Haul time/fuel for machines & loads |
| `slope` | Erosion sensitivity, tillage effort |
| `fields[]` | Sub-entities |

**Entity: `Field`**

| Field | Notes |
|---|---|
| `field_id`, `acres` | |
| `crop` | Crop spec id or null (fallow/cover) |
| `growth_stage`, `gdd_accumulated` | 04-agronomy |
| `soil` | Sub-structure below |
| `moisture` | 0–100% plant-available water proxy; also drives trafficability |
| `trafficable` | Derived: moisture/precip within machine-weight limits (morning dew can delay starts; saturated ground refuses combines) |
| `tillage_state` | untilled / worked / seedbed-ready |
| `planted_day`, `emergence_uniformity` | "Drilling quality" set at planting (seed depth/soil condition at the moment of the work order) — permanent within-season yield input |
| `pest_level`, `weed_level`, `disease_level` | 0–100 pressure each; `last_scouted_day` |
| `weed_stage` | none / small / medium / large — drives which control tool works (04 §6) |
| `stone_load` | 0–3; rises with tillage years, falls with roller/picker passes; damages machines + root-crop quality |
| `lime_status` | adequate / depleted; depleted after ~3 unlimed harvests → yield-ceiling drag until limed |
| `plow_required_next` | Set after root-crop harvest; planting without a subsequent plow pass → stand/ceiling penalty |
| `mulched_recently` / `rolled_recently` | Small yield-bonus flags with time windows (04 §5) |
| `irrigation_equipped` | Pivot/handline present |
| `infrastructure` | Drainage tiles, terracing, fence |
| `active_work_orders[]` | Backrefs to orders bound to this field |

**Entity: `Soil` (per field)**

| Field | Notes |
|---|---|
| `nitrogen_lb_ac`, `phosphorus`, `potassium` | N-P-K budget |
| `ph` | Crop optimum band |
| `organic_matter` | Slow-moving; builds with cover/manure, degrades bare/intensive till |
| `erosion_index` | Cumulative; spikes on runoff events |
| `compaction` | From heavy machines on wet soil; lowers speed + yield |
| `seedbank` | Residual weed seed load (drives reinfestation rate) |
| `last_applied` | Fertilizer/lime log (day, product, amount) |

---

## 4. Crops (per field — a field grows at most one crop in v1)

Represented *in* the field entity, plus:

| Field | Notes |
|---|---|
| `stand_health` | 0–100 composite (crop stand, not timber) — pests, disease, nutrient, water |
| `yield_quality_integral` | **Running per-day quality accumulator** from planting to harvest (04 §6): each tick contributes stress/management quality; this *is* the yield basis at harvest, not a one-shot end formula |
| `yield_potential` | Ceiling at establishment (soil × seed × planting-date fitness) |
| `scouted_yield_estimate` | Noisy agent-visible forecast from `scout_field` only |
| `irrigation_scheduled` | Linked to automations |
| `insurance_enrolled` | Per-field flag (08-finance-land) |
| `maturity_reached_day` | Set when GDD complete; harvest clock starts |

---

## 5. Harvested Inputs & Inventory

**Entity: `CommodityLot`**

| Field | Notes |
|---|---|
| `crop`, `quantity_bu` (or kg) | |
| `quality_grade` | Set at harvest from yield-quality integral + harvest-time factors (moisture at combine, harvest delay losses) |
| `moisture` | Live: dries/spoils per storage conditions |
| `storage_location` | on_farm_silo / leased_elevator / in_transit |
| `held_since_day` | Holding cost & deterioration |

**Entity: `Supply`**: seed, fertilizer, pesticide, fuel, vet supplies, feed types — qty, unit cost, shelf life where relevant.

**Entity: `FinishedGoods`**: eggs, milk, wool, honey, processed meat — perishability where relevant.

---

## 6. Livestock (herds, per species-group)

**Entity: `Herd`**

| Field | Notes |
|---|---|
| `species`, `breed` | Chicken/cattle/pig/sheep (+ bee colony — §7) |
| `head_count` | Buckets: `juveniles`, `females`, `males`, `finishers` |
| `avg_weight`, `avg_age_days` | |
| `feed_type_current`, `ration_per_tick` | Ration drains **¼ daily need per tick** — can hit zero mid-day |
| `feed_reserve_ticks` | Computed: inventory ÷ per-tick draw |
| `hunger_tier` | 0–4; raised at the tick inventory hits zero (any phase) |
| `health` | 0–100; disease state machine (exposed/infectious/recovered) |
| `productivity` | 0–1.3 multiplier (feed/health/stress/heat) |
| `gestation_timer_ticks` | Advances every tick; **parturition may fire any tick** (day or night) |
| `breeding_status` | Gestation, litter timers, insemination options |
| `housing` | Pasture/confined/barn |
| `vaccinated`, `vet_last_visit` | |
| `labor_event_pending` | Flag when parturition/complication fires on a Night tick — surfaces Morning |

---

## 7. Pollination & Apiary

**Entity: `Apiary`**

| Field | Notes |
|---|---|
| `hive_count`, `hive_health` | 0–100 avg colony strength |
| `queen_status` | Queenless risk |
| `mite_load` | Parasite pressure (seasonal rise) |
| `honey_inventory` kg | |
| `forage_index` | Derived per tick from weather + bloom calendar |
| `pollination_contracts[]` | Active: field(s) served, fee, window |
| `sugar_syrup_stock` | Emergency feed inventory |

See 06-bees for rules and the crop-yield coupling.

---

## 8. Equipment, Work Orders & Infrastructure

**Entity: `Machine`**

| Field | Notes |
|---|---|
| `type`, `model_tier` | T2 row-crop tractor, class 7 combine, etc. (13) |
| `condition` 0–100 | Degrades with *distance-worked*, not just hours |
| `distance_worked_km`, `last_service` | Maintenance schedule tied to wear/distance |
| `fuel_rate_per_km` | Effort multiplier by operation/soil |
| `working_speed_kph`, `implement_width_m` | Publishable physics for work-order math (04 §5, 09) |
| `location` (yard / field X / elevator) | Positioning affects haul legs |
| `operator_required` | Skill-gated |
| `out_of_service` | Awaiting repair |
| `implements[]` | Own condition; width class |

**Entity: `WorkOrder` — the unit of real fieldwork (NEW central concept)**

| Field | Notes |
|---|---|
| `order_id` | |
| `operation` | till / plant / fertilize (incl. lime & manure) / spray / weed (mechanical / hoe) / irrigate_run / harvest (grain or forage cut) / roll / mulch / stone_pick / bale_straw / haul / custom-hire marker |
| `field_id`, `machine_id`, `operator_id` | Hard binding — neither assignable elsewhere until released |
| `total_pass_distance_km` | Computed at dispatch: f(acres, implement width, passes, headland turns) |
| `remaining_distance_km` | Decremented each tick while running |
| `speed_modifier` | Soil, wetness, condition, operator skill |
| `fuel_remaining_estimate` | Recomputed live |
| `status` | pending / running / paused_weather / paused_operator / complete / cancelled |
| `paused_reason` | e.g., `field_not_trafficable`, `rain`, `fatigue` |
| `progress_pct` | remaining ÷ total |
| `continues_overnight` | Standing instruction for Night-tick progression |
| `started_tick`, `last_progress_tick` | Audit |

Work orders progress **every tick** (01 §Resolution §1). A 160-acre plant at 6 km/h is 2–3 days; agents must plan harvest weeks ahead.

**Entity: `Structure`**: silo (capacity, condition, aeration), barn, well/pump, fence, workshop (repair speed), fuel tank, greenhouse, grain dryer, cold storage — capacity, condition, running cost.

---

## 9. Labor

**Entity: `Worker`**

| Field | Notes |
|---|---|
| `name`, `wage_rate` | |
| `skills` | 1–10: `machinery`, `field`, `livestock`, `logistics` |
| `reliability` | No-show probability per day |
| `employment` | hired/seasonal/day-labor/contractor; contract end day |
| `bound_work_order` | Null or order id — committed until released |
| `assignment_today` | Non-work-order tasks (feeding, vet assist, scouting) |
| `fatigue_ticks` | Consecutive assigned ticks; degrades speed, raises wage demand |

**Entity: `LaborMarket`**: weekly seeded candidate refresh; caps and bid mechanics in 09-labor-machinery.

**Entity: `ContractorMarket`** (custom hire): regional pool of combine/harvest crews with **seasonal scarcity curve** — capacity books up as the regional harvest approaches; rates rise; at peak, pool can be sold out if the agent left booking too late (09 §2, 13 supplier entries).

---

## 10. Finance

| Field | Notes |
|---|---|
| `cash` | |
| `accounts_receivable` | T+1 sale settlements |
| `loans[]` | Tier, principal, rate, due_day, status |
| `credit_line` | Available revolver |
| `insurance_policies[]` | Crop (per field), livestock, liability — premiums, triggers, payouts |
| `grants[]` | Applied/approved/rejected; disbursement schedule; obligations |
| `fixed_costs_daily` | Posted Night tick |
| `ledger` | **Append-only full-year transaction log** — the agent's books of record; queryable any date range via tools (see §14) |
| `net_worth_components` | Derived for scoring |

---

## 11. Markets & Contracts

| Field | Notes |
|---|---|
| `spot_prices` | Per commodity; settle once daily at Evening close |
| `futures_positions[]` | Commodity, month, bushels, entry, side, margin |
| `standing_offers` | Limit orders |
| `buyer_contracts` | Forward delivery obligations |
| `supply_contracts` | Standing input orders with delivery schedule |
| `transport_queue` | Loads awaiting truck availability |

---

## 12. Weather & Environment

| Field | Notes |
|---|---|
| `current_window` | Conditions for the phase just ticked (temp, precip, wind, humidity) |
| `today_observed` | Running sum: high/low, precip total so far |
| `forecast[7]` | Refreshed each Morning |
| `soil_temp_2in` | Planting viability gate |
| `growing_season_stats` | Cumulative GDD, precip |
| `drought_index`, `flood_stage` | Rolling stress indices |
| `trafficability_cache` | Per-field flag recompute each tick |

---

## 13. Event Ledger

| Field | Notes |
|---|---|
| `active_events[]` | Ongoing: pest pressure, drought stage, strike, price shock windows |
| `staged_events[]` | Rolled, awaiting Morning reveal |
| `instant_events_today[]` | Fired mid-day; included in the current phase update |
| `event_history[]` | Adaptability scoring input (11) |

---

## 14. Knowledge Base & Agent Memory (agent-owned)

Persisted alongside world state, carried between days:

| Component | Notes |
|---|---|
| `scratchpad` | Free-form text, persists whole run |
| `kv_store` | Key → value, agent-managed |
| `records.financial.detail` | **Rolling 30 days** of daily P&L lines (auto, pruned) — recent operational texture |
| `records.financial.monthly` | **Permanent monthly P&L summaries** (12 rows by year-end) — auto-appended at each month boundary; never pruned |
| `records.operations` | Rolling 30-day window: field activity, herd snapshots, machine status, work-order history |
| `records.market` | Rolling 30-day closing prices + season-to-date high/low |

**Full financial history is never out of reach:** the tools `get_ledger(from_day, to_day, category)` and `get_financial_report(days | from_day, to_day)` query the complete transaction ledger for the whole year on demand (03-agent-protocol). The KB's auto-records are a *convenience cache*, not the archive — 14 days was too short for a 365-day run, so detail is 30 days plus permanent monthly summaries, with the full ledger one tool call away at any time.

The agent sees *only what it writes* (plus auto-records) in tomorrow's briefing context — FoodTruck Knowledge Base rules.

---

## State Lifecycle Summary

```
MORNING tick  → reveal staged events, deliveries, overnight weather/events,
                livestock labor outcomes, work-order progress
AFTERNOON tick→ daytime weather, continued work orders, biotic step,
                livestock feed draw, mid-day event possible
EVENING tick  → price close, settlements posted to receivable, storage step,
                transport progress
NIGHT  tick   → automations, overnight weather (frost etc.), work orders
                continue if standing instruction, wear, daily fixed costs,
                interest, wages, event rolls for staging, checkpoint
```

All mutations flow through the tick resolver; tool calls only *enqueue intents* validated against current state.

---

## Invariants (engine must enforce)

1. Cash cannot go below drawable credit at tool time for *discretionary* actions; automatic debits still post and may drive negative (08).
2. A machine or worker bound to a WorkOrder is never double-assigned.
3. Inventory quantities never go negative (consumption clamps + flags); feed hitting zero raises hunger at that tick.
4. Soil N ≥ 0; crop uptake clamps at available N.
5. Storage capacity is hard-capped; overflow → field-spoilage path.
6. Lease/loan payments post on schedule regardless of agent action; missed → escalation (08).
7. Every tick mutation is logged for replay; state hash chain unbroken (12).
8. Work-order remaining distance only decreases while `running`; pause states freeze progress but not the calendar.

---

*Next: [03-agent-protocol.md](03-agent-protocol.md) — observations, tool-call contract, rounds, and memory interfaces.*
