# 07 — Markets, Storage & Logistics

**Scope of this doc:** how farm output turns into cash — commodity price formation, spot vs. storage vs. futures vs. forward contracts, livestock-product markets, and the physical logistics chain (silos, trucks, elevators, processors).

Determinism stance: the price path is a pure function of `(seed, day, market-state, agent's own market impact)`. Same seed ⇒ same curve for every model.

---

## 1. Commodity Price Model (spot)

Published as a **factor list** (coefficients private, open-code policy notwithstanding — code publishes the shape; seeds hide the path):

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

The walk is seeded per run — models face *different* market luck across the 5 seeds. Trend component has momentum windows (a week-long rally) so "held 5 days longer" can pay or punish; the black-swan catalog includes sudden crashes/spikes (e.g., "export corridor closed: −12% corn, 6-day window").

---

## 2. Four Ways to Sell

| Path | Tool | Timing | Cash | Risk profile |
|---|---|---|---|---|
| **Spot** | `sell_spot` | Evening close, same day | Credited next morning (T+1) | Takes today's price |
| **Limit offer** | `place_limit_order` | Standing until `expires_day` | On execution | No sale if price never reaches |
| **Futures hedge** | `buy_futures` / `close_position` | Any Evening | Margin posted; gains/losses settle on close | Offsets physical price risk; margin calls if adverse |
| **Forward contract** | `sign_forward_contract` | Locked price, delivery date | On delivery | Obligation to deliver — failure penalty if short |

### Futures mechanics (simplified but real)

- Contracts: per-crop, fixed contract months (e.g., corn Dec), sized in bushels (100-bu increments, say).
- **Margin:** posting % of notional; daily settlement — adverse moves draw from cash (margin call event if cash < maintenance margin → forced liquidation event, staged as alert).
- **Physical + hedge pairing:** the classic basis trade — agent sells physical at harvest local price while holding short futures, capturing basis convergence. Deep but teachable.
- Options are **out of scope v1** (roadmap).

### Forward contracts

Elevator/processor offers rotate (seeded catalog refreshed weekly): e.g., "deliver 5,000 bu corn by Nov 15 at $5.05 (+22¢ over current spot)". Delivering short → the agent must buy out the shortfall at spot market **+ $0.15/bu administrative penalty** (or forfeit contract value if deprioritized); over-delivering → rejected. Tests obligation tracking across months — obligations appear in `get_upcoming_obligations` and morning alerts as deadlines near.

---

## 3. Storage & The Carry Trade

### Structures

| Store | Capacity | Holding cost/day | Spoilage/humidity risk |
|---|---|---|---|
| On-farm silo (own) | per-structure | Depreciation + aeration energy (small) | Managed if condition good; bad condition or wet grain → spoilage roll |
| Leased elevator space | Fee-based | Storage lease fee/day | Professionally managed (low risk) |
| Ground pile (temporary) | Cheap, big | Very low | **High** spoilage & pest risk — last resort |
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

### Why storage matters economically

The seasonal curve (§1) + harvest glut means **holding grain across the post-harvest dip to sell into winter/spring strength is the market-timing core game** — while every day of storage burns a little cost and risks a lot if conditions are wrong. Futures let the agent *pre-sell* (short hedge) while keeping physical — sophistication ceiling for top models.

---

## 4. Logistics Chain

### Hauling

- Truck fleet (see 09): capacity in bushels/load, driver required, fuel per km.
- Elevator distance matrix (2 elevators + processor + feed mill); haul time occupies truck for part of Afternoon/Evening window.
- `haul_load` moves lots to destination; sale lots must *be at the elevator* to `sell_spot` (physical presence requirement! — the classic "sold it but never delivered" failure). Convenience option: elevator pickup service at a fee (delivery arranged by buyer at discount) — gives agents an easy path while punishing unawareness? **Decision: sale requires lot at elevator OR uses buyer-arranged pickup at −15¢/bu convenience basis.** Published.
- **Truck capacity (published):** grain truck + trailer ≈ 25 t ≈ 920 bu corn / 1,100 bu soybeans (density differs by crop); driver required; fuel 0.35 L/km (13). Haul time occupies truck for part of A/E window.

### Inventory flow (summary)

```
harvest → (truck) → silo/dryer → hold → (truck) → elevator → sale settle T+1
                   ↘ direct-to-elevator at harvest (congestion: hauling lines long → extra fee during peak harvest week)
```

**Harvest-week haul congestion** (published seasonal fact): elevator queues spike in the 2 weeks around regional harvest → per-bushel interface fee surcharge. Encourages either pre-harvest forward delivery or own storage — another logistics knot.

---

## 5. Livestock Product Markets

### Eggs / milk (perishable drip revenue)

- Daily local spot price: `base × demand_factor(day-of-week, season) × noise(seeded)`; milk has cooperative-style price with monthly processor quote (simpler: weekly fixed quote + quality premium). **Egg seasonal anchor: prices firm into Nov–Dec (holiday demand)** — flock sizing for winter lay is a real revenue decision (15 §9).
- Unsold product expires (shelf life 1–3 days raw). Refrigerated storage extends modestly (structure).
- Bulk options: weekly processor pickup contract for milk (steady, discount to spot).

### Meat (via processor)

- `send_to_processing` ships live head; **returns after 2–4 day kill cycle**: either (a) grade-and-sale on our behalf (processor pays carcass price × grade), or (b) boxed beef/pork cuts returned to inventory for us to sell (higher margin, needs cold storage + buyer relationships — simplified: returns cash via local butcher-shop channel with 3-day lag). Decision: **(a) default**, (b) premium option if cold-storage structure exists.
- Grade driven by finishing quality (feed program) — corn-finished cattle grade higher than grass-only: input choice → grade → price.

### Honey / wool (batch goods)

- Spot seasonal auctions (honey: summer/fall flow), wool at shearing delivery. Lower frequency, simpler paths (each a "sell at buyer on delivery" action).

---

## 6. Input Markets (buying side)

Suppliers with seeded quote behavior (mirror of FoodTruck's negotiation concept):

- **Catalog prices** for seed/fertilizer/chemical/feed/fuel (published daily reference, small seeded variation).
- **Bulk quote negotiation:** `order_input` with qty ≥ break tier → discount quote (deterministic function of qty, supplier, day, seeded relationship roll — same request same result).
- **Delivery windows:** standard = next-Morning; strike events (10) can delay feed/fertilizer for days — stocked-out agents suffer compounding failures.
- **Fuel price** is its own ticker (diesel index) with occasional shock events — feeds machine-hour costs directly (price shock → fieldwork becomes expensive → unplanned cost pressure).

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
