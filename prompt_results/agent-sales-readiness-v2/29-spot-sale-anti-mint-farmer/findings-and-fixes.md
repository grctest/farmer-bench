# Findings and fixes — spot-sale anti-mint

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain (or an explicit
no-caller search result). No Bun test, golden test or reference-year regeneration was run in this
audit; no fresh fixed-seed 365-day probe was executed (operator compute constraint).

## F1 [High] Friction re-charges the settlement haircut as bid/ask spread on `sell_spot`

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` (:793–798) →
  `src/farmbench/engine/transaction-friction.ts#spotSaleFrictionCents` (:307–332) →
  `src/farmbench/engine/transaction-friction.ts#bidAskSpreadCents` (:12–16).
- **Live-caller chain:** dispatcher `invokeTool('sell_spot')` → `sell_spot.invoke` →
  `spotSaleFrictionCents` → posted `marketing`/`cash` entry (:799–825).
- **Why:** `bidUnitCents` is the settled price (already grade- and book-value-capped by
  `settledLotPriceCents`) and `askUnitCents` is the pre-grade quote, so `max(0, ask − bid)` equals the
  haircut that was already taken out of the price. On a sample-grade lot that is ~15% of the quote;
  on a lot booked below half its quote, friction exceeds the entire proceeds (worked table in
  `05-friction.md`), and nothing floors the net.
- **Fix:** use a single quote (`bid == ask`) for engine-priced sales; if a two-sided quote is ever
  modelled, pass the real market bid/ask. Refuse or floor the sale when friction ≥ revenue. Add an
  assertion that `cashDelta = revenue − friction − queue`.

## F2 [Medium-High] The published pre-sale quote is not the chain `sell_spot` settles through

- **Where:** `src/farmbench/engine/markets.ts#spotQuoteForLot` (:843–928) vs
  `markets-tool-sell-spot.ts#sell_spot` (:271–274, :458–463, :608–674, :691–719), both over
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (:476–718).
- **Live-caller chain:** `get_spot_quote` (`tools/registry/quotes.ts`:105–144) and
  `buildSalesObservationSlices` (`observe-views.ts`:1315, :1348) → `spotQuoteForLot`;
  `sell_spot` → `settledLotPriceCents` (no `spotQuoteForLot` on the settle branch).
- **Why:** different multiplier order (grade→reputation vs standing→grade), different standing
  authority (`getReputationScore` vs `getBuyerStanding`, `buyer-standing.ts`:153–214), different
  grade authority (`effectiveGradeForLot` vs `settlementGradeCapForLot`), plus certification/advice
  stages. The quote tool advertises itself as "the exact engine pricing chain used at settlement",
  which is false, and the persona's reconciliation "cash = quote − friction" cannot close.
- **Fix:** one shared `spotSettlementPriceForLot` used by the quote read and the sale, returning the
  same stage breakdown; keep `settledLotPriceCents` as the inner grade/value authority.

## F13 [Medium, evidence] No committed or fresh 365-day evidence of a spot-sale settlement

- **Where/evidence:** `docs/reference/scripted-year-baseline.json` (read-only) records 365-day
  scripted attempts on seeds 1–3, all `completed`, all unprofitable
  (−23,045,970 / −27,508,202 / −16,597,981 cents) and all with `harvestedCropLots: 0`; the artifact is
  produced by `bun run reference:year` and checked by `scripts/check-reference-year.ts`
  (`lat.md/runner-scripts.md`, `lat.md/validity-evidence.md`).
- **Why:** the only long-horizon artifact shows no harvested crop lots, so it cannot demonstrate a
  harvest → spot-sale → cash cycle. No `--seed 1` probe was run in this audit, so the claim rests on
  the synchronous code trace in `08-settlement-and-evidence.md`.
- **Fix:** add one reference attempt that plants, harvests, dries, hauls and spot-sells at least one
  lot, and publish `soldLots`, `cropRevenueCents`, `frictionCents` and `cashDelta` beside
  `profitCents`; assert at least one sale settled.

## F3 [Medium] Spot-sale buyer standing is booked to a storage-structure id

- **Where:** `markets-tool-sell-spot.ts#sell_spot` (`deliveryDest`:321–324; reads :325–337; write
  :786–790) → `src/farmbench/engine/buyer-standing.ts#recordBuyerSale` (:243–253) →
  `src/farmbench/engine/reputation.ts#recordSaleReputation` (:252–259).
- **Why:** with delivery enforcement off (the canonical opening farm has no elevator:
  `hasDeliveryInfrastructure` false, :86–100, :288–293) `rankedDestinations` is empty, so a
  bin-stored lot resolves `deliveryDest` to `preflightLot.storageStructureId` (a bin id). Reputation
  is read and written for that bin: the real elevator standing never moves, and the bin is later
  listed as a counterparty (`observe-views.ts`:1747–1788).
- **Fix:** `deliveryDest = rankedDestinations[0]?.buyerId ?? COUNTERPARTY.elevator`; treat a
  structure id as a buyer only when it is a known buyer identity (`'elevator'`).

## F4 [Medium] The anti-mint clamp trusts a caller-asserted `priceIsStateDerived`

- **Where:** `src/farmbench/engine/markets.ts#sellSpotLot` (:932–957 signature, :1014–1039 decision).
- **Live-caller chain:** `sell_spot` (:769), `sellSpot` (:803), and ten other production callers all
  pass `true`; the engine cannot verify any of them.
- **Why:** when true, the caller price settles without being compared with `spotQuoteForLot`;
  only positivity and refusals are checked. The invariant is kept by call-site discipline, and
  `sellSpotLot` is exported on the public engine facet (`public/engine-markets.ts`), so a future
  caller forwarding an agent value would mint silently.
- **Fix:** replace the boolean with a provenance enum and a mandatory engine quote; clamp inside
  `sellSpotLot` to `quote × (1 + published premium cap)`.

## F5 [Medium-Low] `counterpartySalePriceCents` has no live caller

- **Where:** `src/farmbench/engine/market-system.ts#counterpartySalePriceCents` (:1443–1464).
- **Live-caller chain:** none. Repository-wide grep finds only the definition plus
  `tests/unit/engine/p2-observation-market-paths.test.ts`; it is not in any public facet.
- **Why:** the documented one-authority standing quote is dead, so its unit-mismatch fail-closed and
  standing blend protect no sale, and the live paths duplicate the math.
- **Fix:** route `sell_spot`'s destination quote through it (after fixing the grade/standing order),
  or delete it and update `lat.md/events-markets.md`.

## F6 [Low-Medium] Saleable-lot base price ignores `marketCrop`

- **Where:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (:1284) vs
  `src/farmbench/engine/markets.ts#marketCrop` (:769–774) and `#marketPrice` (:645–647).
- **Why:** `market.pricesCents[lot.productId]` misses `corn_early` (keyed `corn`) and `winter_wheat`
  (keyed `wheat`), so `basePriceCentsPerUnit` is 0 and `netQuoteCentsPerUnit` clamps to 1, while the
  same row's `spotQuoteCentsPerUnit` (:1315, :1348) is correct.
- **Fix:** `marketPrice(market ?? createMarketState(), lot.productId)`.

## F15 [Low-Medium] The `saleableLots` slice is unfiltered inventory capped at four

- **Where:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (:1261–1264,
  :1363).
- **Live-caller chain:** `buildObservation` → `buildObservationTail` → `buildSalesObservationSlices`
  → `SalesObservation.saleableLots` (observe.ts:4019, :4353; observe-views.ts:5338).
- **Why:** the slice keeps every positive-quantity lot (diesel, seed, fertilizer) and labels each
  with `enablingTool: 'sell_spot'`, though `sell_spot` cannot sell non-crop lots; the four-row cap is
  applied after id sorting, so low-id input lots can hide the crop lots.
- **Fix:** filter to lots with a crop market quote or grain-handling profile before slicing, report
  the remaining count, and leave inputs to `get_inventory`.

## F16 [Low-Medium] Spot settlement never checks the lot's booked unit against the quote unit

- **Where:** `src/farmbench/engine/markets.ts#spotQuoteForLot` (:843–928) and `#sellSpotLot`
  (:932–1138) apply `marketPrice` without a unit check; the shared gates
  (`src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`, :287–308) only refuse flower
  bunches.
- **Live-caller chain:** `sell_spot` → `sellSpotLot` → `spotQuoteForLot`; the dedicated guard
  `src/farmbench/engine/markets.ts#marketPriceForLot` (:656–663) is called only by
  `src/farmbench/engine/flower-enterprise.ts` (:542), and `#marketLotUnitMatches` (:665–671) has no
  caller at all.
- **Why:** a lot whose booked unit differs from the crop's quote unit would receive the quote in the
  wrong unit (for example, the alfalfa catalog base price is 15,000 cents **per ton** while
  `marketPriceUnit('alfalfa')` falls through to `'bu'`). If the lot's book value does not cap the
  price, the payable amount is inflated by the unit ratio. No current normal path is proven to mint
  such a lot, which is why this is latent rather than High.
- **Fix:** call `marketPriceForLot` (or `marketLotUnitMatches`) at the top of `spotQuoteForLot` and
  `sellSpotLot`, returning 0 / a refusal on mismatch, exactly as the flower path does.

## F7 [Low] Saleable-lot grade is the raw lot grade, not the effective grade

- **Where:** `observe-views.ts`:1331 → `src/farmbench/engine/harvest.ts#readGrainLotQuality`
  (:983–1009) vs `src/farmbench/engine/drying.ts#effectiveGradeForLot` (:1382+) and
  `settlementGradeCapForLot` (`sell_spot`:608–628).
- **Why:** a row can advertise `US No. 1` while both the quote and the sale are capped to `sample`.
- **Fix:** publish raw and effective grade side by side.

## F8 [Low] `sell_spot`'s delivery-window-miss branch is unreachable

- **Where:** `markets-tool-sell-spot.ts#sell_spot` (:857–902); `elevator.ts#deliveryWindowMissed`
  (:143–153) is strict `delivered > due`.
- **Why:** `dueDay`/`dueYearIndex` are stamped from the same clock used as the delivery, so the test is
  always false and the standing-delta block is dead; the real authority is the Night pass
  `market-system.ts#applyDeliveryWindowMisses` (:1023–1104, called at :552).
- **Fix:** delete the dead branch, or thread the actual delivery booking's due date.

## F9 [Low] `sell_spot` reports a pre-settlement quote as `priceCentsPerUnit`

- **Where:** `markets-tool-sell-spot.ts#sell_spot` (:914–917) vs the revenue computed from
  `effectivePrice` (:757–785). Compare `settle_elevator` (`logistics.ts`:2089), which reports the
  settled price.
- **Why:** the receipt field looks like the price paid but excludes grade, certification and advice;
  only `effectivePriceCentsPerUnit` is the settled unit price.
- **Fix:** rename the field to `marketQuoteCentsPerUnit`, or report the settlement price under
  `priceCentsPerUnit`.

## F10 [Low] Partial-sale delivery-miss penalty is diluted

- **Where:** `markets-tool-sell-spot.ts#sell_spot` (:632–674) passes
  `quantity: lot?.quantity ?? quantity` into `settledLotPriceCents`, whose per-unit penalty divides
  by that quantity (`market-sale-paths.ts`:624–638).
- **Why:** selling 1 bu from a 10,000 bu lot divides the fixed miss penalty by 10,000 instead of 1.
- **Fix:** pass the sold quantity for per-unit penalty math (keep lot quantity only for value-per-unit
  reads).

## F11 [Low] Livestock product price denylist is hand-maintained and narrower than the validated vocabulary

- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#PRODUCT_PRICE_ARGS`
  (:206–217) and its check in `#sellLivestockProduct` (:518–530);
  `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` (:752–762) and
  `#fallbackArgKeysFor` (:1400–1420).
- **Probe (read-only Bun read of `input-schema-fallbacks.json`):** `sell_product`'s provider key list
  has no price-like key; the broad validation vocabulary contains `fairPriceCents`, `bidCents`,
  `basePriceCentsPerHead`, `reserveCentsPerHead`, `priceCentsPerLb` and `grossCents`, none of which
  the handler reads or echoes.
- **Why:** the catalog quote still settles (no mint), but those aliases are silently discarded,
  violating the no-silent-ignore policy; the kg/lb asymmetry invites drift.
- **Fix:** one `PRICE_LIKE_ARG_KEYS` authority, echo every supplied price-like key, add lb aliases.

## F12 [Low] Caller-price rejection names no enabling tool and sits after other gates

- **Where:** `markets-tool-sell-spot.ts#sell_spot` (:249–261, after standing :203–217 and lien
  :218–248).
- **Why:** the prompt asks the rejection to name the enabling tool; the payload has only `field`,
  `reason` and `ignoredArgs`. If another gate fires first, the agent never sees the price problem.
- **Fix:** reject the price at the top of the handler and add
  `enablingTool: 'sell_spot'` (retry without the field) or an `unsupportedArgs` array.

## F14 [Low] Sales-slice budget prunes buyer terms before saleable lots

- **Where:** `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_PRUNE_ORDER` (:51–69),
  `#boundSalesSlices` (:82–92), `SALES_SLICE_CHAR_BUDGET` (:48).
- **Why:** under the 900-character budget the projection deletes `buyerTerms` first and
  `buyerStanding` sixth, while `saleableLots` is seventh, so the agent can lose the terms it needs to
  interpret the lots it still sees. Dedicated tools (`get_market_standing`, `get_spot_quote`) cover
  it, so it is a prioritisation defect, not a dead end.
- **Fix:** prune per row or keep one compact row of each section.

## Verified working

- **source-verified** `sell_spot` is registered exactly once (`marketsToolEntries` → `TOOL_REGISTRY`,
  `registry.ts`:169, :844), phase `'E'`, with no state gate, and is routed by
  `dispatcher.ts#invokeToolCore` (:1084, :1146, :1178–1192).
- **source-verified** the provider schema for `sell_spot` strips `IGNORED_SALE_PRICE_ARGS`
  (`input-schema-fallbacks.ts`:752–762, :1400–1420), and the handler rejects any that arrive with
  `INVALID_SALE` / `CALLER_PRICING_IGNORED` before quoting (`markets-tool-sell-spot.ts`:249–261).
- **source-verified** `sellSpotLot` defaults `priceIsStateDerived` to false and settles the
  `spotQuoteForLot` quote in that case, refusing a caller price with `UNPRICED_CROP` when there is no
  quote (`markets.ts`:951, :1014–1039).
- **source-verified** `sellSpotLot` has many live production callers (the spot tool, `sellSpot`,
  limit orders, crop-share settlement, forward delivery, negotiated sale, co-op/neighbour sale,
  direct channels and elevator settlement) and consumes the named lot through
  `consumeInventoryQuantity` while posting a balanced ledger entry
  (`markets.ts`:1053–1093; `storage-logistics.ts`:873–917; `ledger.ts`:187).
- **source-verified** `PRODUCT_PRICE_ARGS` is enforced before mutation in `sellLivestockProduct`
  (`registry-livestock-sales.ts`:518–530), and the livestock product posting is balanced
  (`livestock-value.ts`:431–443).
- **source-verified** friction is deducted through a balanced `marketing`/`cash` posting in both
  `sell_spot` (:799–825) and `sell_product` (`markets.ts`:1095–1133), not merely displayed.
- **source-verified** a settled sale moves buyer reputation (`buyer-standing.ts`:243–253,
  `reputation.ts`:252–259) and NAV reads the remaining physical lots
  (`scoring.ts`:771–779), so settlement is not cosmetic.
