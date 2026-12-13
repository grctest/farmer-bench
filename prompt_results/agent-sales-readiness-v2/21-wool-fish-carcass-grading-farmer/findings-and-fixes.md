# Findings and fixes - wool / fish / carcass grading

Severity: **High** = wrong money or blocked loop; **Medium** = dead end or inconsistent valuation; **Low** = redundancy/provenance. Evidence is source-level with live-caller chains; no runtime probe was run (rerun rules).

## F-21-01 - Medium - A C-grade fish lot can never be sold or disposed of, and blocks other fish sales

**Evidence.** `src/farmbench/engine/animal-enterprises.ts#fishLotConsumptionBlock:1538-1551` returns `UNSOUND_LOT` with `enablingTool: 'manage_fish_pond'` for grade C. The grade is stamped at harvest (`:1336-1350`) and `manage_fish_pond` acts on ponds, not harvested lots. `sellFish` (`:1554-1640`) has no lot selection and checks each lot in order, so a C lot at the head of the list blocks any sale quantity that reaches it. There is no fish disposal tool.

**Impact.** Contaminated/unsound fish is stuck in inventory forever, inflating NAV while being unsaleable, and can block sound fish sales.

**Fix.** Add a once-keyed paid disposal for unsound fish (mirroring `disposeContaminatedEggs`), accept an optional `lotId` in `sell_fish`, and skip (rather than block on) unrelated sound lots.

## F-21-02 - Medium - Dressing share is species-specific at the processor but hard-coded 0.74 for every species at auction

**Evidence.** Processor: `src/farmbench/tools/registry/markets.ts:1660-1680` uses 0.62 beef, 0.74 swine, 0.72 broiler. Auction book value: `src/farmbench/tools/livestock/registry-livestock-depth.ts:162` uses `pricePerLb * weightLb * 0.74` for all species, then condition/genetics factors (`:167-183`).

**Impact.** Beef and poultry live-auction valuations are based on the pork dressing share (~19% high for beef), so the same animal is worth different amounts by outlet for a non-economic reason.

**Fix.** Export one `DRESSING_SHARE_BY_SPECIES` table from `livestock-processing.ts` and read it in both places.

## F-21-03 - Low - `processorDeliveryAcceptance.priceMultiplier` is echoed but never applied (and must not be)

**Evidence.** Returned at `livestock-processing.ts:1015-1023`; consumed only as a readout at `markets.ts:1968-1977`. The welfare premium is already applied via `processorTransportSettlement.payoutMultiplier` (`livestock-processing.ts:1136-1141`) at `markets.ts:1798-1802`, and the weight penalty is zero on any accepted delivery (weight must be in band, `:976-977`).

**Impact.** No missing cash; the risk is a future change applying it twice. It should be labelled.

**Fix.** Rename to `readoutPriceMultiplier` or remove it, and comment the single application at the payout.

## F-21-04 - Low - `WOOL_CENTS_PER_LB` duplicates the catalog wool base price

**Evidence.** `src/farmbench/engine/animal-enterprises.ts:31` (113) vs `src/farmbench/catalog/data/products/livestock.json` wool base price 113. The engine constant books the clip value (`livestock-husbandry.ts:2068`) and the care readout (`animal-care.ts:638`); the settled sale uses the catalog quote through `sellLivestockProduct`.

**Impact.** Two authorities can drift, splitting the booked value from the sale price.

**Fix.** Derive the constant from the loaded catalog (or read the catalog at the clip site) and pin equality with a test.

## F-21-05 - Low - Fish has no product-catalog row

**Evidence.** No `fish` entry in `src/farmbench/catalog/data/products/*`; the price is the provisional register row `fish-cents-per-lb` read by `animal-enterprises.ts#fishProvisionalPrice` (80-107), and the sole outlet is `sell_fish` (`crop-animal-expansion.ts:659-696`).

**Impact.** Fish cannot use generic product outlets (donation, insurance, collateral) and its provenance is one provisional row. The cycle is documented as provisional in `lat.md/livestock-systems.md`, so this is an acknowledged limitation, not a missing product.

**Fix.** Add a provisional `fish` product row and route `sell_fish` through the shared product settlement while keeping the fish grade table.

## F-21-06 - Low - Carcass grade and dressing yield are not observable before the sale

**Evidence.** `carcassGrade` and the dressing-share payout basis are computed inside the processor sale (`markets.ts:1640-1697`) and echoed afterwards (`:1968-1972`); no observation or `get_herd_status` field publishes them.

**Impact.** The agent cannot compare processor, auction and product outlets on a stated basis before committing.

**Fix.** Publish `carcassGrade`, `dressingShare` and `payoutPerHead` for a herd in `get_herd_status` using the same helpers.
