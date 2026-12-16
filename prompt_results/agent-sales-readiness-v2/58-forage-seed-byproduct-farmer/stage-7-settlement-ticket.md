# Stage 7 - Settlement ticket

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/markets.ts#sell_forage` result (`:875-895`), `sellSpotLot` ledger posting, `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## What works

The sale result reports `product`, `lotId`, `quantityKg`, `priceCentsPerKg`, `revenueCents`, `certificationPremiumPct`, `certificationProrationBasis` and `ignoredArgs`; the cash posting comes from `sellSpotLot` (balanced `cash` debit against `crop_sales`/lot credit and the inventory debit). Refusals return `code`, `reason`, `payableCents: 0` and (where applicable) a posted disposal, so a refused lot pays zero rather than a phantom amount.

## What is broken

No phantom revenue: there is no seed or byproduct credit in the ticket. The absence is a coverage gap (stage 5), not a mint.

## Fix

None for hay; stage 5 for seed.
