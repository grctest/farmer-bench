# Stage 1 - Identity, catalog and acquisition

**Status: Fully functional (source-verified).** The `sheep` species is a distinct,
catalog-loaded entity with an 8-80 head purchase contract at 25,000 c/head and a
cash-debited, inventory-posted acquisition path. No runtime probe was run.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Catalog id `sheep`, name `Sheep`, units `8-80`, housing `pasture`, feed `layer-ration/hay/silage/sheep-mineral`, 147 d gestation, products `lamb/wool/manure`, 2 kg feed, 5 L water, 1 kg manure, 25,000 c/head | `buy_livestock` | `src/farmbench/catalog/animals.ts#parseAnimalCatalog`; `catalog/data/animals/animals.json` (sheep row) | catalog bundle (hashed) | `get_livestock_guide` (dairy only - see below) | n/a | source-verified |
| 8-head minimum flock | `buy_livestock` | `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_MIN_CAPACITY_CAPS` (`sheep: 8`), enforced in `buyLivestock` with `BATCH_BELOW_MINIMUM` | none (refused before mutation) | rejection data `{speciesId, head, min}` | none | source-verified |
| 80-head species cap | `buy_livestock` | `#HERD_CAPACITY_CAPS` (`sheep: 80`) checked unconditionally before the structure branch; engine mirror `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` | `herd.head` | `HOUSING_CAP_EXCEEDED` with `{cap,currentHead,requested}` | none | source-verified |
| Distinct from cattle, not a collapsed alias | `buy_livestock`, `breed` | `src/farmbench/engine/calibrated-livestock.ts#normalizeLivestockSpeciesId` (`ewe/ram/lamb -> sheep`; `cow/beef -> beef_cow_calf`) | `herd.speciesId` | `get_herd_status` | n/a | source-verified |
| Cash debit + starter reserve + live herd with stable id | `buy_livestock` | `buyLivestock` posts `livestock` debit / `inventory` debit (starter feed) / `cash` credit; `createId('herd', ...)`; `appendHerdMovement(kind:'purchase')` | `ledger`, `finance.cashCents`, `livestock[]`, movement record | `get_herd_status`, `get_livestock_movements` | `postLedgerEntry` (balanced) | source-verified |
| Unfunded purchase refused without minting | `buy_livestock` | `buyLivestock` `INSUFFICIENT_FUNDS` before `postLedgerEntry`, with `enablingTool: borrow_operating_line` | none | rejection data | none | source-verified |
| Second purchase tops up the existing flock | `buy_livestock` | `buyLivestock` `existingIndex` branch adds head, feed, water, value, movement | `herd.head`, `valueCents`, reserves | `get_herd_status` | cash debit | source-verified |
| Provider-visible in the livestock domain, phase M/A/E | registry | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (order 81.1, no `available` gate); `availableToolsForState` | n/a | tool list | n/a | source-verified |

## Trace

`buy_livestock` -> `buyLivestock` -> species resolution -> minimum/maximum/housing
checks -> cash check -> `postLedgerEntry` -> herd create/extend with a purchase
movement. The species cap is checked before any structure headroom, so a large
barn cannot raise the flock above 80. Out-of-range, over-cap and unfunded calls
return before the ledger write; a caller cannot mint sheep from a bad argument.

## Findings

- **SHP-10 (Low):** a purchased sheep flock carries no `daysSinceBirth`, so the
  breed gate treats the flock as mature (`registry-livestock-husbandry.ts#breedLivestock`
  `readinessAge = herd.daysSinceBirth ?? readinessWindow.minAgeDays`). The catalog
  has no `purchase_age_days` for sheep, which is a documented adult-purchase
  assumption rather than a proven 240-day age check.
- **SHP-08 (Medium):** `get_livestock_guide` is hard-coded to `dairy_cow`
  (`src/farmbench/tools/livestock/livestock.ts#livestockGuide`), so a sheep buyer
  gets no pre-purchase sheep guide. Detailed in stage 2.
