# Stage 3 - Land sale tool

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/leases.ts#sell_land` (1048), `src/farmbench/engine/parcel-transfers.ts#parcelSaleQuoteCents`, `#revaluedLandQuoteCents`, `#parcelSaleNetCashCents`.

## What works

- `sell_land` is registered by `leasesToolEntries` at order 29.2, phase `M/A/E`, and is callable through the dispatcher (the scripted driver itself calls it: `runner/scripted.ts:1294`).
- It refuses unknown parcels (`UNKNOWN_PARCEL`), pledged parcels (`SALE_REQUIRES_LIEN_RELEASE` + covenant marker), and non-owned tenure (`VALIDATION_ERROR`).
- Price is engine-derived: `parcelSaleQuoteCents` from held market value or catalog purchase price × acres, then `revaluedLandQuoteCents` for elapsed years; caller `salePriceCents`/`costBasisCents` are echoed as `ignoredArgs` with `callerPricing.status: 'ignored'` (`leases.ts:1085-1093`, `:1302-1307`).
- Net cash is real: `cashProceedsCents = netCashCents - mortgagePayoffCents` is posted to `cash`, closing costs to `professional_fees`, mortgage payoff debits `term_loan`, and the parcel plus its fields are removed (`leases.ts:1200-1271`).

## What is broken

The sale removes `state.fields` rows for the parcel but leaves every field-bound structure and enterprise seam intact - `state.structures`, protected-cultivation structures, ponds, perennial blocks, land-enterprise enrollments, intercrops and zone records are not filtered. A grain bin or orchard block can therefore outlive the land it stands on.

## Fix

Before removing the fields, refuse while any structure, pond, protected structure, perennial block or land-enterprise enrollment is bound to a field on the parcel (naming its enabling tool), or clear/transfer those seams atomically with the sale.
