# Stage 1 · Orientation

**Lens question:** does `buildObservation` expose wool, fish and carcass lots with
grade and dressing yield *before* sale, with an enabling tool the agent can act on?

## What works

- **Wool grade is observable.** Each sheep herd carries
  `wool: { grade, daysSinceShear, clipTakenThisYear }` from
  `src/farmbench/engine/observe-alerts.ts#woolGradeForHerd` (line 4266) via
  `src/farmbench/engine/observe.ts#HerdObservation` (interface at line 1612).
  The grade is the same `woolGradeForHerd → fleeceConditionGrade` authority the
  shear path uses, so the readout and the clip agree.
- **Fish pond grade is observable.** `PondObservation` (observe.ts:1730) carries
  `grade`, `gradeBasis: 'persisted-state'` and `gradeSettlementInput: true`,
  projected at observe.ts:4522 from `fishGrade(pond.healthPct)`. Pond health,
  oxygen, disease pressure, survival, growth days, harvest readiness and the
  season window are all published too.
- **Herd carcass-grade inputs are observable indirectly.** Health, condition,
  weight, welfare band, withdrawal and disease are in `HerdDetailView`
  (observe-views.ts#herdDetailView), and the cull quote is in
  `SalesCullObservation` (observe.ts:2266). The *derived* carcass grade and the
  dressing share are not.

## What is broken or missing

### F-01 (high) · The entire sales observation is pruned by its own character budget

`buildObservation` calls `buildSalesObservationSlices(state)` (observe-views.ts:5338),
which ends in `boundSalesSlices` (observe-views-slices.ts:82). The budget is
`SALES_SLICE_CHAR_BUDGET = 900` (observe-views-slices.ts:48) and the prune order
deletes whole slices (observe-views-slices.ts:51) until the JSON fits.

Seed-1 probe on the opening farm plus two animal-product lots:

```
unbudgeted keys: [ "saleableLots", "buyerStanding", "assetSales", "elevator", "buyerTerms" ]
unbudgeted length: 6681   budget: 900
budgeted keys: []
bound direct keys: []
```

The opening projection is 6,681 characters, so *every* slice is deleted and
`Observation.sales` is `undefined`. The saleable-lot quotes, culls, disposal,
auctions, buyer standing and credentials never reach the agent's prompt. This is
the only inventory projection in `buildObservation` (`saleableLots` exists only
on `SalesObservation`), so animal-product sale opportunities are invisible at the
observation layer.

**Fix:** budget at row level instead of deleting persona slices, or raise the
budget to cover the opening projection; reserve `saleableLots`/`culls` from
pruning. Add a regression assertion that a seed-1 opening observation keeps at
least `saleableLots`.

### F-02 (high) · Animal-product lots quote at 0/1 cent and point at the wrong tool

Inside `buildSalesObservationSlices` (observe-views.ts:1266-1364) the base price
for a lot is `market?.pricesCents[lot.productId] ?? 0` (line 1283). `MarketState`
is built by `createMarketState` (markets.ts:484) from `DEFAULT_PRICE_PROFILES`
(markets.ts:339) plus crop prices; livestock products have no profile.

Seed-1 probe (two lots appended to opening inventory, observation built with
`buildObservation(state, { seed: '1' })` and `buildSalesObservationSlices`):

```
opening inventory: diesel, layer-ration, straw-bedding, spare-parts
saleable count: 4
row fish  C  base 0  net 1  spot 0  sell_spot
row wool  B  base 0  net 1  spot 0  sell_spot
row diesel    base 0  net 1  spot 0  sell_spot
row layer-ration base 0 net 1 spot 0 sell_spot
market has wool: false
market has fish: false
market has lamb: false
```

Both `netQuoteCentsPerUnit` (line 1291) and `spotQuoteCentsPerUnit`
(`spotQuoteForLot`, markets.ts:843, which returns 0 when `marketPrice` is 0) are
wrong, and `enablingTool` is hard-coded to `sell_spot` (line 1363) even though
`sell_spot` cannot sell wool, fish or carcass products. An agent orienting on
this row would conclude a wool lot is worth one cent and try the wrong tool.

**Fix:** price livestock-product lots from the product catalog
(`speciesForLivestockProduct` / `base_price`) and name `sell_product` or
`sell_fish` as the enabling tool for non-crop lots.

### F-15 (medium) · No pre-sale carcass grade or dressing yield

The processor carcass grade and dressing share are computed *inside* the sale
handlers (`send_to_processing` at markets.ts:1676-1724,
`manage_livestock processor_delivery` at registry-livestock-depth.ts:633-656,
`process_livestock` at animal-care.ts:1384-1400) and returned only after the
commit. No observation field or quote tool publishes:
- the carcass grade for feedlot/swine/broiler/beef/dairy before the sale
  (`get_cull_quote` publishes a class curve, `get_calf_quote` a calf grade only,
  `get_auction_quote` a generic cull reference);
- the dressing share at all (every occurrence of "dressing" in `src` is the
  payout-basis string in markets.ts:1695/1700/1708).

**Fix:** add a read-only processing quote that runs the same grade and dressing
helpers and returns grade, dressing share, slot day and expected payout per
head; expose it from the herd observation.

## Evidence

- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
- `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_CHAR_BUDGET`,
  `#SALES_SLICE_PRUNE_ORDER`, `#boundSalesSlices`
- `src/farmbench/engine/markets.ts#createMarketState`, `#DEFAULT_PRICE_PROFILES`,
  `#spotQuoteForLot`
- `src/farmbench/engine/observe.ts#PondObservation` (line 1730),
  `#buildObservation` (line 4013, pond projection line 4522, salesView line 5338)
- `src/farmbench/engine/observe-alerts.ts#woolGradeForHerd` call (line 4266)
- Probe: seed 1, `/tmp/opencode/probe-sales-budget.ts` and
  `/tmp/opencode/probe-sales-lots.ts` (createRun + buildObservation /
  buildSalesObservationSlices; no season, no tests).
