# 06 — Bees & Pollination

**Scope of this doc:** the apiary subsystem and its coupling to crop yields, product revenue, and events. *(Forestry remains excluded because timber is a multi-decade asset.)*

Bees are the specialty system that **feeds back into the main crop loop**: pollination coverage and forage weather directly scale field yields (04-agronomy), while honey and contract fees provide seasonal cash flow and colony management provides another deferred-maintenance trap (mites, queens, winter feed).

---

## 1. Apiary Entity

| Field | Notes |
|---|---|
| `hive_count` | Colonies (cap ~30 in the planned system) |
| `hive_health` | 0–100 avg colony strength |
| `queen_status` | Queenless risk (productivity drops fast) |
| `mite_load` | Parasite pressure (seasonal rise, treatment SKU) |
| `honey_inventory` kg | |
| `sugar_syrup_stock` | Emergency feed (inventory) |
| `forage_index` | Derived per tick from weather + bloom calendar (02 §7) |
| `pollination_contracts[]` | Partner field/outside farm, fee, bloom window |

Tools: `manage_bees` (inspect, establish, split, feed syrup, treat mites, requeen from inventory, Evening honey harvest), contracts via market tools.

**Placement and site:** `hive_location` and an effective **forage radius** (roughly 1–3 km) matter, not just hive count. Hives placed next to the agent's blooming canola/sunflowers (and potatoes) forage better than hives at the yard; hives next to a neighbour's sprayed field carry drift risk. A **water source** and summer shade are real site requirements; winter windbreak improves survival. This turns "buy more hives" into a placement decision.

**Treatment vs. honey supers:** varroa treatments have withdrawal periods. Treating with honey supers on contaminates the crop; waiting too long lets mite load spike. The agent must sequence treatment, super removal and harvest — a timing trap that is invisible if "mite treatment" is a single button.

**Engine enforcement:** `manage_hives(action=treat)` on a colony with honey supers on returns `LABEL_VIOLATION` listing the withdrawal period, unless `force=true`. A forced treatment condemns every super lot from that colony. The consequences are the lost honey, a recorded residue violation, and a buyer/regulator reputation (standing) hit that raises inspection frequency and lowers future honey-buyer premiums. A lot sold without a residue statement and later found contaminated is rejected at the buyer with the same standing penalty.

---

## 2. Colony Dynamics (per tick)

```
growth   = forage_index × health × queenright
stress   = mite_load + pesticide_exposure(if sprayed on foraged fields) + extreme_temp
loss_roll = f(stress, winter_severity)                      ← seeded, may fire any tick
```

- **Spring buildup:** colonies need syrup feed if flows are poor; swarm risk (management task).
- **Summer honey flow:** supers fill; harvest is an Evening collection task + extraction labor → honey inventory.
- **Late summer/fall:** mite treatment windows — miss them and winter-loss rolls spike; colony losses affect NAV whenever they occur within the selected horizon.
- **Winter:** cluster survival; emergency feed possible but costly (**~15 kg sugar syrup/colony**, $1.20/kg).

**Published costs (provisional):** mite treatment SKU $8/colony/treatment, 2–3 treatments/season; requeening $45/colony; split (nuc) $60; honey extraction labor ~1 worker-day per 200 kg. **Pollination contract fees (seeded):** $40–80/hive/bloom window, booked in advance.

**Pesticide coupling:** spraying insecticide during bloom on foraged fields damages bees (exposure penalty). Time sprays around bloom stages or move hives — coordination with 04/09 schedules is a real constraint.

---

## 3. Pollination and Crop Yield

### Own fields

During a crop's **flowering stage**, adequate hive coverage yields a multiplier. Canonical formula is in [24 §7.2](24-canonical-spec.md):

```
coverage           = min(1, effective_hives / (acres × required_hives_per_acre))
effective_hives    = Σ(hive_count × health/100 × placement_factor × drift_factor)
forage_weather     = clamp(0, 1, f(bloom_temp, wind, rain))
pollination_factor = 1 + 0.15 × crop_sensitivity × (2 × coverage × forage_weather − 1)
pollination_factor = clamp(pollination_factor,
                           1 − 0.15 × crop_sensitivity,
                           1 + 0.15 × crop_sensitivity)
```

- `crop_sensitivity`: pumpkin 1.0; canola, sunflower, potato 0.7; soybean 0.25; all others 0.
- `required_hives_per_acre`: pumpkin 1.0; canola, sunflower, potato 0.5; soybean 0.25; others 0.
- Apply **once per day during bloom** as a `management_quality` term (04 §6); do not compound per tick.
- Zero hives on pumpkin gives 0.85; full coverage in good weather gives 1.15; soybeans move only ±3.75%; no effect outside bloom.
- Published in `get_crop_guide` ("adequate hive coverage recommended for X during bloom") — but the agent must plan hive counts and placement itself.

### Outward contracts

Rent hives to neighboring farms during bloom windows for fixed fees (market tools / `sign_marketing_contract` agreements). Gaps between your own bloom dates are sellable capacity.

**Contracts are not free upside:** the grower expects working colonies. Weak/dead hives during the window trigger a penalty or lost fee, and a spray-drift incident blamed on your hives is a reputation/compliance hit. Quote fees net of syrup/treatment/transport cost.

---

## 4. Honey (seasonal batch revenue)

- Active colonies produce about 30–60 lb of honey per season, adjusted by population, health, and the provisional rain-only forage factor.
- Raw extracted honey uses the user-provided $5.00/lb baseline (wholesale range $4.50–$7.00/lb). Evening harvest posts whole-pound inventory lots; `sell_product(channel=auction)` is available during the catalog nectar season (Days 60–240) at the fixed catalog price. `channel=spot` remains available outside that window.
- Dry, ambient storage has no modeled grade degradation or spoilage. Auction bids, premiums, fees, product grades, extraction labor, and honey storage capacity remain unmodeled.

---

## 5. Events Specific to Bees (see 10-weather-events catalog)

| Event | Effect |
|---|---|
| Varroa/mite surge | `mite_load` spike; treatment SKU effectiveness roll |
| Colony collapse window | Multi-colony health drain if stressed |
| Poor forage year (weather) | Forage index down → honey down + syrup feed need up |
| Extreme heat/cold snap | Direct colony stress/mortality |
| Spray drift complaint | Reputation + compliance hit if bees harmed by own pesticide use |
| Predator / pest intrusion | Bear, skunk, wax moth or small hive beetle damage; fencing/management reduces loss |
| Queen failure / swarming | Queenless colony declines until requeened; swarm loses foragers and honey potential |
| Contaminated honey / treatment residue | Honey rejected or discounted if treated with supers on or moisture too high |

---

## 6. Design Role & Diagnostics

**Good signs:** agent sizes hives to its own pollination-dependent acres, treats mites *before* winter, prices contracts above syrup/feed cost, coordinates spray windows with bloom.

**Failure modes (content gold):**
- Hives as set-and-forget → 60% winter loss discovered at final scoring.
- Spraying peak insecticide during own bloom; killing colonies (and breaching outward contracts → fees).
- Planting acres of pumpkins/canola with zero hive coverage → yields silently capped below potential all season.
- Never noticing bees exist in the NAV math at all.

---

## 7. Current Scope Boundary

**In:** one apiary, ≤30 colonies, honey + contracts + mite/queen management, yield hooks for the pollination-dependent catalog crops.
**Out:** bee breeding/queens for sale, almond-pollination mega-contracts, honey branding/processing beyond raw sale.

### Implemented pollination slice

The engine applies the canonical coverage and crop-sensitivity formula once per flowering day. Each apiary entry represents one hive, effective hive count is scaled by colony health, and a field's rain-free day currently has forage weather 1 while a rainy day has forage weather 0. This forage proxy is provisional: bloom temperature, wind, placement, and drift are not modeled. Pollination is recorded separately from the six bounded quality categories and scales daily yield growth once, subject to the existing yield-potential cap.

### Implemented honey slice

The seasonal apiary system accumulates honey from colony population and health on rain-free days. The Evening `manage_bees(action=harvest)` action converts whole-pound quantities into inventory at the catalog's $5/lb mark; `sell_product(product=honey_extracted)` uses the same catalog price. Honey is storable in dry ambient conditions, with no decay modeled.

### Implemented winter-feed slice

The colony catalog sets a 15 kg winter ration target. `manage_bees(action=feed)` transfers cataloged sugar-syrup from inventory into a colony reserve; reserve value stays in apiary assets and is expensed as feed when consumed. Honey stores are consumed before syrup. Any remaining winter ration deficit at spring rollover provisionally reduces health by 1 point per missing kg and population by up to 25% in proportion to the deficit; this provides a survival consequence without treating syrup as mandatory when honey stores remain.

### Implemented mite-treatment slice

`manage_bees(action=treat)` consumes one inventory dose and expenses its carrying value to chemicals (the catalog mark is $8 per treatment). The provisional strip cycle lasts 42 days: mite load is reduced 83% after 48 hours and reaches 92% cumulative reduction at cycle completion. Honey withdrawal lasts 56 days from treatment start (42 treatment days plus 14 post-removal days). Evening harvest is blocked while any colony has honey and an active withdrawal timer. Treatment with on-hive honey returns `LABEL_VIOLATION`; `force=true` discards that colony's current honey and permanently flags its residue violation. These figures are user-provided provisional simulation parameters, not a substitute for product-specific label instructions. Buyer-standing and future inspection effects remain unmodeled.

### Implemented queen-management slice

The colony catalog uses provisional midpoints of the user-provided ranges: a 17.5% seeded annual queen-failure chance, 7.5% adult-population loss per queenless week, and 25 days from requeening to resumed honey flow. Queenless and recovering colonies produce no honey; the 7.5% weekly attrition applies only while queenless. `manage_bees(action=requeen)` consumes one cataloged queen from inventory, expenses its carrying value to veterinary, and holds the colony in recovery until the timer expires. After the delay, population recovers at 2% per day, compounded and capped at starting population; the action does not directly restore health. These estimates are low-confidence model parameters, not product- or region-specific calibration.

### Implemented colony-split slice

`manage_bees(action=split)` uses one $60 cataloged split supply to divide a queenright colony with at least the catalog starting population. Half the population, honey, syrup reserve/value, and winter-feed deficit transfer to the daughter; hive asset value is divided proportionally. The parent stays queenright and the daughter starts queenless, so it incurs the modeled decline and requires a separate $45 `requeen` purchase. Splits are blocked during active mite treatment or honey withdrawal. The 50/50 allocation and minimum-strength rule are provisional; no split-season or post-split success calibration is available.

### Implemented placement and drift slice

Each colony can configure one initial site using `manage_bees(action=place)`: `yard` (factor 1.0), `near_bloom` (provisional factor 1.15 for honey flow and effective pollination), or `spray_adjacent` (factor 1.0). A spray-adjacent colony has a provisional 10% exposure chance per day with an active farm spray work order; exposure lowers health by 5 points, at most once per day. Because work orders do not encode neighboring-field geometry, any active farm spray acts as the adjacency proxy. Repositioning and crop-specific forage radii are not modeled.

### Implemented pollination-contract slice

`manage_bees(action=offers)` generates the next available annual pollination offer from the catalog nectar-season window (days 60–240) at the active $50/hive/window catalog rate. `accept_contract` selects a requested hive count and reserves the first available living colonies; accepted colonies stop contributing to the farm's pollination and honey flow during the contracted window. At the final Night tick, the ledger pays $50 for each contracted colony that still has positive population and health; a dead colony earns no fee. The single generic neighbor offer, survival-only fulfillment, and absence of field geography, buyer standing, and a separate transport/care model are deliberate simplifications.

---

*Next: [07-markets-logistics.md](07-markets-logistics.md) — commodity prices, futures, storage & hauling.*
