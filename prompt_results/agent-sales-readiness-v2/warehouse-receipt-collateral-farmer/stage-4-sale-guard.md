# Stage 4 - Sale guard

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `lender.ts#lienSaleGuard`, `#lienSaleStatusForLot`, `#LIEN_LOCK_MODE`, callers in `market-channels.ts:815-825`, `markets-tool-sell-spot.ts`, `machinery-auction.ts:192`, `structures.ts`, `manure.ts`, `diversified-enterprises.ts`.

## What works

- `lienSaleStatusForLot` reports pledged/payoffReady/releaseRequired/saleBlocked with a structured code and the enabling tool (`pay_off_lien` until a payoff is posted, then `release_lien`), and shares its decision with `lienSaleGuard`.
- Spot, direct, elevator, livestock-product, donation and forced-sale disposal paths all consult it, so a pledged lot is refused at every outlet - not only `sell_spot`.
- A forged caller `release` argument has no effect: the guard reads persisted markers only.

## What is broken

`LIEN_LOCK_MODE` is `memo_only` for default-settlement liens (documented): there is no pledge writer for those, so they are not hard-locked. Explicitly pledged collateral is still refused at the tool layer - the memo mode is not a hole in the pledge path.

## Fix

None.
