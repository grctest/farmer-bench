# Stage 5 — Reputation

## Intended behavior

`lat.md/community-welfare#Community and welfare#Counterparty reputation` says reputation adjusts prices and terms per counterparty and is earned through sale behaviour: `reputationPriceMultiplier`, `reputationTermsMultiplier`, `recordSaleReputation`, `recordDefaultReputation`, `reputationBand` (`src/farmbench/engine/reputation.ts:18-176`).

## What works now

- `reputationPriceMultiplier` is a bounded ±5% band (score 50 → 1.0; 0 → 0.95; 100 → 1.05) and is read by `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:778-792`), which `sell_spot` calls with `COUNTERPARTY.elevator` (`src/farmbench/tools/registry/markets.ts:203-207`). Probe: score 0 → quote 437c, 50 → 460c, 100 → 483c.
- `recordSaleReputation` is applied after a completed `sell_spot` (`markets.ts:541-545`), and `reputationReport`/`reputationBand` are published (`reputation.ts:51-58,226-255`).
- Default/failure recording is live on the forward-contract path (`src/farmbench/engine/marketing-contracts.ts:644,680,890,897`); `recordDefaultReputation` is not dead globally.

## What is broken or missing now

- **`settle_elevator` ignores reputation entirely.** It prices from `marketPrice(market, marketCrop)` (`src/farmbench/tools/registry/logistics.ts:567-576,801-812`) and never calls `counterpartySalePriceCents` or `recordSaleReputation`. Probe: elevator score 0 and score 100 both settle at 460c/bu and net 460,000c. The two grain sale paths disagree on the same counterparty.
- **The reputation discount is erased for booked lots.** With `valueCents: 460000` on a 1,000 bu lot, score 0 produced quote 437c but `effectivePrice` 460c and net 458,855c — slightly *above* the neutral 458,850c. `settledLotPriceCents` enforces `Math.max(settledValue, gradeAdjustedMarketPrice)` and only lets an explicit premium signal sit above the market floor (`src/farmbench/engine/market-sale-paths.ts:134-163`), so a discount reputation cannot lower a priced lot's cash. Only a score above neutral (100 → 483c) moved realized cash upward in the probe.
- **`reputationTermsMultiplier` has no live caller.** It is defined at `reputation.ts:67-69` and aliased at `:286` but is never imported by a tool or engine system; the promised "friendlier terms" are narrative only.
- **`counterpartyStanding` is a separate, write-only number on this path.** Delivery misses write it (`markets.ts:634-655`, `market-system.ts:554-593`) and `get_market_standing` reports it (`src/farmbench/tools/registry/market-channels.ts:183-201`), but neither `sell_spot` nor `settle_elevator` reads it for pricing. Reputation and standing are never reconciled.

## Exact fixes

1. Make `settle_elevator` use `counterpartySalePriceCents(state, 'elevator', crop)` as its market base and call `recordSaleReputation` on successful settlement, matching `sell_spot`.
2. Pass a buyer-specific reputation factor into `settledLotPriceCents` (or apply the multiplier to the resolved `priceCentsPerUnit` after the anti-mint floor) so a poor score actually reduces cash, while keeping the caller-mark guard intact. Add a regression test asserting score 0 < score 50 < score 100 in net cash for the same graded lot.
3. Either wire `reputationTermsMultiplier` into a real term (e.g. freight advance, handling fee, or payment lag) on the elevator path, or remove it from `lat.md/community-welfare` so it is not advertised as functioning.
4. Define one relationship number per buyer: derive `counterpartyStanding` from `reputation`, or have grain pricing read both, and state in `get_market_standing` which one affects price.
