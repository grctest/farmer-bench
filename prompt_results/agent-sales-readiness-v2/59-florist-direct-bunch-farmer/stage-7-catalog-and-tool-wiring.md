# Stage 7 — Catalog and tool wiring

**Status: works for `sell_direct`; duplicate `settle_florist_demand` path and one dead
helper are findings (F5, F7).**

## What must happen

`markets.json` contains a florist channel with a `cut_flowers`/`sunflower_flowers`
bunch crop id and bunch units, `marketChannelsToolEntries` exposes and routes it via
the dispatcher, and every named helper has a live caller.

## Inspected source

- `src/farmbench/catalog/data/markets/markets.json` (`florist_direct`, `flower_cull`,
  `oil_crush`).
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`.
- `src/farmbench/tools/registry.ts:173` (entry block spread into the registry).
- `src/farmbench/tools/registry/quotes.ts#get_market_channels`.
- `src/farmbench/tools/registry/diversification.ts` (`settle_florist_demand`).
- `src/farmbench/engine/flower-enterprise.ts#flowerLotMassPathRefusal`.

## Catalog record (verified)

```json
{"id":"florist_direct","channel_type":"direct",
 "crop_ids":["cut_flowers","sunflower_flowers"],"price_premium_pct":18,
 "daily_capacity_units":2400,"capacity_unit":"bunch",
 "accepted_grades":["florist_a","florist_b","florist_c"],
 "labour_minutes_per_unit":2}
{"id":"flower_cull", ... "price_premium_pct":-60,"daily_capacity_units":900,
 "capacity_unit":"bunch","accepted_grades":["cull"]}
```

## Live caller sweep (`src/farmbench/`)

| Symbol | Callers | Verdict |
|---|---|---|
| `directPremiumPct` | `directSalePriceCents`, `quotes.ts:360`, `observation.ts:963` | live |
| `directSalePriceCents` | `market-channels.ts:1293` (`sell_direct`) | live |
| `directCapacityRemaining` | `sell_direct` (×4), `logistics.ts:470`, `observation.ts` | live |
| `directLabourCostCents` | `sell_direct` (×2) | live |
| `directDeliveryOutcome` | `sell_direct:1013` | live |
| `directStandingDelta` | `sell_direct` (×2) | live |
| `clampStanding` | `sell_direct`, `markets-tool-sell-spot`, `buyer-standing`, `community` | live |
| `channelPremiumPct` | `sell_direct` (×2), `quotes.ts`, `observation.ts` | live |
| `channelAcceptsGrade` | `sell_direct:713`, `observation.ts:984` | live |
| `directSalesCounterKey` | `sell_direct:1001`, `quotes.ts:323`, `observation.ts:979` | live |
| `flowerLotMassPathRefusal` | **0 live callers** | dead (F7) |

## Fixed-seed probe (`--seed 1`)

```
get_market_channels crop=cut_flowers -> florist_direct and flower_cull rows present,
   saleUnit "bunch", accepted_grades 3, labour 2
sell_direct -> OK, cash 64900 delta, remainingCapacity 2300
settle_florist_demand 100 bunches -> revenueCents 65000, demandCapBunches 249,
   ignoredArgs []
```

## Assessment

- The florist channel is real catalog data and `sell_direct` routes it through the
  dispatcher; `marketChannelsToolEntries` is installed at `registry.ts:173`.
- **Finding F5 (MEDIUM):** `settle_florist_demand` is a second, parallel flower sale
  path that prices at flat spot 650 c (no 18% channel premium, no standing, no
  bunching labour, no 2,400/day cap) and tracks its own annual headroom
  (`state.extendedSystems.flowerDemand`) disjoint from `sell_direct`'s daily counter.
  Two flower price paths mean they can drift and an agent can double-dip the demand
  headroom.
- **Finding F7 (MEDIUM):** `flowerLotMassPathRefusal` is published and documented but
  has zero callers; the shared `bushelOnlyLotBlock` is what the sale paths use.
- All catalog provenance for the two flower channels is `estimate`/`low` (noted, not
  a defect by itself).
