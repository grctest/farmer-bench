# Stage 6 — Settlement coupling

This is the stage the suspected seam most doubts: does the elevator price actually use the regraded value rather than the original harvest grade? Source tracing shows it does, through `settledLotPriceCents` → `qualityAdjustedPriceCents` → `sellSpotLot`, and caller-supplied prices are rejected. The remaining caveat is that a lot carrying a high per-unit book value can settle above the grade floor, muting the regrade's cash effect for premium-factor lots.

## What works

- `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:109-192`) resolves the price from lot-carried fields only: `valueCents`, `valueCentsPerUnit`, `settledValueFactor`, `qualityIndex`, `grade`, plus the market quote — none settable by a sale caller (`:101-108`). It computes `gradeAdjustedMarketPriceCents = qualityAdjustedPriceCents(marketPrice, grade)` (`:119-122`) using the published `GRADE_DISCOUNTS` table (`:22-37`), and applies the lot's settled value with the grade-adjusted quote as a floor (`:152-184`).
- `sellSpotLot` (`markets.ts:376-502`) consumes that price: it debits `cash` or `receivables` by `revenueCents = paidQuantity × price − dryingFee`, credits `crop_sales`, reduces the exact lot's `quantity`/`valueCents`, and posts a balanced ledger entry (`:419-501`). `settlementAccount` selects cash vs receivables (`:386,445`); deferred collections are later collected by `settleDueCollections` ([[lat.md/marketing-channels#Forward contracts and collections]]).
- Both live sale tools wire the regraded lot through it: `sell_spot` builds `settledPricing` from `lot.valueCents`, `lot.grade`, `settledValueFactor`, `qualityIndex` and the engine quote (`tools/registry/markets.ts:440-473`), then passes `effectivePrice` to `sellSpotLot` (`:518-538`); `settle_elevator` does the same plus buyer reputation and delivery-miss penalties (`tools/registry/logistics.ts:728-869`).
- Caller-price rejection is explicit and verified: `sell_spot` returns `INVALID_SALE` on any `priceCents` input (`markets.ts:185-194`) and derives `price` from `counterpartySalePriceCents`/catalog base (`:201-210`); `markets-specialty.ts:735,776-779` reads a caller `priceCentsPerUnit` then ignores it, listing it in `ignoredArgs`. [[lat.md/enterprise-economics#Chains and sale paths]]
- Double-counting is avoided deliberately: `settle_elevator` computes the grade-only discount for reporting (`logistics.ts:850-857`) but posts only the extra cracked/mixing/inspection dockages to cash (`:870-874`), with a comment that grade is already in the per-unit price (`:847-849`). Buyer standing is updated by `recordSaleReputation` (`:539-543`; `reputation.ts:154-161`) and feeds future quotes via `reputationPriceMultiplier`.

## What is broken or missing for an AI agent

- **Premium book values can mute the grade regrade.** In `settledLotPriceCents`, `premiumSignalled` is true when a per-unit value exceeds market, a factor/index >1, or the grade is un-discounted (`market-sale-paths.ts:162-170`); in that case the final price is `max(settledValue, gradeAdjustedMarket)` rather than the grade floor (`:170-183`). Harvest lots set `valueCentsPerUnit = round(base_price × settledValueFactor)` (`crop-completion.ts:1102-1104`), so a high-quality factor lot can settle above the regraded quote — the grade downgrade may not fully reach cash. This is a conservative anti-mint guard, not a bug, but it weakens the persona's price-transmission premise.
- **Mycotoxin override can mask a good grade.** `sell_spot` forces grade `'sample'` when `mycotoxinRiskIndex ≥ 50` (`markets.ts:428-436,469-471`), so a well-dried lot with prior wet holding can still take the 15% sample haircut regardless of drying recovery.
- **Reputation gain is revenue-based, not grade-based.** `recordSaleReputation` grants 1–2 points purely by whether revenue ≥ $500 (`reputation.ts:154-161`); a higher-grade sale improves standing only incidentally via larger revenue, and there is no explicit quality-to-buyer-standing channel.

## How to fix

- Publish a `settlementPreview(lotId)` read tool that calls the exact `settledLotPriceCents` path with state-derived values and returns `priceCentsPerUnit`, `gradeAdjustedMarketPriceCents`, `source` and whether the grade floor binds, so the agent can verify grade transmission before selling.
- Add a seed-1 unit/integration test asserting that a US No.1 lot and the same lot regraded to US No.3 settle at materially different cash when `valueCentsPerUnit` is held at the market level, and document the premium-signal exception in [[lat.md/enterprise-economics#Chains and sale paths]].
- Consider a bounded grade-to-standing signal in `recordSaleReputation` (e.g. +1 for a premium-grade delivery) so quality strategy visibly builds buyer standing.

## Evidence

Source-verified: `market-sale-paths.ts:22-37,101-192`; `markets.ts:376-502,386,419-501`; `tools/registry/markets.ts:185-194,201-210,428-473,518-538`; `tools/registry/logistics.ts:728-869,847-874`; `tools/registry/markets-specialty.ts:735,776-779`; `crop-completion.ts:1102-1104`; `reputation.ts:154-161`. Probe: day-1 seed-1 run had no graded grain lot, so a cash delta was not observed at runtime; see folder README.
