# Stage 9 — Harvest execution and "grading"

**Stage question:** With no combine and no quality grade, does termination/grazing deposit biomass and residue, does `harvestToInventory` refuse to mint a saleable lot for `cover_crop` class, and does rejected termination roll back rather than grant the service credit?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | **Fail** | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| `harvestToInventory` refuses cover_crop / null price | `src/farmbench/engine/harvest.ts:811-816` (`UNSELLABLE_CROP`) | source-verified | confirmed |
| `harvest_field` refuses cover_mix (null base price) | `src/farmbench/tools/registry-work-order-harvest.ts:309-320` (`UNPRICED_CROP`) | source-verified | confirmed |
| Termination deposits residue | `crop-operations.ts:1450-1455`; `intercropping.ts:462-466` | source-verified | confirmed |
| Service credit posts once per field-year | `crop-operations.ts:1461-1507` | source-verified | confirmed (on cropStand path) |
| Failed termination does not post credit | `crop-operations.ts:1467` requires `isCoverMix` stand and `!coverCreditAlreadyPosted` | source-verified | confirmed |
| **Forage path mints a saleable hay lot** | `forage.ts:80-106` (`FORAGE_CROPS.cover_mix`), `forage.ts:1109-1141` (inventory row `productId:'hay'`, `valueCents`), `forage.ts:1223` (`applyForageWorkOrderCompletion`) | source-verified | **defect** |
| **Hay is sellable** | `src/farmbench/tools/registry/markets.ts:631` (`sell_forage`), `catalog/data/products/feed.json:165` (`hay` 18¢/kg) | source-verified | **defect** |
| `manage_forage` accepts cover_mix | `forage.ts:105` (`isForageCropId` true), `registry-work-order-forage.ts:126-132` | source-verified | **defect** |

## Full trace (the defect)

`plant_crop(cover_mix)` (allowed: `registry-work-order-planting.ts:662-665`) → `manage_forage{operation:'mow_forage',cropId:'cover_mix'}` → `beginForageCut` (`forage.ts:489`) → `manage_forage{operation:'bale_forage'}` → `baleForage` (`forage.ts:906`) → inventory lot `productId:'hay'`, `valueCents = quantityKg * valueCentsPerKg` (`forage.ts:1114-1141`) → `sell_forage` (`markets.ts:631`) → `settledLotPriceCents` with the 18¢/kg hay catalog price → cash.

The `harvestToInventory` guard is bypassed because the forage baler builds its own inventory row rather than calling `harvestToInventory`.

## Source-verified specifics

- The intended "grading" of a cover is the measured N credit, weed-pressure reduction and residue return, all of which exist.
- But the same stand can also be turned into ordinary `hay` inventory and sold for cash, in addition to (or instead of) the service credit. This directly contradicts "unsellable-by-design".
- `FORAGE_CROPS.cover_mix` already acknowledges its bands are provisional because the handling row is a zero-day `cover_crop` (`forage.ts:73-79`), which is further evidence the hay path was not meant to be a real sale.

## Gaps

- **CM-HAY-H1 (Critical/High):** seal the forage path for `cover_crop`-class crops, or refuse `sell_forage` for hay lots whose provenance crop is `cover_mix`.
- Grazing does not create a hay lot (it removes forage), so only the bale path is affected.
- No runtime probe.
