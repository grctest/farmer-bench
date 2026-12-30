# Stage 7 — Settlement ticket

## Scope

Confirm cash/receivable posting and the engine-derived quote; a caller-supplied
price must be rejected.

## Source chain

- `sell_structure`: `IGNORED_STRUCTURE_PRICE_ARGS` and
  `IGNORED_STRUCTURE_TRANSPORT_ARGS` (`structures.ts`) are filtered into
  `ignoredArgs`; the gross is `structureSaleGrossCents`, never the caller value.
  The dispatcher's `assertSourceDerivedArgs`
  (`src/farmbench/runner/dispatcher.ts`) adds any omitted ignored key to the
  echo.
- `sell_land`: `clearingKeys = ["salePriceCents","sale_price_cents","costBasisCents","cost_basis_cents"]`
  are reported in `ignoredArgs`, together with
  `callerPricing: { status, reason }`, `priceSource: "engine_quote"` and
  `basisSource: "parcel_state"`.
- Neither tool opens a receivable: both post cash directly through
  `postLedgerEntry` (structure sale via `auctionSettlement`; land sale via
  `parcelSaleNetCashCents` minus payoff/rent).

## Runtime evidence (seed 1)

`sell_structure` with `priceCents: 999999999`, `transportCents: 1`:

```json
{
  "code": "OK",
  "grossCents": 400000,
  "commissionCents": 12000,
  "transportCents": 15000,
  "proceedsCents": 373000,
  "ignoredArgs": ["priceCents", "transportCents"]
}
```

The forged price and transport were ignored; cash increased by exactly the
engine proceeds.

`sell_land` with `salePriceCents: 999999999`, `costBasisCents: 1`:

```json
{
  "code": "OK",
  "salePriceCents": 7344000,
  "costBasisCents": 7344000,
  "closingCostsCents": 146880,
  "netCashCents": 7197120,
  "ignoredArgs": ["salePriceCents", "costBasisCents"],
  "priceSource": "engine_quote",
  "callerPricing": {
    "status": "ignored",
    "reason": "caller pricing not accepted; engine quote and recorded basis used"
  }
}
```

## What works

- Both sale tools derive the quote and basis from state and reject caller
  pricing explicitly (no silent acceptance, no error-only refusal).
- Cash postings reconcile to the reported `proceedsCents` / `netCashCents`.
- The settlement payload is rich enough to audit the ticket (gross, commission,
  transport, closing, gain/loss, retired ids, cleared encumbrances).

## What is broken or missing for an AI agent

- There is no standalone "settlement ticket" readout before the call: the
  observation's parcel row uses a different quote function and omits the
  commission/transport assumptions for structures, so the agent cannot predict
  the ticket from the observation alone.
- No receivable leg exists (by design); an agent cannot defer settlement.

## How to fix

- Publish the same quote function and the commission/transport constants in the
  observation rows (see Stage 1) so the predicted ticket equals the settled
  ticket.

