# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (static evidence)

- Both realizations are wired to cash and NAV: `sell_land` posts cash/professional fees/term-loan/land/other_income and removes the parcel and its fields; `sell_structure` posts cash/structures/other_income/losses, removes the structure and clears housing/lay-up seams. NAV reads the remaining parcels (`landMarketValueCents`) and structures (`structureNavBasisCents`), so both buckets shrink with the removal.
- The growing-crop block prevents an unsaleable-asset sale and names the enabling tools.

## What is not established

- **No runtime probe was authorized** for this batch. No `--seed 1` sale was dispatched and no cash/NAV delta was measured. Runtime not re-probed.
- Whether land sale at the 3%/year revaluation is profitable against the recorded basis is not asserted.

## Fix / next step

When probing is authorized, on `--seed 1`: (a) attempt `sell_land` on a parcel with an annual stand and assert `PRECONDITION_FAILED` with `CROP_STAND_BLOCKS_SALE` and unchanged cash; (b) terminate the crop and sell, asserting the cash delta equals `cashProceedsCents` and the parcel/fields are gone; (c) sell a structure and assert proceeds + removed NAV reconcile with the posted entries.
