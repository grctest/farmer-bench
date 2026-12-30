# Stage 1 — Orientation

Do observation and channel reads expose headline premiums, standing, remaining
capacity and gate status before a sale?

## The documented surface

- `lat.md/marketing-channels.md#Direct channels` names `directPremiumPct`,
  `directSalePriceCents`, `directCapacityRemaining`, `directLabourCostCents`,
  `directStandingDelta`, `directDeliveryOutcome`, `channelSaleUnit` and
  `directSalesCounterKey` as the direct-channel model.
- `lat.md/compliance-trade.md#Certifications` says certifications gate premium
  channels; `lat.md/community-welfare.md#Counterparty reputation` says standing
  is what adjusts terms.
- `src/farmbench/catalog/data/markets/markets.json` carries `direct_csa`
  (22% premium, 600 units/day, 1.5 min/unit labour) and `food_hub` (8%,
  2,500 units/day, 0.25 min/unit, `requires_certification: "local_csa"`).

## What works

`get_market_channels` is registered by
`src/farmbench/tools/registry/quotes.ts#getMarketChannels` (order 74.5,
read-only, all phases) and is the only read that exposes the direct-channel
terms — premium, capacity and gate. Per channel row it returns
`headlinePremiumPct`, `effectivePremiumPct`, `buyerStanding`, `soldToday`,
`capacity`, `remainingCapacity`, `saleUnit`, `counterKey`, `gateSatisfied` and
`enablingTool: 'sell_direct'`.

Seed-1 dispatcher probe (`probes/probe-direct-channels.seed1.ts`, label
`channels_all`):

```json
{"id":"direct_csa","headlinePremiumPct":22,"effectivePremiumPct":11,
 "buyerStanding":50,"soldToday":0,"capacity":600,"remainingCapacity":600,
 "gateSatisfied":true,"saleUnit":"bu"}
{"id":"food_hub","requires_certification":"local_csa",
 "gateSatisfied":false,"effectivePremiumPct":4}
```

The headline premium (22%), the standing-scaled effective premium (11% at
standing 50), the remaining capacity (600) and the certification gate
(`food_hub` blocked, `direct_csa` open) are all discoverable through a live
read tool before the first sale.

The `sell_direct` tool itself is registered by
`src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`
(order 78, `M/A/E`). The catalog is loaded and validated by
`src/farmbench/catalog/markets.ts#loadMarketCatalog`, which reads
`src/farmbench/catalog/data/markets/markets.json`.

## What is broken or missing for an AI agent

### 1. `buildObservation` hides the direct-channel state (MEDIUM)

`buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) emits a
`sales` slice whose keys on a seed-1 run are `saleableLots`,
`gradeDiscountLadder` and `assetSales` — no direct-channel slice. Its
`catalogues.channels` rows are projected to `id`, `name`, `channelType`,
`cropIds` only (`observe.ts:6413-6418`). They carry **no** `price_premium_pct`,
`daily_capacity_units`, `labour_minutes_per_unit` or `requires_certification`,
and the 8-slot `opportunities` list (`MAX_OBSERVED_OPPORTUNITIES` 8) contains
`sell_spot` but **not** `sell_direct` / `direct_sale`.

Probe (`probe-direct-channels.seed1.ts`, label `observation`):

```json
{"hasSalesSlice":true,
 "salesKeys":["saleableLots","gradeDiscountLadder","assetSales"],
 "opportunitiesWithSellDirect":[],
 "channelCatalogueFields":["id","name","channelType","cropIds"],
 "channelCatalogueHasPremiumOrCapacity":false}
```

An agent that reads only `get_observation` cannot see that a direct premium
exists, what standing it pays, or whether the channel is gated; it has to know
to call the separate `get_market_channels` tool.

**Fix.** Add a `directChannels` slice to `buildSalesObservationSlices`
(`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`) built from
the same `getBuyerStanding` + `directPremiumPct` + `directSalesCounterKey`
readers `get_market_channels` uses, and extend the `catalogues.channels`
projection at `observe.ts:6413` with `pricePremiumPct`, `dailyCapacityUnits`,
`labourMinutesPerUnit` and `requiresCertification`.

### 2. Crop-scoped capacity readout is always empty (HIGH — see 03-capacity.md)

After a 100-unit `sell_direct`, `get_market_channels { cropId: 'corn' }` returns
`soldToday: 0` and `remainingCapacity: 600`; the unfiltered read returns the
correct `100 / 500`. The reader builds `directSalesCounterKey` without the
`:yearIndex:day` suffix that the writer appends (`market-channels.ts:1001`).

Probe (`probe-direct-channels.seed1.ts`, labels `read_after_sale_crop_filtered`
and `read_after_sale_unfiltered`):

```json
{"label":"read_after_sale_crop_filtered","soldToday":0,"remainingCapacity":600,
 "buyerStanding":50,"counterKey":"direct_csa:corn:bu"}
{"label":"read_after_sale_unfiltered","soldToday":100,"remainingCapacity":500,"buyerStanding":50}
```

**Fix.** In `quotes.ts#getMarketChannels`, read the same
`${directSalesCounterKey(channel.id, channelCrop, saleUnit)}:${year}:${day}`
key the writer uses (the `sameDay` guard already scopes it).

## Evidence table

| Check | Evidence class | Result |
|---|---|---|
| Direct channels load from `markets.json` into the catalog | `source-verified` (`catalog/markets.ts#loadMarketCatalog`) | pass |
| `get_market_channels` exposes headline/effective premium, standing, capacity, gate | `runtime-probed` (seed 1, `channels_all`) | pass |
| `buildObservation` surfaces direct premium, standing, capacity or gate | `runtime-probed` (seed 1, `observation`) | **fail** |
| `catalogues.channels` carries premium/capacity/certification | `runtime-probed` (seed 1, `observation`) | **fail** |
| Crop-filtered `soldToday`/`remainingCapacity` after a sale | `runtime-probed` (seed 1) | **fail** |
| `sell_direct` exposed and dispatcher-routed | `source-verified` (`registry.ts:173`, `market-channels.ts:499`) | pass |

