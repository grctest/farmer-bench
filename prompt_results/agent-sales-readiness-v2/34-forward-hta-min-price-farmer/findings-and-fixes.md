# Findings and fixes — forward HTA min-price

Verdict **READY-WITH-GAPS**: four variants settle through one live Night path, but HTA pricing is
duplicated and the shortfall/default seams are mislabelled or unreachable.

## F1 [Medium] HTA/variant pricing is duplicated between lock and settlement

- **Where:** `src/farmbench/engine/marketing-contracts.ts#priceHtaContract` (`:726-825`) and
  `#settleDueForwardContracts` (`:1105-1125`).
- **Why:** settlement re-implements the variant formula instead of calling the lock helper; a priced
  HTA is honoured only through `htaPriced` + stored price. Drift between the two is silent.
- **Fix:** extract one `contractDeliveryPriceCents(contract, spot)` and use it in both.
- **Evidence:** source-verified.

## F2 [Medium] Severe-moisture lots become unexcused shortfall

- **Where:** `src/farmbench/engine/marketing-contracts.ts:1180-1215`.
- **Why:** a lot above the severe gate is skipped with no record, neither excused nor named as
  rejected, so it feeds the buyback penalty. Contract-spec rejections are excused by contrast.
- **Fix:** count severe rejects and report them with the drying enabling tool.
- **Evidence:** source-verified.

## F3 [Low] Deferred-pay buyer-default branch is unreachable

- **Where:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` reading
  `buyerDefaultKey` (`:857`).
- **Why:** no ordinary workflow writes the marker (only the appeal clears it).
- **Fix:** write the marker on nonpayment, or price the default from receivable age.
- **Evidence:** source-verified.

## F4 [Low] Shortfall charge is a buyback at spot plus 15 c, not a flat 15 c

- **Where:** `src/farmbench/engine/marketing-contracts.ts:1310-1323`.
- **Why:** the published constant name implies a flat penalty; the code adds the spot price and scales by `(2 - termsMultiplier)`.
- **Fix:** name the field `buybackPriceCents` and disclose the components.
- **Evidence:** source-verified.

## F5 [Low] `basePriceCentsPerUnit` is required but ignored for pricing

- **Where:** `src/farmbench/tools/registry/markets.ts:584-595`;
  `marketing-contracts.ts:530-548`.
- **Why:** the engine prices from the market spot, so the catalog base is dead weight and appears in `NO_MARKET_QUOTE`.
- **Fix:** rename or drop it.
- **Evidence:** source-verified.

## Verified working

- **source-verified** All five variants sign through `sign_marketing_contract` and persist
  `pricingVariant`.
- **source-verified** `contractPricingType` is used by settlement and the roll/cancel tools.
- **source-verified** `priceHtaContract` is live via `price_hta`, is one-shot, and checks crop advice.
- **source-verified** The min-price fee is posted at signing; the forward premium is embedded in the
  offer price.
- **source-verified** Settlement resolves locked/spot/spread/floor prices, applies shrink, drying and
  reputation once, and posts cash or receivables through `sellSpotLot`.
- **source-verified** Shortfall posts a real payable and lien.
