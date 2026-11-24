# Stage 6 — Sale / home use (v4)

## Intended behavior

`prompts/23-forage-hay-enterprise-farmer.md` §3.6 asks that `hay` lots sell through public market tools or feed through `mix_tmr`/ration, with real lot consumption.

## Current state

**Works (source-verified, runtime not re-probed).** `sell_forage` (`src/farmbench/tools/registry/markets.ts:429-521`) settles catalog-priced cash through `sellSpotLot`, enforces the lien gate, and scales price by any `testedRfv` present on the lot (`:495-499`). Both hay seams (forage work-order lots and `manage_pasture cut` lots) have an outlet (N1). `mix_tmr`/ration consumes hay lots through the livestock-nutrition path, and a committed `forage_byproduct_sale` mechanic scenario settles a balanced ledger (`docs/reference/scripted-year-baseline.json:318-335`).

**Broken/missing.** S6a: the RFV field is absent on inventory lots, so RFV pricing never activates (see stage 5). F4: `sell_forage` does not update `ForageLotRecord.quantityKg`/`depleted` after settlement (`markets.ts:500-521`), so `manage_forage status` can report stale quantities. N1 residual: `manage_pasture cut` hay has no curing/spoilage/lab/provenance mechanics, so the two seams remain mechanically different.

## Fix

Write `testedRfv` to the inventory lot; sync forage-lot quantity from the inventory lot after sale; optionally unify the two hay seams. Exact fixes in `findings-and-fixes.md`.

## Verdict

Sale and feed paths are real and cash-settling; lab-driven pricing and bookkeeping are the residuals.
