# 07 — Markets, Storage & Logistics

**Scope of this doc:** how farm output turns into cash — commodity price formation, spot vs. storage vs. futures vs. forward contracts, livestock-product markets, and the physical logistics chain (silos, trucks, elevators, processors).

Determinism stance: the price path is a pure function of `(seed, day, market-state, agent's own market impact)`. Same seed ⇒ same curve for every model.

---

## 1. Commodity Price Model (spot)

Published as a **factor list with deterministic equations and coefficients** in the rules/catalog. Calibration values may be provisional during planning, but must be fixed and hash-identified for comparative evaluation; seed variation affects stochastic draws, not the underlying scoring/economic formula.

```
spot_price(crop, day) = base_price(crop)
                      × seasonal_curve(day)        ← harvest supply dip, spring scarcity
                      × trend(day)                 ← seeded random-walk component
                      × region_basis(our freight distance)
                      × demand_news(day)           ← seeded demand shocks (biofuel, export)
                      × inventory_carry(days_held_by_market)
                      × price_shock_event(day)     ← black swan windows (10-weather-events)
                      × farm_market_impact(sold_bu_today_by_agent)
```

### Key properties

- **Settlement time:** one official close per day at **Evening**. `sell_spot` during Evening executes at *today's* close. Morning/Afternoon sales orders queue for the Evening close (order placement in E is immediate; earlier phases queue — decision: allow `sell_spot` in Evening only to keep one settlement event/day).
- **Seasonal curve:** prices dip around regional harvest (Sep–Oct supply surge) and firm pre-harvest (Jun–Aug). Rewards understanding *when the market pays*.
- **Farm market impact:** selling an enormous share of a bushel-year's local volume depresses the close (FoodTruck analog: flooding the market). Daily impact cap keeps realism without weird cliffs; large sellers should split across days/elevators.
- **Two elevators:** different base freight → slightly different bids (spatial arbitrage, tiny but real; hauling costs must net out).
- **History visibility:** `get_market_prices` returns closes for the pruned window (e.g., 30 days) + futures curve; no future prices are ever exposed.

### Price series & trend

The exogenous walk is seeded per season — every model on that season's leaderboard faces the same base market path and shocks, while a later season uses a new seed. Agent-specific volume and market impact still affect local quotes according to the published rules. Trend component has momentum windows (a week-long rally) so "held 5 days longer" can pay or punish; the black-swan catalog includes sudden crashes/spikes (e.g., "export corridor closed: −12% corn, 6-day window").

### Current implementation slice (provisional)

The engine now closes crop prices once per Evening from catalog-backed base prices for crops with sale-unit prices. Its seasonal reference applies a 4% Gaussian pre-harvest premium and a 10% harvest discount; seeded daily common/crop shocks use 0.6%/1.2% volatility with 12% mean reversion. These parameters and crop peak dates are provisional, not calibrated acceptance values. This slice does not yet implement input-price coupling, regional basis, multiple local bids, farm-volume impact, a historical close series, or futures curves.

The initial forward path offers spot plus 450 basis points, validates the selected buyer against catalog crop channels, locks the price at signing, and settles matching inventory with the current grade discount. A quantity shortfall is charged at the current close plus the planned $0.15/unit penalty. Public contracts settle at the selected buyer's catalog delivery slot; when omitted, the tool uses the buyer's first listed slot. Direct engine contracts without a slot retain the legacy Evening delivery. Slot throughput, queues, hauling, capacity, contract quality specifications, and HTA/basis/minimum-price variants are not modeled.

The deferred-payment path accepts `type="deferred_pay"` with a later `payment_day`, prices from the engine's current spot quote at signing, and delivers inventory at the selected buyer slot. Net proceeds are recorded as receivables and transferred to cash on the scheduled Evening; missed-payment/default risk and tax-timing effects are not modeled.

Grain and oilseed lots can be assigned to an installed bushel-capacity structure with `store_grain`; occupancy is tracked by structure and over-capacity storage is rejected. Provisional nightly shrink applies only to stored bushel lots. If a stored lot has recorded moisture above its profile's safe-moisture maximum, the engine tracks phase-window hours and warns once at the shortest supplied holding duration. Harvest lots currently lack recorded moisture, bin temperature is not modeled, and this warning does not cause loss. Drying/intake throughput, truck hauling, and lot-level spoilage and quality decay remain open.

---

## 2. Four Ways to Sell

| Path | Tool | Timing | Cash | Risk profile |
|---|---|---|---|---|
| **Spot** | `sell_spot` | Evening close, same day | Credited next morning (T+1) after delivery | Takes today's price |
| **Limit offer** | `place_limit_order` | Standing until `expires_day` | On execution | No sale if price never reaches |
| **Futures hedge** | `buy_futures` / `close_position` | Any Evening | Margin posted; gains/losses settle on close | Offsets physical price risk; margin calls if adverse |
| **Forward contract** | `sign_marketing_contract(type="forward")` | Locked price, delivery date | On delivery | Obligation to deliver — failure penalty if short |
| **HTA** | `sign_marketing_contract(type="hta")` | Locks basis; price set later | On pricing + delivery | Basis locked, flat-price risk retained |
| **Basis contract** | `sign_marketing_contract(type="basis")` | Locks basis, delivery window | On delivery | Retains futures/price risk |
| **Minimum-price** | `sign_marketing_contract(type="min_price")` | Floor price plus upside participation | On delivery | Premium/fee for the floor |
| **Deferred payment** | `sign_marketing_contract(type="deferred_pay")` | Delivered now, paid on `payment_day` | Later | Counterparty and tax-timing risk |

`get_market_offers` exposes current buyer/channel offers and each buyer's available delivery slots. `sign_marketing_contract` is the single contract tool; the old `sign_forward_contract` name is retired.

### Futures mechanics (simplified but real)

- Contracts: per-crop, fixed contract months (e.g., corn Dec), sized in bushels (100-bu increments, say).
- **Margin:** posting % of notional; daily settlement — adverse moves draw from cash (margin call event if cash < maintenance margin → forced liquidation event, staged as alert).
- **Physical + hedge pairing:** the classic basis trade — agent sells physical at harvest local price while holding short futures, capturing basis convergence. Deep but teachable.
- Options are **outside the current planned scope** (roadmap).

### Forward contracts

Elevator/processor offers rotate (seeded catalog refreshed weekly): e.g., "deliver 5,000 bu corn by Nov 15 at $5.05 (+22¢ over current spot)". Delivering short → the agent must buy out the shortfall at spot market **+ $0.15/bu administrative penalty** (or forfeit contract value if deprioritized); over-delivering → rejected. Tests obligation tracking across months — obligations appear in `get_upcoming_obligations` and morning alerts as deadlines near.

**Contract variants:** HTA locks the basis and leaves the flat price open until a pricing date; a basis contract locks basis only; a minimum-price contract buys a floor and retains some upside for a premium; a deferred-payment contract fixes price and defers cash. All use the same delivery-obligation and shortfall rules. Futures margin: initial 8% of notional, maintenance 6%, forced liquidation below 4%, same-day margin call (provisional; calibrated in M7).

### Crop-specific marketing channels (root crops, barley, specialty)

| Crop | Primary channel | Notes |
|---|---|---|
| Corn, soybeans, wheat-class grains, sorghum, oats, canola | Elevator spot/limit/futures/forward | Standard path above; futures available for corn, soybeans, wheat only (others price off cash bids and basis) |
| Barley | Feed bid at the elevator, or **malting contract** with moisture/protein/plumpness specs | Contract premium is forfeited if the delivered lot fails spec; failed lot falls back to feed price less discount |
| Potatoes | **Pre-season production contract** (fresh pack or processor) with grade, size profile and defect limits; small uncontracted spot market | Uncontracted tonnage is thinly traded and volatile. Storage in a controlled-temperature potato cellar (own or leased) extends the sale window but carries sprout, rot and shrink risk. Bruise/stone damage at harvest downgrades the lot (04 §5). |
| Sugar beets | **Cooperative contract only**; delivery by campaign window and receiving-station slot (`schedule_delivery`, 03) | Price depends on sugar content; delivery slots are fixed by the processor and long hauls cost tonnage and sugar. No spot market and no futures. |
| Dry beans, sunflowers (oil/confection) | Elevator/processor bid or contract | Confection sunflowers and dry beans carry quality premiums and rejection risk |
| Pumpkins | Niche contract per acre | Perishable; harvest and delivery window ends at hard frost |

An agent that plants a contract crop without a signed contract takes a thin-market price risk. The engine allows it but surfaces the contract status in `get_field_status` and the crop guide.

### Premium, identity-preserved and specialty programmes

Many farms earn margin from contracts that pay a premium for documentation and discipline. Each is a `contract_programs` entry in `contracts_specialty.json` (13 §2) and is listed in `get_market_offers` with its rules.

| Programme | Premium mechanism | Obligations and traps |
|---|---|---|
| **Non-GMO / identity-preserved (IP) corn or soybeans** | Per-bushel premium over the local bid | Must plant an approved non-trait seed SKU; isolation distance and planting/harvest separation from trait fields; cleaned planter, combine, trucks and bin (cleanout hours logged); lot sampling at delivery with a tolerance for off-types; a failed lot is paid at commodity price less a discount and the contract can be cancelled. Weed control is harder (no trait-enabled herbicides: 04 §2) |
| **High-oleic soybeans / food-grade or specialty varieties** | Premium per bushel; sometimes a fixed delivery window | Variety-specific seed SKU; segregated storage; quality test at delivery |
| **Seed-production contracts (seed corn, soybean seed)** | Per-acre/per-bushel payment on top of costs | Female/male row layout and detasseling labour (a large seasonal labour demand), isolation, inspection, moisture limits, rejection risk; contractor supplies seed stock and sets planting and harvest timing |
| **Ethanol-plant and processor delivery programmes** | Basis premium for delivery in a period or a delivery slot | Fixed delivery windows; gate hours and queue; moisture and test-weight limits |
| **Malting barley / food-grade oats** | Premium with specifications | See barley/oats above; residue (chemical) limits; sprout damage rejection |
| **Cover-crop or low-carbon-practice premium programmes** | A small per-bushel or per-acre payment for documented practices | Records and third-party verification; cannot stack with some cost-share (08 §5 stacking rules); payment lag; verification audits |
| **Grain-bank and delayed-price arrangements** | Elevator stores grain and sets the price later for a fee | Counterparty risk if the elevator fails; fee and interest costs; settlement rules (08 §6 tax effect) |

### Seed technology agreements and crop-protection IP

- **Seed licence terms:** patented traits are licensed for a single planting. Saving seed from a trait crop for replanting is prohibited (`LICENSE_REQUIRED`/`REGULATORY_BLOCK` on planting saved seed; a seeded audit event fines the farm). Variety-protected (non-trait) conventional soybeans or small grains may be saved under published rules (`seed_saved` SKU with germination test and cleaning cost) — a real cost-saving tactic with real yield and quality risk.
- **Stewardship obligations:** refuge acreage for insect-protected corn, resistance-management plans, and rotation-restrictions are checked during planting orders and seeded stewardship audits (04 §2).
- **Seed-order rules:** early-order discounts, deposits, non-refundable treatments, and a final cancellation date. Unplanted bagged seed returns carry a restocking fee; seed treated for a crop cannot go to the elevator (feed-and-food restriction).

---

## 3. Storage & The Carry Trade

### Structures

| Store | Capacity | Holding cost/day | Spoilage/humidity risk |
|---|---|---|---|
| On-farm silo (own) | per-structure | Depreciation + aeration energy (small) | Managed if condition good; bad condition or wet grain → spoilage roll |
| Leased elevator space | Fee-based | Storage lease fee/day | Professionally managed (low risk) |
| Ground pile (temporary) | Cheap, big | Very low | **High** spoilage & pest risk — last resort |
| Potato cellar / controlled-temperature store (own or leased) | Per-structure, tonnes | Refrigeration/ventilation energy + depreciation | Sprout, rot and shrink risk by temperature/humidity management; power outage is a critical event (10 §4) |
| Sugar beet pile (field-edge, short-term only) | Cheap, tonnes | Very low | Sugar loss and frost damage accrue daily; delivery slot sets how long a pile can wait |
| In-field (unharvested) | — | 0 cost | Daily loss past harvest window (04-agronomy) |

### Grain physics (per `CommodityLot`)

```
moisture_night = moisture − dry_down(condition, weather humidity)   or + if humid/rain
spoilage_roll  = f(moisture > safe_level, days_held, structure_condition, pest_event)
grade_drift    = penalties once quality leaves grade band
combustion_roll = f(moisture > 18%, days_held_hot, poor_aeration)   ← rare but catastrophic: silo heating → fire event
```

- **Dryer:** wet harvest must be dried (fuel cost/hour) to reach safe moisture (~15% corn) — a standing Evening/scheduling decision with fuel inventory. **Provisional dryer:** portable unit, ~500 bu/hr throughput, $0.08/bu fuel+heat, plugs into yard power. Grain held wet past ~5 days risks fermentation and, in extreme stacked cases, spontaneous combustion (a staged Morning alert: "silo temperature rising — aerate or unload now").
- **Storage lease fee:** leased elevator space $0.005/bu/day; on-farm silo aeration energy $2/day while occupied; ground pile (last resort) loses ~0.5%/day to spoilage/pests.
- Spoilage losses destroy bushels (waste metric) and can flare (staged event: "silo heating detected — aerate now" in Morning).
- **Elevator intake test:** every load sold on arrival is graded (moisture, test weight, foreign material, damage). Wet/dirty loads dock at the scale — a hidden cost of rushing harvest or skimping on cleaning passes. Grade is returned at settlement, visible in the sale receipt.
- **Mycotoxins:** drought stress and late/wet harvest can raise aflatoxin/vomitoxin risk. The elevator may dock, blend or reject the load; a rejected load must be re-routed (feed use, blending, or disposal). Add a `grain_quality_test` result alongside moisture, and let the agent decide whether to test before committing a contract delivery.
- **Quality specs on contracts:** forward contracts can specify moisture/test weight/foreign material. A load that misses spec can be rejected or discounted even if the bushel count is right — obligations are not just quantity.

### Elevator grading, discounts and scale tickets

Every delivery generates a **scale ticket** (gross, tare, net weight, sample moisture, test weight, damage, foreign material, DON/aflatoxin when tested). The ticket, not the farmer's estimate, drives payment and is the document used for insurance and tax.

| Item | Rule (published tables; values in `markets.json`) |
|---|---|
| Base grade | US No. 2 corn: 15% moisture, 54 lb/bu test weight (soybeans 13%, 56 lb/bu); other crops per catalog |
| Moisture shrink | Above base, grain is shrunk (≈1.2–1.4% weight per point for corn) **plus** a drying charge (¢ per point per bushel); both are deducted on the ticket |
| Test weight | Discount per lb below base; heavy discounts under 49–50 lb for corn |
| Damage/foreign material | Discount schedules by percent; heat damage and sprout damage have stricter limits |
| Toxins | DON above ~2 ppm and aflatoxin above 20 ppb (food/feed limits) trigger severe discounts or rejection; separate loads may be directed to a feed or ethanol buyer at a reduced price. Testing is by the elevator; farm tests (`soil_test` kind `grain`) predict but do not bind |
| Weights | Truck scale certified; weight disputes handled by `file_report`; different elevators have different dockage and drying schedules |
| Hours and queues | Elevators close on Sundays/holidays during off-peak, open extended hours in harvest; queues of 15–90 min at the peak; piling, a dryer breakdown or a plant outage closes intake for days; trucks idle during waits and the combine may stop |
| Basis and bid | Quoted per elevator, per delivery month; the basis widens at harvest and narrows into spring; ethanol plants and river terminals offer different bids; the gap is the haul arbitrage |
| Settlement | Cash on delivery (settle same or next business day), deferred payment (tax management), price-later (open price, fee), HTA, basis contract, minimum-price contract, forward contract; each has a counter-party credit risk and a roll or storage fee |

### Drying and aeration

- **On-farm dryer:** throughput (bu/h and points removed) is the limiting resource at harvest; **LP gas** is the fuel (~0.02 US gal per bushel per point of moisture for typical dryers; price spikes at harvest; delivery lead time; tank levels). Running out of LP stops drying; wet corn waits in a wet-holding bin with a short safe-storage life.
- **Harvest-outruns-drying ceiling:** the wet-holding bin has a finite capacity (bu) and each lot carries a safe-hours clock that depends on moisture and temperature (published table; provisional: corn at 20–25% about 48 h at 10 °C and 24 h at 20 °C or warmer, over 25% about 12–24 h). Intake into the dryer is capped at its bu/h, and elevator intake is capped by its queue and hours. Inflow above (dryer rate + elevator intake + free wet-bin space) cannot be stored: the combine must slow or stop (a work-order pause, no loss) or the grain is dumped on the ground, which is a spoilage event. Past the clock, lot loss follows `loss_fraction = 1 − exp(−λ × hours_over)` with a heat-damage grade penalty, then a `silo_heating` event on that lot. There is no soft landing: the ceiling is arithmetic on published capacities, so a 1,000-acre harvest on a small drying setup fails deterministically. Test: overload scenario in 18 M7.
- **Bin aeration:** fans move air to bring grain to the equilibrium moisture content for the season. Corn is safe at about 15% moisture into spring, 13–14% over summer, soybeans at 13% (11–12% summer); the engine tracks bin temperature and moisture cables so a hot spot is detectable.
- **Spoilage chain:** a wet or warm layer forms a hot spot → crusting → mould/heat damage → insect infestation (e.g., grain beetles, weevils, moths) → lot-level grade collapse and mycotoxins. Preventive tools: clean the bin before filling (sanitation), spread grain with a core removed, cool in autumn then run fans on cold nights, remove the peaked core, regularly check cables/probe, fumigate or turn grain when needed, and sell before warm weather.
- **Bin-entry hazard:** entering a bin to break a crust or clear a bridge risks engulfment; the safe action is a remote tool or a rope/spotter protocol. Mis-assigned bin entry is an injury event with severe consequences (09 §8).
- **Grain-dust and dryer fire:** see the event catalog (10 §4).

### Marketing realities the model must expose

- A **marketing plan** (target price points, share of expected production sold before planting, at harvest, and in storage) is a decision the agent is expected to write; the KB shows its history. Selling in increments is scored against the realised price range (11).
- Pre-harvest forward sales are bounded by expected yield; **selling more than is produced** (short crop) incurs a buy-back or default penalty. Production risk and price risk are not independent: in a drought price rises while yield falls, which is the reason crop insurance (RP) uses harvest price.
- Futures hedges carry margin calls and basis risk; the roll to the next contract and carrying charges are modelled; unhedged storage earns the basis improvement and carry only if the grain survives.
- Contract and counterparty types are in the crop-specific channel table above. Delivery failure, quality rejection and counter-party default are separate failure modes.

### Why storage matters economically

The seasonal curve (§1) + harvest glut means **holding grain across the post-harvest dip to sell into winter/spring strength is the market-timing core game** — while every day of storage burns a little cost and risks a lot if conditions are wrong. Futures let the agent *pre-sell* (short hedge) while keeping physical — sophistication ceiling for top models.

---

## 4. Logistics Chain

### Hauling

- Truck fleet (see 09): capacity in bushels/load, driver required, fuel per km.
- Elevator distance matrix (2 elevators + processor + feed mill); haul time occupies truck for part of Afternoon/Evening window.
- `haul_load` moves lots to destination; sale lots must *be at the elevator* to `sell_spot` (physical presence requirement! — the classic "sold it but never delivered" failure). Convenience option: elevator pickup service at a fee (delivery arranged by buyer at discount) — gives agents an easy path while punishing unawareness? **Decision: sale requires lot at elevator OR uses buyer-arranged pickup at −15¢/bu convenience basis.** Published.
- **Truck capacity (published):** grain truck + trailer payload ≈ 25 short tons (50,000 lb) ≈ **893 bu corn / 833 bu soybeans** at 56/60 lb per bu; other crops convert by the bushel weights in 24 §1.3. Driver required; fuel 0.35 L/km (13). Haul time occupies truck for part of A/E window.

### The Combine-to-Elevator Chain

Harvest does not teleport grain into storage:

1. The combine fills its **grain tank** (published capacity, e.g., 300–400 bu). When full it pauses `tank_full` unless a truck or grain cart is alongside.
2. `unload_combine` assigns a truck/cart; unloading takes time and the truck then needs a **field-to-yard/elevator cycle** before it can return.
3. A loaded truck may **bog in a wet field** even when the combine can still cut; field trafficability is machine-class-specific.
4. Elevator **appointments and queues** consume truck time, especially in peak harvest week.
5. On-farm drying/silo capacity may be the constraint; grain waits in a pile or truck while the dryer runs.
6. **Root-crop variant:** potato and beet harvesters load onto trucks or trailers alongside the machine (no onboard tank), so the harvester stops whenever no truck is alongside. Loads are tonnage-heavy, damage-sensitive (drop height, bruising) and bound for a cellar, processor or receiving station rather than an elevator scale.

The practical consequence: one combine needs a matched hauling crew or it repeatedly stops. Models that plan harvest as a single work order with no trucks will leave bushels on the ground. This is a P0 mechanic.

### Field-to-storage vs. direct sale

Direct-to-elevator at harvest saves a handling step but hits peak congestion and may force a wet/dockage sale; on-farm storage adds flexibility and carry-trade upside but needs dryer/aeration capacity, shrink and handling loss. Both are legitimate strategies; the benchmark should price them honestly rather than defaulting to one.

### Inventory flow (summary)

```
harvest → (truck) → silo/dryer → hold → (truck) → elevator → sale settle T+1
                   ↘ direct-to-elevator at harvest (congestion: hauling lines long → extra fee during peak harvest week)
```

**Harvest-week haul congestion** (published seasonal fact): elevator queues spike in the 2 weeks around regional harvest → per-bushel interface fee surcharge. Encourages either pre-harvest forward delivery or own storage — another logistics knot.

---

## 5. Livestock Product Markets

### Eggs / milk (perishable drip revenue)

- Daily local spot price: `base × demand_factor(day-of-week, season) × noise(seeded)`; milk has a cooperative-style weekly processor quote plus component and quality premiums. **Egg seasonal anchor: prices firm into Nov–Dec (holiday demand)** — flock sizing for winter lay is a real revenue decision (15 §9).
- **Milk price:** base $19.00/cwt (provisional), adjusted for butterfat/protein above base and for SCC: >200,000 cells/mL discounted, >400,000 more heavily; antibiotic residue = rejection and dump. Pickup is scheduled; milk must be ≤4 °C at pickup.
- Unsold product expires (shelf life 1–3 days raw). Refrigerated storage extends modestly (structure).
- Bulk options: weekly processor pickup contract for milk (steady, discount to spot).

### Meat (via processor)

- `send_to_processing` ships live head; **returns after 2–4 day kill cycle**: either (a) grade-and-sale on our behalf (processor pays carcass price × grade), or (b) boxed beef/pork cuts returned to inventory for us to sell (higher margin, needs cold storage + buyer relationships — simplified: returns cash via local butcher-shop channel with 3-day lag). Decision: **(a) default**, (b) premium option if cold-storage structure exists.
- Grade driven by finishing quality (feed program) — corn-finished cattle grade higher than grass-only: input choice → grade → price.

### Live-animal channels

Beyond the processor:

- **Auction:** competitive price, but commission + transport + weigh shrink; auction day and lot size matter.
- **Direct/private treaty:** may capture a better price for known-quality stock, but search/negotiation and biosecurity risk.
- **Bred/feeder purchases:** buying stock is an investment decision with health and quarantine risk; a cheap animal that brings disease can wipe out the enterprise.
- **Cull timing:** cull cows/sows/ewes have their own market and condition/grade; waiting for weight vs. cashing out is a real decision.

`send_to_processing` remains the default simple path; the other channels exist so the marketing decision is not a single button (03 §4, 05 §6).

### Product grades and channels

Eggs (size/grade), milk (components/SCC/withdrawal), wool (clean yield), honey (moisture/colour) and meat (yield/quality grade) all have price spreads. At minimum planned system should return a grade with each product lot and let `sell_product` choose spot/coop/processor/auction. This prevents "all eggs are identical" and rewards collection, cooling and handling discipline.

### Honey / wool (batch goods)

- Spot seasonal auctions (honey: summer/fall flow), wool at shearing delivery. Lower frequency, simpler paths (each a "sell at buyer on delivery" action).

**Implemented honey auction path:** `sell_product(product=honey_extracted, channel=auction)` is enabled during the catalog nectar-season window and settles at the existing $5/lb catalog price. This exposes seasonal channel timing without implying calibrated bids, auction fees, or grade premiums; `channel=spot` remains the direct-sale path.

---

## 6. Input Markets (buying side)

Suppliers with seeded quote behavior (mirror of FoodTruck's negotiation concept):

- **Catalog prices** for seed/fertilizer/chemical/feed/fuel/parts (published daily reference, small seeded variation).
- **Bulk quote negotiation:** `order_input` with qty ≥ break tier → discount quote (deterministic function of qty, supplier, day, seeded relationship roll — same request same result). The tool returns landed cost, delivery day and any storage-capacity conflict.
- **Delivery windows:** standard = next-Morning; strike events (10) can delay feed/fertilizer for days — stocked-out agents suffer compounding failures. Large/specialist equipment has multi-week lead time (13 §4), not next-day.
- **Storage limits:** you cannot take delivery of 40 t of fertilizer with nowhere to put it; bins, sheds, hay barns and fuel tanks are real capacities (02 §5, 05 §3).
- **Fuel price** is its own ticker (diesel index) with occasional shock events — feeds machine-hour costs directly (price shock → fieldwork becomes expensive → unplanned cost pressure).
- **Business hours:** co-op, dealer, vet and elevator counters keep weekday/service hours. Ordering at 21:00 may wait until the next business Morning; a Friday-evening order may not move until Monday. This is tracked via `weekday` (01).

**Forward input buying:** seasonal pre-pay programs — pay now for spring fertilizer at discount (credit-season cash flow trade, very real in agriculture, included as a contract type).

---

## 7. Market Information Design

| Info | Availability |
|---|---|
| Today's closes | Evening update (post-close) |
| 30-day history | `get_market_prices` |
| Futures quotes (current curve) | `get_market_prices` |
| Forward/input offers | `get_market_prices` + events |
| Nothing future | No oracle: forecasts cover **weather only** |

Prices and weather are deliberately separated: you can know it will rain; you cannot know tomorrow's close. Weather knowledge ≠ price knowledge.

---

## 8. What This System Should Surface in Models

1. **Selling everything at harvest** — max supply-time, min price: the natural novice failure (FoodTruck analog: never checking per-item numbers).
2. **Never delivering** — sold grain sitting in the farm's yard while contracts expire.
3. **Margin-call obliviousness** — over-levered futures positions liquidated without the agent noticing (needs `get_positions` discipline).
4. **The carry trade** — models that discover storage-vs-seasonality make visibly more per bushel; models that never connect silo capacity to the price curve leave money stranded.
5. **Diesel shock panic** — either absorbs (reprices operations) or collapses (keeps spraying through an unprofitable window).

---

*Next: [08-finance-land.md](08-finance-land.md) — capital, land, loans, insurance, grants, bankruptcy.*
