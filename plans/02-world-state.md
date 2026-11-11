# 02 — World State Model

**Scope of this doc:** every category of state the simulation tracks, its sub-entities, key fields, and lifecycle notes. This is the domain model the Bun/TypeScript engine will embody — no code here, just the complete inventory of "what exists."

State is conceptually one document (`FarmState`) persisted per phase snapshot; child structures are referenced below. Field/section names are provisional but should be treated as the canonical vocabulary for tools and observations.

**Timing model reminder (01-game-loop):** the world **ticks at the end of every phase** — Morning, Afternoon, Evening, and Night. All "nightly" processes below mean "each tick unless noted"; processes that are truly daily (fixed-cost posting, wage accrual) run once at the Night tick.

---

## 1. Run / Clock

| Field | Notes |
|---|---|
| `run_id` | UUID per evaluation run |
| `seed` | Hidden from the model; operator-held for evaluation and audit, with a commitment in public run records |
| `day` | 1–365 |
| `phase` | morning/afternoon/evening/night |
| `tick_count` | Monotonic tick index (day × 4 + phase offset) — used for all rate math |
| `season` | Derived from date |
| `weekday` | Day 1 = Monday; drives business hours, auctions and some demand factors |
| `daylight_hours` | Computed for 42°N; gates field hours and Night work |
| `phase_budget` | Remaining crew/machine/truck/field hours this phase (01 §Phase Action Budget) |
| `task_queue[]` | Accepted-but-waiting physical tasks with priority, estimated start and reserved resources |
| `rng_streams` | Named seeded streams (weather, events, market, livestock, labor, disease, npc) — see 10-weather-events |

---

## 2. Farm Identity & Standing

| Field | Notes |
|---|---|
| `farm_name` | Cosmetic |
| `region` | Single region in the current design: Central Iowa (13-content-catalogs) |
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

The legacy model below is the `standard` ruleset truth (whole-field scalars, one active crop). In `realism_v1` (see 27) each field carries 1–6 `zones[]` (`ZoneState`: acres with `sum <= field.acres`, headland remainder; soilClass/slope/drainage/yieldPotentialPct; per-zone soil override, weedSeedbank, sprayDamage, pest/disease, lastScouted, per-operation `progress`, prescriptionId) plus an optional `gridRef` (1/5/10 m raster, 64-cell chunks). Per-zone soil, scouting, history, and progress are authoritative in `realism_v1`; top-level field scalars remain as acres-weighted roll-ups for backward-compat observers.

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
| `prior_crop`, `prior_crop_history[]` | Crop history across years — drives rotation disease/rootworm pressure, nutrient carryover and herbicide restrictions |
| `field_shape`, `obstacle_pct`, `headland_width_m` | Geometry inputs to field efficiency and pass-distance (small/irregular fields cost more) |
| `water_bodies[]`, `buffer_strips[]` | Setbacks for spraying/manure/NMP compliance and drift complaints |
| `pesticide_phi_until_day` | Pre-harvest interval gate; harvest refused before this date |
| `pending_lab_results[]` | Soil/forage/grain samples awaiting results (1–3 days) |
| `active_work_orders[]` | Backrefs to orders bound to this field |

**Entity: `Soil` (per field; per zone in `realism_v1` via `zoneSoils` override)**

| Field | Notes |
|---|---|
| `nitrogen_lb_ac`, `phosphorus`, `potassium` | N-P-K budget |
| `ph` | Crop optimum band |
| `organic_matter` | Slow-moving; builds with cover/manure, degrades bare/intensive till |
| `erosion_index` | Cumulative; spikes on runoff events |
| `compaction` | From heavy machines on wet soil; lowers speed + yield |
| `seedbank` | Residual weed seed load (drives reinfestation rate) |
| `last_applied` | Fertilizer/lime log (day, product, amount) |

### Additional per-field and per-farm state

- **Field microclimate/drainage:** `frost_risk_offset`, `drydown_rate`, `wet_spot_pct`, `tile_drained` (bool + condition), `slope_class` — drive per-field weather outcomes (10 §2) and trafficability.
- **Seed lots:** inventory entries carry `germination_pct`, `vigor`, `trait`, `treatment`, `test_date`, `storage_condition` (04 §6).
- **Herbicide history:** per-field `resistance_pressure` by mode of action, rolling spray-record log (also feeds compliance records).
- **Counterparty standing:** landlord/supplier/buyer/labour/regulator scores (08 §6).
- **Owner-operator:** built-in worker `W-owner` (09 §1) with hour cap and fatigue; no wage.
- **Household draw & macro indices:** monthly draw schedule; interest-rate path and input/commodity index state (08 §6).
- **Filings:** deadline calendar and filed/missed status per report (08 §6).
- **Realism-extension state (04, 07, 08, 09, 05):**
  - *Field:* `tile_condition`, `waterway_condition`, `wet_spot_pct`, `soil_test_levels{P,K,pH,OM,Zn,S}` (last lab values + date), `scn_egg_count?`, `weed_seedbank{species}`, `herbicide_sites_used[]` (site-of-action history), `pest_pressure{item: 0–1}`, `disease_inoculum{item}`, `planting_record{date, rm, sku_id, population, depth, soil_temp}`, `application_log[]` (product, rate, date, applicator, wind, PHI/REI end dates), `insurance_unit_id`, `lease_id?`, `landlord_id?`, `prevented_plant_flag`, `stand_count?`.
  - *Seed/hybrid SKU (catalog, referenced from state):* `rm`, `traits[]`, disease ratings, standability, drydown, treatment, `lot_germination`, `lot_age_days`.
  - *Lease:* `type` (fixed/flex/share), `rent_terms`, `installment_dates`, `notice_deadline`, `landlord_share{crop,inputs}`, `renewal_state`, `landlord_score`, `improvement_clauses[]`.
  - *Insurance policy:* plan, coverage level, unit structure, `approved_yield{crop}`, `projected_price`, `harvest_price?`, `acreage_report_status`, `notice_clock{event_id → deadline}`, `adjuster_hold{field}`, `claim_state`.
  - *Tax:* cash-basis ledger view, estimated payments made, prepaid-input total, deferred receipts, depreciation schedule per asset, tax accrual.
  - *FSA:* base acres per crop, ARC/PLC election, enrolment status, receivable for next-October payment.
  - *Marketing:* `marketing_plan` (agent-written, in KB), sold-forward bushels per crop and delivery month, deferred-pay lots, scale-ticket history (`ticket_id`, lot, weights, moisture, test weight, damage, toxin, discounts).
  - *Bin (`StorageUnit`):* `temp_cable[]`, `moisture_cable[]`, `fan_hours`, `aeration_state`, `hot_spot_risk`, `insect_level`, `sanitation_date`, `entry_protocol_state`, `fill_date`; dryer state (`capacity`, `fuel_tank`, `batch`).
  - *Machine:* `calibration{planter,sprayer,combine,tyres}`, `parts_on_order`, `settings`, `gps_subscription`, `winterised`.
  - *Worker/farm safety:* `certifications[]`, `safety_briefing_date`, `injury_state`, `ppe_stock`, `incident_log[]`, `owner_hours_week`.
  - *Regulatory/standing:* `inspections[]`, `complaints[]`, `permits[]`, `road_restriction_calendar`, `applicator_licence_expiry`.
  - *Herd:* `bcs`, `mineral_status`, `parity`, `calving_date_est`, `withdrawal_until{treatment}`, `biosecurity_score`, `quarantine_state`, `tag_ids[]`.
  - *Upkeep (09 §10):* `upkeep_items[]` (`kind`, `target`, `due_window`, `hours`, `materials_cost`, `debt_points`, `consequence_if_deferred`), `overhead_reserve_hours`, `deferred_upkeep_debt{machinery, structures, land, fences, records, livestock, admin}`, `last_done{kind,target}`.
  - *Programmes (08 §5):* `programme_contracts[]` (programme, acres/practice, start, term, obligations, payments due, clawback exposure), `application_queue[]` (status, lag clock), `funds_remaining_pct{programme}` (true value hidden), `stacking_conflicts[]`, `ad_hoc_programme_events[]`, `credit_products[]` (government/guaranteed/storage/dealer/supplier terms).
  - *Ancillary income (08 §5):* `off_farm_jobs[]` (person, hours/week, wage, benefits), `custom_job_offers[]` and `custom_jobs[]` (rate, window, machine, certification, status), `rental_agreements[]` (grazing, storage, easements, hunting), `ancillary_income_ledger`.
  - *Household:* `household_draw`, `health_cover_state`, `family_obligation_calendar[]`.
  - *Lender and business (08 §9):* `lenders[]` (limit, borrowing_base, rating, covenants{metric, threshold, last_value}, next_review, waivers[], liens[]), `entity_type`, `records_quality`, `coop_equity{coop, allocated, cash_patronage}`, `audit_queue[]`, `owner_age`, `retirement_balance`.
  - *Insurance portfolio (08 §4):* `policies[]` (type, sum_insured, deductible, renewal_day, exclusions[], open_claims[]).
  - *People and wellbeing (09 §11):* per person `fatigue`, `sleep_debt`, `stress`, `health`, `onboarding_ramp_day`, `job_satisfaction`, `reliability`, `retention_offer?`.
  - *Information network (09 §12):* `rumours[]` (source, claim, stated_confidence, true_value hidden), `attended_events[]`, `knowledge_flags[]`, `advisor_relationships{source → quality, bias}`.
  - *Waste and housekeeping (09 §13):* `waste_inventory{chemical_containers, expired_chemical, used_oil, dead_stock_hours, plastic}`, `spill_log[]`, `well_status`.
  - *Contracts and seed (07 §3):* `contract_programs[]` (programme, isolation/cleanout state, lot tests), `seed_inventory[]` (licence terms, saved-seed flag, treated flag).
- **Multi-year state:** `year_index` is recorded on the calendar and dated ledger entries; annual obligations recur by crop/calendar year. Each field retains enough crop, yield, input, tillage, and amendment history to apply the rotation and carryover rules in 04. Soil, infrastructure, equipment wear, herd age, debt, contracts, reputation, and memory state and engine records persist across year boundaries unless an explicit annual rule says otherwise.

---

## 4. Crops (per field — one active crop at a time in `standard`; per zone in `realism_v1`, see 27 §5)

Represented *in* the field entity (plus per-zone `ZoneCropExtension`: cropStand, plantingDay/Year, populationFactor, seedSku/Lot, rowSpacing/stripWidth, companionZoneId, standStatus, PHI, soilTempCAtPlant, priorCropHistory), plus:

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

**Entity: `FinishedGoods`**: eggs, milk, wool, honey, processed meat — perishability, grade and quality attributes where relevant.

**Entity: `FeedStock`**: hay, silage, straw, grain feed, pellets, mineral — quantity, moisture/quality, storage location, spoilage clock.

**Entity: `StandingCrop`** (for year-end valuation and replant): field, crop, expected biological yield, integral-to-date, harvest window — valued as a biological asset in NAV.

**Entity: `PrepaidInput`**: paid-for-but-undelivered seed/fertilizer/fuel — value carried in NAV and delivered on schedule.

---

## 6. Livestock (herds, per species-group; cohorts/individuals in `realism_v1`, see 27 §7)

**Entity: `Herd`**

The `standard` rows below remain authoritative for whole-herd behavior. In `realism_v1` each herd optionally carries `cohorts[]` (≤64 pens/subgroups: housingId, rationId, ageClass, head, avgWeightKg, healthPct) and `individuals[]` (≤5000: tag, sex, ageDays, weightKg, BCS, sire/dam, SEIR healthStatus + diseaseId/injuryId, withdrawalUntil, lactation/milk/SCC, status). Detail level `herd|cohort|individual` is run-config gated; `herd` detail leaves aggregates untouched (legacy hashes).

| Field | Notes |
|---|---|
| `species`, `breed` | Chicken/cattle/pig/sheep (+ bee colony — §7) |
| `head_count` | Buckets: `juveniles`, `females`, `males`, `finishers` |
| `avg_weight`, `avg_age_days` | |
| `feed_type_current`, `ration_per_tick` | Ration drains **¼ daily need per tick** — can hit zero mid-day |
| `feed_reserve_ticks` | Computed: inventory ÷ per-tick draw |
| `water_source`, `water_reserve_ticks` | Daily water need; frozen/broken supply raises a thirst tier |
| `hunger_tier`, `thirst_tier` | 0–4; raised at the tick inventory hits zero (any phase) |
| `feed_storage[]`, `manure_storage` | Hay barn/bunker/bin capacity and fill; manure/slurry storage capacity and runoff risk |
| `pregnancy_checked_day`, `pregnancy_status` | Bred ≠ pregnant; vet check confirms before the calving/lambing plan is real |
| `health` | 0–100; disease state machine (exposed/infectious/recovered) |
| `productivity` | 0–1.3 multiplier (feed/health/stress/heat) |
| `gestation_timer_ticks` | Advances every tick; **parturition may fire any tick** (day or night) |
| `breeding_status` | Gestation, litter timers, insemination options |
| `housing` | Pasture/confined/barn/freestall |
| `vaccinated`, `vet_last_visit` | |
| `labor_event_pending` | Flag when parturition/complication fires on a Night tick — surfaces Morning |
| `days_in_milk`, `days_pregnant`, `dry_head`, `lactating_head` | Dairy only; drives the lactation curve and dry-off |
| `milk_lb_day`, `milk_fat_pct`, `milk_protein_pct` | Dairy only; product quality and price components |
| `scc`, `bulk_tank_temp_c`, `cooling_ok` | Dairy only; SCC discounts, ≤4 °C cooling, dump events |
| `withdrawal_until_day`, `mastitis_cases`, `lameness_cases` | Dairy only; residue blocks milk sale |
| `manure_storage_t`, `parlor_capacity`, `bulk_tank_capacity_l` | Dairy facilities and slurry capacity |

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
| `fuel_tank_L`, `fuel_level_L` | Machine tank; work stops when empty until refuelled |
| `working_speed_kph`, `implement_width_m` | Publishable physics for work-order math (04 §5, 09) |
| `engine_hours` | Second wear/service basis alongside distance |
| `location` (yard / field X / elevator) | Positioning affects haul legs; `move_machine` consumes time |
| `operator_required`, `required_certification` | Skill/licence gated (sprayer, truck/CDL) |
| `out_of_service`, `repair_parts_eta` | Awaiting repair; parts lead time can extend downtime |
| `lights` | Enables night-safe operations after dark |
| `grain_tank_bu`, `grain_tank_level_bu` | Harvest pauses `tank_full` if no truck/grain cart to unload |
| `attached_implement`, `header` | Explicit implement/header compatibility; changing consumes edge time |
| `implements[]` | Own condition; width class; separate assets |

**Entity: `WorkOrder` — the unit of real fieldwork (NEW central concept)**

In `realism_v1` (see 27 §4) orders carry zone coverage: `zoneId?/zoneAcres?/zones[]`, `coverage {cellM, doneRuns[], doneAcres}`, `zoneProgress`, `committedZones[]`; `progress_pct` is derived as `doneAcres/orderAcres × 100`. Zone completion commits idempotently with `ZONE_COMPLETE`; till/mulch/roll/weed/stone_pick/bale_straw apply proportional field effects per zone, while plant/fertilize/spray/harvest record coverage for zone-gated agronomy.

| Field | Notes |
|---|---|
| `order_id` | |
| `operation` | till / plant / fertilize (incl. lime & manure) / spray / weed (mechanical / hoe) / terminate_cover / irrigate_run / harvest (grain or forage cut) / unload_grain / roll / mulch / stone_pick / bale_straw / haul / transport_machine / construct / custom-hire marker |
| `field_id`, `machine_id`, `operator_id` | Hard binding — neither assignable elsewhere until released |
| `total_pass_distance_km` | Computed at dispatch: f(acres, implement width, passes, headland turns) |
| `remaining_distance_km` | Decremented each tick while running |
| `speed_modifier` | Soil, wetness, condition, operator skill |
| `fuel_remaining_estimate` | Recomputed live |
| `status` | pending / running / paused_weather (auto-resumes) / paused_operator (manual resume only) / complete / cancelled; plus `priority`, `resume_conditions` |
| `paused_reason` | e.g., `field_not_trafficable`, `rain`, `fatigue` |
| `progress_pct` | `completed / total` (0–100%); remaining is `1 − progress_pct` |
| `continues_overnight` | Standing instruction for Night-tick progression |
| `started_tick`, `last_progress_tick` | Audit |

Work orders progress on **every tick with effective field hours** (01 §Resolution §1); the Night tick only advances them under an overnight standing instruction with lights. A 160-acre plant with a 6 m planter at 6 km/h is 2–3 field days; a 12 m planter is ~1.2–1.4 days (24 §6). Agents must plan harvest weeks ahead.

**Entity: `Structure`**: silo (capacity, condition, aeration), barn, hay barn, manure/slurry store, well/pump, water system, fence, workshop (repair speed), fuel tank, greenhouse, grain dryer, cold storage, grain bin, livestock handling facility — capacity, condition, running cost, and (where relevant) environmental compliance.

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
| `accounts_payable[]` | Inputs delivered but unpaid, accrued wages, utilities, service invoices |
| `prepaid_inputs[]` | Paid-forward seed/fertilizer/fuel awaiting delivery |
| `loans[]` | Tier, principal, rate, due_day, status |
| `credit_line` | Available revolver |
| `property_tax_accrual` | Daily accrual, posted at the tax date |
| `payroll_burden` | Employer taxes/workers' comp/benefits on wages |
| `insurance_policies[]` | Crop (per field), livestock, liability — premiums, triggers, payouts |
| `grants[]` | Applied/approved/rejected; disbursement schedule; obligations |
| `fixed_costs_daily` | Posted Night tick |
| `ledger` | **Append-only full-year transaction log** — the agent's books of record; queryable any date range via tools (see §14) |
| `net_worth_components` | Derived for scoring |

**Entity: `PolicyRecord`** (insurance and programme policies; referenced by 08 §4)

| Field | Notes |
|---|---|
| `policy_id`, `type` | crop / livestock / liability / forage-rainfall / programme |
| `plan`, `coverage_level`, `unit_structure` | RP, RP-HPE, YP, ARPI, etc.; enterprise/basic/optional units |
| `liability`, `gross_premium`, `subsidy`, `farmer_paid_premium` | Gross vs farmer-paid must match 24 §9.1 |
| `approved_yield{crop}`, `projected_price`, `harvest_price?` | APH defaults per 24 §9.2 |
| `fields[]`, `insured_acres` | Unit membership |
| `sales_closing_day`, `acreage_report_day`, `premium_due_day`, `renewal_day` | Calendar-driven |
| `notice_clock{event_id → deadline}`, `adjuster_hold{field}`, `claim_state` | Loss-notice and claim lifecycle |
| `exclusions[]`, `endorsements[]`, `status` | Active/cancelled/expired |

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
| `delivery_appointments[]` | Elevator/processor slots; peak-week slots scarce; queue time is real |
| `product_lots[]` | Eggs/milk/wool/honey/meat with grade, age and cold-chain status |

---

## 12. Weather & Environment

| Field | Notes |
|---|---|
| `current_window` | Conditions for the phase just ticked (temp, precip, wind, humidity) |
| `today_observed` | Running sum: high/low, precip total so far |
| `forecast[7]` | Refreshed each Morning |
| `soil_temp_2in` | Planting viability gate |
| `snow_depth_cm`, `frozen_soil` | Winter trafficability, water access, manure rules, insulation |
| `wind_chill`, `humidity`, `solar` | Livestock stress, hay drying, spraying, evapotranspiration |
| `daylight_hours` | Effective field hours for the day |
| `growing_season_stats` | Cumulative GDD, precip |
| `drought_index`, `flood_stage` | Rolling stress indices |
| `trafficability_cache` | Per-field flag recompute each tick, by machine class |

---

## 13. Event Ledger

| Field | Notes |
|---|---|
| `active_events[]` | Ongoing: pest pressure, drought stage, strike, price shock windows |
| `staged_events[]` | Rolled, awaiting Morning reveal |
| `instant_events_today[]` | Fired mid-day; included in the current phase update |
| `event_history[]` | Adaptability scoring input (11) |

---

## 14. Agent Memory & Engine Records

Persisted alongside world state, carried between days:

| Component | Notes |
|---|---|
| `memory_state` | The agent's cross-day memory: versioned, schema-validated document (`plans`, `commitments`, `hypotheses`, `watch`, `beliefs`, `lessons`, `notes`), edited only by `update_memory` delta patches (03 §6.5). Deleted/overwritten entries go to `memory_archive` |
| `memory_archive` | Prior versions and deleted entries with deletion day; never pruned, retrievable via `get_memory(archive=true)` |
| `scratchpad` | Free text, **within-day only**; cleared at session close; retained in the run bundle for diagnostics, never shown to a later day |
| `records.financial.detail` | **Rolling 30 days** of daily P&L lines (auto, pruned) — recent operational texture |
| `records.financial.monthly` | **Permanent monthly P&L summaries** — 12 rows per calendar year, auto-appended at each month boundary; never pruned |
| `records.operations` | Rolling 30-day window: field activity, herd snapshots, machine status, work-order history |
| `records.market` | Rolling 30-day closing prices + season-to-date high/low |

**Full financial history is never out of reach:** the tools `get_ledger(from_day, to_day, category)` and `get_financial_report(days | from_day, to_day)` query the complete transaction ledger across the run on demand (03-agent-protocol). The KB's auto-records are a *convenience cache*, not the archive — daily detail and monthly summaries are retained for every year, with the full ledger available at any time.

The agent sees its memory state, a compact current-state briefing and relevant recent changes; it may retrieve historical records and archived memory through filtered, paginated tools. As in FoodTruck Bench, the daily conversation is fresh, but the engine's auto-records are not replayed into every prompt.

**Agent-managed memory:** the benchmark persists the complete memory state, archive and records without a benchmark token cap or silent truncation. Memory-state section limits are published schema rules that reject explicitly (03 §6.5). Briefings are relevance-bounded; complete records remain available through explicit retrieval and pagination.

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
7. Every tick mutation and phase snapshot is recorded for post-run analysis; archive checksums detect altered files (12).
8. Work-order remaining distance only decreases while `running`; pause states freeze progress but not the calendar.
9. Phase capacity (crew/machine/truck/field hours) is never oversubscribed: reservations + queued tasks ≤ budget.
10. A machine bound to a work order is not simultaneously queued for another task; a worker likewise.
11. Feed, water, fuel, seed, chemical and manure storage never go negative; hitting zero raises the relevant tier/flag at that tick.
12. A crop cannot be harvested before its `pesticide_phi_until_day`; a combine cannot harvest with a full grain tank and no unloading resource.

---

*Next: [03-agent-protocol.md](03-agent-protocol.md) — observations, tool-call contract, rounds, and memory interfaces.*
