# Path: receivable truth

Scope: whether any receivable can post at a forged floor price. Docs:
`lat.md/events-markets.md#Contracts and futures`,
`lat.md/finance.md#Credit and debt`.

## Price derivation

The contract price is engine-owned:

- the caller `basePriceCentsPerUnit` is validated positive but the stored
  `priceCentsPerUnit` comes from `forwardOfferPriceCents(spot)` (forward),
  `spotPrice` (basis/hta) or the band-clamped floor (min-price)
  (`src/farmbench/engine/marketing-contracts.ts:536-609`, `:672`);
- the notional is revalidated as a positive safe integer (`:610-621`);
- an HTA can be priced later only from the spot reference, one-shot
  (`priceHtaContract`, `:725-828`).

## Deferred-pay receivable

The contract is created with `receivableCents: 0` (`:689`). At delivery the
receivable accrues from the settled sale revenue
(`receivableCents += sale.revenueCents`, `:1295`) and is stored only for
`deferred_pay` (`:1463-1471`). Settlement pays exactly that persisted amount,
less the default haircut (`:854-889`), and zeroes it (`:907`).

## Shortfall

If the seller delivers less than the contract quantity, the shortfall is
priced at the spot reference plus the published adder, posted as a buyback
payable and settled from cash (`:1311-1371`). Scale shrink counts only against
revenue, not shortfall (lat doc).

## Assessment

PASS for objective 4: no caller-supplied floor reaches a stored contract price
or a receivable. The only receivable is the delivered sale revenue, and it is
paid once with an optional state-derived haircut.

Runtime behaviour not re-probed.
