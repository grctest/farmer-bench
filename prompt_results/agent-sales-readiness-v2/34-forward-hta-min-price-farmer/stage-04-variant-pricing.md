# Stage 4 - Variant pricing

**Question:** do `priceHtaContract` and `contractPricingType` drive locked, spot, spread and floor outcomes?

**Answer:** yes. All four outcomes are in the settlement switch, and the HTA lock is reachable through the `price_hta` tool.

## What works (source-verified)

- `contractPricingType(contract) = pricingVariant ?? type ?? 'forward'` (`src/farmbench/engine/markets.ts:248-252`), so HTA/basis/min-price rows stored as `forward` resolve to their real variant.
- At settlement, `effectiveBasePrice` (`src/farmbench/engine/marketing-contracts.ts:1125-1133`):
  - unpriced `hta` -> delivery-day spot (spot outcome);
  - priced `hta` -> the locked `contract.priceCentsPerUnit` (locked);
  - `basis` -> delivery spot + stored basis (spread);
  - `min_price` -> `max(stored floor, delivery spot)` (floor);
  - `forward`/`deferred_pay` -> the stored contract price (locked).
- `priceHtaContract` (`:725-828`) is exposed as `price_hta` (`src/farmbench/tools/registry/markets.ts:669-686`), is one-shot (`htaPriced`), can take a fresh advice `signalRef` with a crop match check, and locks the current spot or the bounded advice value (`:806-811`).
- Buyer standing multiplies the base once (`:1137-1141`), then the lot grade haircuts it (`:1256-1259`).
- `lat.md/marketing-channels.md` describes the HTA/basis/min-price rails and the one-shot lock.

## What is broken or missing for an agent

- **The HTA lock fee is not charged (P34-01)** - pricing early is free, contrary to the fee menu.
- **The stored price of an unpriced HTA is the signing-day spot, not the settlement price.** `get_contract_terms` shows it as the contract price (`quotes.ts:737-744`), while settlement uses delivery spot (`marketing-contracts.ts:1127-1128`). An agent can mistake a stale lock for a live one.
- **`sample`-grade lots bypass the contract price (P34-04).** `settleDueForwardContracts` passes a state-derived price to `sellSpotLot` (`marketing-contracts.ts:1260-1278`), but `sellSpotLot` still overrides any caller price with the elevator quote when `effectiveGradeForLot(lot) === 'sample'` (`src/farmbench/engine/markets.ts:1031-1038`). The contract records `deliveredQuantity` as if the contract price were paid; the cash is the spot quote. `qualityAdjustedPriceCents` also uses the raw `lot.grade` (`marketing-contracts.ts:1256-1259`), not the effective grade (DON, moisture, heat), so the contract price can be optimistic before the override.

## How to fix

- Charge the HTA lock fee or delete it.
- Expose `signingSpotCents` separately from `settledPriceCents` for unpriced HTAs.
- Resolve the effective grade once and use it for the contract price, and record (or refuse) when `sellSpotLot` overrides the contract price for a sample lot.

## Evidence

- Source symbols: `contractPricingType`, `priceHtaContract`, `effectiveBasePrice`, `qualityAdjustedPriceCents`, `sellSpotLot`.
- Live-caller chain: `price_hta` (`markets.ts:669`) -> `priceHtaContract` (`marketing-contracts.ts:725`) -> contract rewrite (`:812-827`); settlement (`market-system.ts:551`) -> `settleDueForwardContracts` -> `sellSpotLot` (`marketing-contracts.ts:1262`).
- No dispatcher probe was run.
