# Stage 1 - Identity, catalog and acquisition

**Status: Fully functional (source-verified).** `dairy_cow` is a distinct catalog species at 200,000 c/head with a 6-40 head range, a 40-head ceiling enforced before cash moves, and a purchase path that banks catalog EPDs into the genetics ledger.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Catalog id `dairy_cow`, name `Dairy cow`, units `6-40`, freestall/parlor + tank, 283 d gestation / 305 d lactation / 60 d dry, milk/beef-calf/cull-cow/manure, 22 kg feed, 80 L water, 25 product units, 25 kg manure, 200,000 c/head | `buy_livestock` | `catalog/animals.ts#parseAnimalCatalog`; `animals.json` dairy row | catalog bundle | `get_herd_status` | n/a | source-verified |
| 6-head minimum | `buy_livestock` | `HERD_MIN_CAPACITY_CAPS.dairy_cow=6` -> `BATCH_BELOW_MINIMUM` | none | rejection | none | source-verified |
| 40-head ceiling | `buy_livestock` | `HERD_CAPACITY_CAPS.dairy_cow=40`; `HERD_HOUSING_CAPS.dairy_cow=40` | `herd.head` | `HOUSING_CAP_EXCEEDED` | none | source-verified |
| Freestall facility binds capacity | `buy_livestock`, `build_housing` | `animals.json` dairy freestall 300/600 head; `housing.ts#checkHousingCapacity` | `housing.capacityHead` | housing readout | none | source-verified |
| Purchase banks genetic merit | `buy_livestock` | `buyLivestock` appends a genetics record per head from the catalog dam reference (`appendGeneticsRecord`) | `state.genetics.records` | `get_genetics_status` | n/a | source-verified |
| `sire-dairy-001` EPDs exist and reach selection | reads | `genetics.json` `sire-dairy-001` (milk_lb 1200, fat_lb 45, protein_lb 38); `livestock-genetics.ts#selectionIndex`, `#dairyPeakYieldKgForHerd` | genetics ledger | status | milk yield (±10 % cap) | source-verified |
| Cash debit and starter reserve | `buy_livestock` | `buyLivestock` balanced `livestock`/`inventory`/`cash` entry | ledger, finance | n/a | `postLedgerEntry` | source-verified |
| Provider-visible livestock tool | registry | `tools/livestock/livestock.ts#livestockToolEntries` (order 81.1, M/A/E) | n/a | tool list | n/a | source-verified |

## Trace

`buy_livestock` resolves `dairy_cow` (aliases `dairy`), enforces the 6-head minimum, 40-head cap, facility/structure headroom and cash before posting. Each purchased head gets a `replacement` genetics record carrying the catalog dam EPDs, so later milk settlement can read genetic merit through `dairyPeakYieldKgForHerd` rather than a fixed peak. The catalog has no `purchase_age_days` for dairy, so a bought cow has no age clock until she calves (see stage 6).

## Findings

No new live-path finding in this stage. The age-clock consequence is filed as DC-04 in stage 6.
