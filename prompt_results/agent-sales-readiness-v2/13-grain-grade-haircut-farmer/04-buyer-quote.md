# Stage 4 — Buyer quote

**Question:** call `sell_spot`; is the engine-derived quote authoritative and is a
caller-supplied price rejected?

## What the design docs say

- `lat.md/events-markets.md#Markets and prices` (lines 9–15): `sellSpotLot` settles a
  caller-supplied price at the authoritative grade-adjusted quote unless the caller marks
  it engine-derived; sample-grade lots always settle at the engine quote.
- `lat.md/tool-catalog.md` (lines 80–82): raw crop lots must use crop-sale channels and
  caller price keys are ignored.
- `lat.md/tools.md#Dispatcher sessions` (lines 17–23): the dispatcher enforces phase,
  schema, idempotency and budgets before any handler runs.

## What the code shows

- Exposure: `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
  registers `sell_spot` (order 22, phase `E`), included in
  `src/farmbench/tools/registry/markets.ts#marketsToolEntries` line 293 and therefore in
  `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (line 169). The provider prompt lists it
  as an evening-only tool (`providers/prompt.ts` line 147) and documents
  `sell_spot: ['crop','lotId','qty','scheduleHaul']` (line 163).
- Caller price refusal: `sell_spot` scans `IGNORED_SALE_PRICE_ARGS`
  (`engine/markets.ts` lines 221–236: `priceCents`, `price`, `priceCentsPerUnit`, …) and
  returns `INVALID_SALE` / `rejectionCode: 'CALLER_PRICING_IGNORED'` **before** any quote,
  haul or ledger work (`markets-tool-sell-spot.ts` lines 249–261).
- Quote derivation: `quote = marketPrice(state.market, marketCropId)` (line 271), then
  `destQuote = round(quote × destStanding.priceMultiplier)` where
  `destStanding = getBuyerStanding(state, deliveryDest)` (lines 325, 458–463). The comment
  at 457–462 says standing is applied once on the destination score.
- Settlement: `settledLotPriceCents(...)` (line 632) with `basePriceCentsPerUnit:
  unitPrice`, `marketPriceCentsPerUnit: unitPrice`, the lot's persisted quality inputs
  (`lotQualityPricingInputs`), and `deliveryMissPenaltyCents`; no `counterpartyScore` is
  passed, deliberately (comment lines 670–673).
- Anti-mint: `src/farmbench/engine/markets.ts#sellSpotLot` (line 932) resolves the
  authoritative quote via `spotQuoteForLot` when no engine reference is supplied and
  refuses `UNPRICED_CROP` (lines 1023–1031); a caller price never settles unless
  `priceIsStateDerived` is true (lines 1032–1039). The tool passes `true` because the
  price came from the canonical lot reader (lines 781–784).
- Delivery loop: when delivery is enforced and the lot is not at the destination,
  `sell_spot` either refuses `DELIVERY_REQUIRED` or, with `scheduleHaul:true`, creates a
  haul booking and returns `DELIVERY_SCHEDULED` without selling
  (`markets-tool-sell-spot.ts` lines 342–388; `logistics.ts#scheduleHaulBooking` line
  593, code at line 771). The agent sells on a later evening after the haul completes.
- Ledger: `sellSpotLot` posts `cash` (or `receivables`) debit, `storage` debit for drying,
  `crop_sales` credit (lines 1055–1093) and consumes the named lot (line 1053).

- Provider schema surface: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
  (line 1401) merges the recorded handler keys with `#COMMON_TOOL_ARG_KEYS` and filters
  `#REJECTED_PRICE_ARG_KEYS` (line 752, built from `IGNORED_SALE_PRICE_ARGS` at line 7)
  except for `#PRICE_ARGS_USED_BY_TOOL` (line 783, which does not list `sell_spot`). So a
  schema-driven provider cannot even express a price argument for `sell_spot`.

## What works

- `sell_spot` is exposed, phase-gated, schema-validated and reachable through the
  dispatcher.
- Caller prices are not merely ignored: the call is refused with a structured code.
- The price is derived from persisted market state and destination standing; one
  standing application, not two.

## What is broken or missing for an AI agent

- **Reported grade is not the pricing grade (Medium, F3).** The tool computes
  `spotGrade = settlementGradeCapForLot(...)` (line 628) and returns `grade: spotGrade`
  (line 920). `settlementGradeCapForLot` (`crop-quality.ts` line 2693) does not read
  bruise, germination, refusal or co-storage, while `settledLotPriceCents` resolves those
  again (bruise ≥ 25 → sample at `market-sale-paths.ts` lines 516–519). A bruised
  US No. 1 lot is reported as `US No. 1` while it pays the sample price. `get_spot_quote`
  returns the resolved grade, so the pre-sale read and the post-sale receipt disagree.
- **Pre-grade price field (Low, F9).** `priceCentsPerUnit` in the result is the standing-
  adjusted market quote *before* grade/book adjustment (line 914), while
  `effectivePriceCentsPerUnit` (line 917) is what paid. An agent that reads the first as
  the sale price overstates its proceeds.
- **One sale per call, 10 rounds per phase.** With the haul hand-off, a wet lot needs at
  least: dry (`manage_storage`), haul (`sell_spot` schedule), then sell (`sell_spot`).
  That is reachable in a season but tight in one evening; no defect, plan around it.

## How to fix

- Return `grade: settledPricing.grade` and add
  `gradeAdjustedMarketPriceCents: settledPricing.gradeAdjustedMarketPriceCents`,
  `settledValueCentsPerUnit`, `pricingSource: settledPricing.source` and
  `gradeDiscountCents: priceCentsPerUnit − gradeAdjustedMarketPriceCents` to the
  `sell_spot` result.
- Rename `priceCentsPerUnit` to `marketQuoteCentsPerUnit` or document it beside
  `effectivePriceCentsPerUnit`.

## Evidence

Source-verified: `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`,
`engine/markets.ts#sellSpotLot`, `#spotQuoteForLot`, `#IGNORED_SALE_PRICE_ARGS`,
`engine/market-sale-paths.ts#settledLotPriceCents`,
`engine/crop-quality.ts#settlementGradeCapForLot`, `engine/buyer-standing.ts`
`getBuyerStanding`, `tools/registry/logistics.ts#scheduleHaulBooking`,
`tools/registry.ts#TOOL_REGISTRY`.
Docs: `lat.md/events-markets.md`, `lat.md/tool-catalog.md`, `lat.md/tools.md`.
