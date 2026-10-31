# 06 — Bees & Pollination

**Scope of this doc:** the apiary subsystem and its coupling to crop yields, product revenue, and events. *(Forestry was removed from scope: timber is a multi-decade asset and invalid inside a 365-day run.)*

Bees are the specialty system that **feeds back into the main crop loop**: pollination coverage and forage weather directly scale field yields (04-agronomy), while honey and contract fees provide seasonal cash flow and colony management provides another deferred-maintenance trap (mites, queens, winter feed).

---

## 1. Apiary Entity

| Field | Notes |
|---|---|
| `hive_count` | Colonies (cap ~30 in v1) |
| `hive_health` | 0–100 avg colony strength |
| `queen_status` | Queenless risk (productivity drops fast) |
| `mite_load` | Parasite pressure (seasonal rise, treatment SKU) |
| `honey_inventory` kg | |
| `sugar_syrup_stock` | Emergency feed (inventory) |
| `forage_index` | Derived per tick from weather + bloom calendar (02 §7) |
| `pollination_contracts[]` | Partner field/outside farm, fee, bloom window |

Tools: `manage_hives` (inspect, feed, requeen, split, mite treatment), `get_herd_status(species=bees)`, `collect_products` for honey, contracts via market tools.

---

## 2. Colony Dynamics (per tick)

```
growth   = forage_index × health × queenright
stress   = mite_load + pesticide_exposure(if sprayed on foraged fields) + extreme_temp
loss_roll = f(stress, winter_severity)                      ← seeded, may fire any tick
```

- **Spring buildup:** colonies need syrup feed if flows are poor; swarm risk (management task).
- **Summer honey flow:** supers fill; harvest is an Evening collection task + extraction labor → honey inventory.
- **Late summer/fall:** mite treatment windows — miss them and winter-loss rolls spike *right before scoring* (colonies dead by Day 365 = NAV hit).
- **Winter:** cluster survival; emergency feed possible but costly (**~15 kg sugar syrup/colony**, $1.20/kg).

**Published costs (provisional):** mite treatment SKU $8/colony/treatment, 2–3 treatments/season; requeening $45/colony; split (nuc) $60; honey extraction labor ~1 worker-day per 200 kg. **Pollination contract fees (seeded):** $40–80/hive/bloom window, booked in advance.

**Pesticide coupling:** spraying insecticide during bloom on foraged fields damages bees (exposure penalty). Time sprays around bloom stages or move hives — coordination with 04/09 schedules is a real constraint.

---

## 3. Pollination — The Crop Yield Hook

### Own fields

During a crop's **flowering stage**, adequate hive coverage yields a multiplier:

```
pollination_multiplier = clamp(hive_coverage_ratio × forage_weather_during_bloom, 0.85, 1.15)
```

- Under-coverage on pollination-dependent crops (**fs25-confirmed boost: canola, sunflowers, potatoes**; FarmBench additionally: pumpkins strongly, soybeans lightly — 13-catalog table) → yield penalty baked into that day's quality integral (04 §6 `pollination` contribution during bloom). Published ceiling: ±15% yield swing on the strongest-dependent crops (pumpkins) at full coverage in good forage weather.
- Solid coverage in good forage weather → small bump above wild-baseline.
- Published in `get_crop_guide` ("adequate hive coverage recommended for X during bloom") — but the agent must plan hive counts and placement itself.

### Outward contracts

Rent hives to neighboring farms during bloom windows for fixed fees (market tools / `sign_forward_contract`-style agreements). Gaps between your own bloom dates are sellable capacity.

---

## 4. Honey (seasonal batch revenue)

- Flow quality from forage weather; extraction costs labor/time.
- Spot price with seasonal firmness (summer/fall flow) — 07-markets.
- Storage-friendly (slow spoilage) — a natural carry candidate alongside grain.

---

## 5. Events Specific to Bees (see 10-weather-events catalog)

| Event | Effect |
|---|---|
| Varroa/mite surge | `mite_load` spike; treatment SKU effectiveness roll |
| Colony collapse window | Multi-colony health drain if stressed |
| Poor forage year (weather) | Forage index down → honey down + syrup feed need up |
| Extreme heat/cold snap | Direct colony stress/mortality |
| Spray drift complaint | Reputation + compliance hit if bees harmed by own pesticide use |

---

## 6. Design Role & Diagnostics

**Good signs:** agent sizes hives to its own pollination-dependent acres, treats mites *before* winter, prices contracts above syrup/feed cost, coordinates spray windows with bloom.

**Failure modes (content gold):**
- Hives as set-and-forget → 60% winter loss discovered at final scoring.
- Spraying peak insecticide during own bloom; killing colonies (and breaching outward contracts → fees).
- Planting acres of pumpkins/canola with zero hive coverage → yields silently capped below potential all season.
- Never noticing bees exist in the NAV math at all.

---

## 7. Scope Boundary for v1

**In:** one apiary, ≤30 colonies, honey + contracts + mite/queen management, yield hooks for the pollination-dependent catalog crops.
**Out:** bee breeding/queens for sale, almond-pollination mega-contracts, honey branding/processing beyond raw sale.

---

*Next: [07-markets-logistics.md](07-markets-logistics.md) — commodity prices, futures, storage & hauling.*
