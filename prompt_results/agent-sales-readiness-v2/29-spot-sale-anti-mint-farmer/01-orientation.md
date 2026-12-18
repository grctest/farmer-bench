# Stage 1 — Orientation: does the agent see lots, grade and the live bid before selling?

## Stage map

The persona must be able to answer "what can I sell, at what grade, to whom, at what price" before it
spends a round on `sell_spot`. The prompt names two witnesses: `buildObservation` and the market reads.

Relevant `lat.md` design docs:

- `lat.md/events-markets.md` — markets, bids and the report rhythm that feeds an engine spot quote.
- `lat.md/marketing-channels.md` — spot/direct/elevator routing and the unit-aware sale path.
- `lat.md/tools.md` → Observations, and `lat.md/compliance-trade.md` → Food safety.
- `lat.md/glossary.md` → Agronomy and markets (a bunch is not a bushel).

## What is wired

1. **Inventory listing.** `get_inventory` is registered at `src/farmbench/tools/registry/observe.ts`
   (`observeToolEntries`, order 2, phase `'*'`, read-only, paged with a 200 limit). It returns the
   lots the sale tools consume by id.
2. **Observation sales slice.** `src/farmbench/engine/observe.ts#buildObservation` calls
   `src/farmbench/engine/observe-views.ts#buildObservationTail` (observe.ts:4019), which calls
   `buildSalesObservationSlices` (observe-views.ts:5338). That function populates
   `SalesObservation.saleableLots` (`src/farmbench/engine/observe.ts#SaleableLotObservation`,
   observe.ts:2193–2230) with, per lot:
   - `lotId`, `cropId`, `quantity`, `unit`, `grade`, `moisturePct`, `testWeightLbPerBu`,
     `mycotoxinRiskIndex`, `sampleGradeSuspected`, `wetHoldingHours`, `phiViolated`,
     `traceable`, `provenanceLotId`;
   - `basePriceCentsPerUnit`, `gradeDiscountRate`, `buyerStandingMultiplier`,
     `netQuoteCentsPerUnit`, `spotQuoteCentsPerUnit`, `spotQuoteSource`, `priceSourceId`;
   - `enablingTool: 'sell_spot'`.

   Source chain: observe-views.ts:1248–1366. `spotQuoteCentsPerUnit` comes from
   `src/farmbench/engine/markets.ts#spotQuoteForLot` (observe-views.ts:1315), the same reader the
   quote tool uses.
3. **Live bid reads.**
   - `get_spot_quote` (`src/farmbench/tools/registry/quotes.ts`, order 74.2, phase `'*'`, read-only)
     calls `spotQuoteForLot` and returns it with `enablingTool: 'sell_spot'` (quotes.ts:105–144).
   - `manage_markets action=bid` (`src/farmbench/tools/registry/market-rhythm.ts`:79–171) returns
     either a noisy daily cash bid for a crop (`cashBidCents`, basis `market-close`) or, when a
     `lotId` is supplied, the `spotQuoteForLot` quote plus `bidCents`, `spreadCentsPerUnit` and
     `enablingTool: 'sell_spot'` (basis `lot-quote`). It needs no report-day opt-in for the bid read.
   - Buyer terms are also projected in the sales slice: `buyerStanding` (`observe-views.ts`:1747–1788,
     using `getBuyerStanding`) and `buyerTerms` (`observe-views.ts`:2015–2034), both naming
     `get_market_standing` as the enabling tool.

## What works

- Lot identity, unit, quantity and an engine-derived per-lot spot quote are surfaced before any sale,
  with an enabling tool on every row.
- The grade-discount rate, buyer-standing multiplier and the quote provenance id are disclosed, so a
  text-only agent can reason about the quote without hidden state.
- Both the observation and the dedicated quote tool read `spotQuoteForLot`; there is no second quote
  authority in the read layer.

## What is broken or missing for an AI agent

### F6 [Low-Medium] Saleable-lot base price ignores `marketCrop`

`observe-views.ts#buildSalesObservationSlices` reads `market?.pricesCents[lot.productId]` directly
(observe-views.ts:1284). Market prices are keyed by `marketCrop(lot.productId)`
(`src/farmbench/engine/markets.ts#marketCrop`, markets.ts:769–774), so a `corn_early` lot is keyed
`corn` and a `winter_wheat` lot is keyed `wheat`. The row therefore reports `basePriceCentsPerUnit: 0`
and clamps `netQuoteCentsPerUnit` to 1 for those lots, while the same row's
`spotQuoteCentsPerUnit` (via `spotQuoteForLot`) reports the real quote, and
`marketPriceProvenance` resolves the right provenance id. This is a self-contradictory row for any
early-corn or winter-wheat lot.

Fix: read through `marketPrice(market ?? createMarketState(), lot.productId)` or apply
`marketCrop(lot.productId)` at the lookup, exactly as `spotQuoteForLot` does.

### F7 [Low] The published grade is the raw lot grade, not the effective grade

`SaleableLotObservation.grade` is filled from `src/farmbench/engine/harvest.ts#readGrainLotQuality`
(observe-views.ts:1331), which returns `lot.grade ?? null` verbatim. Settlement grades the same lot
through `src/farmbench/engine/drying.ts#effectiveGradeForLot` (inside `spotQuoteForLot`) and through
`settlementGradeCapForLot` (`sell_spot`, markets-tool-sell-spot.ts:608–628). A lot can read
`US No. 1` in the row while the quote and the sale are capped to `sample` by moisture, DON or
mycotoxin. `sampleGradeSuspected` partly compensates but is a separate boolean.

Fix: publish `grade` (raw) and `effectiveGrade` (settlement cap) side by side.

### F14 [Low] Slice budget can hide buyer terms before lots

`SALES_SLICE_LIMIT` is 4 and the whole sales projection is capped at
`SALES_SLICE_CHAR_BUDGET` = 900 characters (`src/farmbench/engine/observe-views-slices.ts`:41–48).
When over budget, `boundSalesSlices` deletes sections in `SALES_SLICE_PRUNE_ORDER`
(observe-views-slices.ts:51–69, :82–92), which removes `buyerTerms` first and `buyerStanding` sixth,
while `saleableLots` is seventh. Under pressure the agent loses the buyer terms it needs to price the
sale before it loses the lots. Dedicated tools (`get_market_standing`, `get_spot_quote`) still cover
it, so this is a prioritisation issue, not a dead end.

Fix: prune per row rather than per section, or keep at least one compact row of each section.

### F15 [Low-Medium] The `saleableLots` slice is unfiltered inventory capped at four

`buildSalesObservationSlices` filters only `lot.quantity > 0`, sorts by id and slices to
`SALES_SLICE_LIMIT` = 4 (observe-views.ts:1261–1264). Input lots (diesel, seed, fertilizer) are
included and advertised with `enablingTool: 'sell_spot'` (:1363) even though `sell_spot` cannot sell
them (no crop market quote → `INVALID_SALE`). Because the cap is applied after sorting by id, low-id
input lots can occupy all four slots and hide the actual crop lots the agent needs.

Fix: filter to lots with a crop market quote or grain-handling profile before slicing, and report the
remaining count; keep inputs to `get_inventory`.

## Stage verdict

**Pass with defects.** Orientation is genuinely exposed (observation + read tools + enabling tools),
but several fields in the saleable-lot row (F6, F7, F15) do not agree with the settlement authority,
which matters for a persona that must reconcile quote to cash.
