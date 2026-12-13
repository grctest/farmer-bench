# Stage 7 - Settlement

Does `settle_negotiated_sale` post real cash or a receivable at the agreed
price?

## What works

- `settle_negotiated_sale` is registered (`src/farmbench/tools/registry/advanced-systems.ts:586`)
  and requires an accepted output session (`:604-640`), a real inventory lot
  (`:641-670`), a matching subject lot (`:670-690`), an in-band agreed price
  (`:689-720`) and a non-blacklisted buyer (`:721-741`).
- It posts the sale through `sellSpotLot` to cash with `priceIsStateDerived=true`
  and the engine mark as authoritative reference (`:742-760`), then records
  buyer reputation (`:761-766`) and marks the session `note: 'settled'`
  (`:767-780`).
- It is idempotent: a settled session returns `ALREADY_SETTLED`
  (`:636-642`).
- The response reports lot, quantity, unit, agreed price, ignored caller price
  and revenue (`:771-780`).

## What is broken or missing

- **Cash only; no receivable option.** The tool has no deferred-payment mode,
  unlike forward contracts.
- **No market-band or standing disclosure before the sale**; both refusals come
  after the negotiation is complete.
- **The settled lot is chosen from the session subject or caller lot id but the
  quantity can default to the whole lot** (`:672-681`), so a price negotiated per
  unit can liquidate the entire lot.
- **No settlement receipt id** (ledger entry id) in the response.
- **A rejected settle flips the session to `refused`**, losing the accepted
  offer unless reopened (`:697-715`).

## How to fix

1. Add an optional receivable settlement mode with a due day.
2. Expose the band and standing status at open/offer time.
3. Require an explicit quantity for a negotiated sale (or default to the
   subject's committed quantity) and return it.
4. Return the ledger entry id.
