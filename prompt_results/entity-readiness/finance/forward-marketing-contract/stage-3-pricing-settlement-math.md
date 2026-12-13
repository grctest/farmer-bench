# Stage 3 - Pricing and settlement math

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Pricing

- Forward offer: `forwardOfferPriceCents(spot) = round(spot * 1.045)` with a positive-safe
  cents guard (`marketing-contracts.ts`).
- Basis: `spot + clamp(basis, +/- FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu)`.
- Min-price: floor clamped into `offer +/- floorBand`; premium/service fee capped by
  `MIN_PRICE_FEE_BPS = 150` of notional at signing.
- HTA: spot at signing, then one-shot `price_hta` locks the delivery-day reference (an
  already-priced HTA is refused).
- At delivery the effective price is re-derived from state: unpriced HTA floats with the
  delivery spot, basis adds the agreed basis, min-price takes `max(floor, spot)`, otherwise
  the locked price. Buyer standing multiplies it (`getBuyerStanding(...).priceMultiplier`),
  then grade is applied by `qualityAdjustedPriceCents`.
- Spot used for settlement is the engine market price, not a caller mark
  (`marketPrice(market, marketCrop(contract.cropId)) || contract.priceCentsPerUnit`).

## Settlement

`settleDueForwardContracts` (`marketing-contracts.ts`, called every phase from the market
system at `market-system.ts:551`) settles open contracts whose delivery slot matches the
phase and whose delivery date is due:

- Delivers inventory through `sellSpotLot` with `priceIsStateDerived = true`; proceeds go to
  `cash` (or `receivables` for deferred pay). Moisture-spec rejects are excused; severe
  elevator moisture rejects are skipped.
- Lien-blocked lots are skipped and counted, and the shortfall notice names `pay_off_lien`.
- Shortfall: buyback payable (`marketing` debit / `accounts_payable` credit), then paid
  (`accounts_payable` debit / `cash` credit); `CONTRACT_DEFAULT` notice, `recordDefaultReputation`
  and a `contract_buyback_lien` scheduled item.
- Status becomes `settled`, `pending_payment` (deferred-pay with a receivable) or `defaulted`.
- Deferred-pay receivables are collected on their payment day in the evening phase, with an
  optional buyer-default haircut (`BUYER_DEFAULT_HAIRCUT_PCT = 0.5`), then the receivable is
  zeroed and the status settled.
- Force-majeure-relieved contracts pay the published shortfall-cancellation reconciliation.

Every posting is balanced (`postLedgerEntry` rejects unbalanced entries):
- deferred payment: debit cash + debit marketing haircut = credit receivables;
- shortfall: the buyback pair and payment pair each balance;
- delivery: `sellSpotLot` posts the inventory/revenue legs.

## Fallback factor

`CONTRACT_FALLBACK_FACTOR = 0.8` (`timing-curves.ts`) prices uncontracted discounted crops
at 0.8x spot/feed through `contractSaleMode`/`contractSettlementMode` at harvest. It is not a
hard gate; `contractFallbackPriceCents` applies it. The forward contract itself does not use
the fallback for delivery: a signed contract pays its contract-derived price.

## Bounds and integer cents

Quantities are finite and positive; prices are integer cents; notional and penalties are
checked safe-integer; delivery days 1..365; basis/floor clamped; roll/cancel fees clamped to
their calibrated bands.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Engine-priced forward/basis/min-price/HTA | `signForwardContract`; `priceHtaContract` | source-verified |
| Delivery price from state + standing + grade | `settleDueForwardContracts` | source-verified |
| Balanced postings | `postLedgerEntry`; the branches above | source-verified |
| 0.8 fallback single-sourced | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR`; `market-sale-paths.ts` re-export | source-verified |

## Verdict

Fully functional for pricing and delivery/default settlement math.
