# Stage 1 - Identity, catalog and acquisition

**Status: Partially functional (source-verified).** `swine` is a distinct, catalog-loaded
species at 30,000 c/head with a 100-head and 8-sow ceiling enforced before cash moves.
The single species entry carries nursery, finisher and sow roles at once.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Catalog id `swine`, units `0-100 (0-8 sows)`, confinement, four feed SKUs, 114 d gestation, pork/piglet/manure, 2.5 kg feed, 8 L water, 1.5 kg manure, 30,000 c/head, purchase age 180 d | `buy_livestock` | `src/farmbench/catalog/animals.ts#parseAnimalCatalog`; `catalog/data/animals/animals.json` swine row | catalog bundle | `get_herd_status` | n/a | source-verified |
| `swine` in the closed animal id set | registry schemas | `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` | n/a | tool schema | n/a | source-verified |
| 100-head cap | `buy_livestock` | `registry-livestock-sales.ts#HERD_CAPACITY_CAPS.swine=100`; `livestock-constants.ts#HERD_HOUSING_CAPS.swine=100` | `herd.head` | `HOUSING_CAP_EXCEEDED` | none | source-verified |
| 8-sow cap | `buy_livestock`, invariant | `livestock-constants.ts#MAX_SOW_HEAD=8`; `buyLivestock` clamps `sowHeadForPurchase`; `invariants-livestock.ts#assertLivestock` rejects >8 | `herd.sowHead` | `get_herd_status` | none | source-verified |
| `swine_finish` is an alias, not a species | `buy_livestock`, calibrations | `calibrated-livestock.ts#SPECIES_ID_ALIASES` (`swine_finish -> swine`), `#ENGINE_SPECIES_TO_CALIBRATED.swine -> swine_finish` | `herd.speciesId` | n/a | n/a | source-verified |
| Three facility rows are distinct | `buy_livestock`, `build_housing` | `animals.json` `facility_swine_finisher_small` (1,000 h, au 0.4), `facility_swine_finisher_commercial` (2,400, 0.4), `facility_swine_nursery_standard` (3,500, 0.1); `housing.ts` facility lookup | `housing.facilityId`, `isCfo`, `auFactor` | housing readout | registration cost via `manure-storage.ts#registerManureFacility` | source-verified |
| Cash debit, starter reserve, herd create/extend | `buy_livestock` | `buyLivestock` ledger `livestock`/`inventory`/`cash`; `createId('herd')`; `appendHerdMovement(kind:'purchase')` | ledger, herd, movements | `get_livestock_movements` | `postLedgerEntry` | source-verified |
| Unknown/full facility rejected | `buy_livestock` | `buyLivestock` `UNKNOWN_ID` for an unknown facility, `HOUSING_CAP_EXCEEDED` over design capacity, `housing.ts#checkHousingCapacity` for structure headroom | none | rejection data | none | source-verified |
| Provider-visible livestock tool | registry | `tools/livestock/livestock.ts#livestockToolEntries` (order 81.1, phase M/A/E) | n/a | tool list | n/a | source-verified |

## Trace

`buy_livestock` normalises `swine_finish`/`pig`/`hog` to `swine`, enforces the
8-head minimum only where a catalog minimum exists (swine has none), then the
100-head species cap, then structure/facility headroom, then cash, then posts a
balanced entry and creates or tops up the herd. `sowHead` is stamped from head on
every purchase (`min(8, head)`), because `breedingSpeciesForHerd('swine')` is
always `sow`. The three manure facilities are real catalog rows with different
design capacities and AU factors; they are bound to a housing structure, and
their design capacity is far above the 100-head species cap.

## Findings

- **SW-M1 (Medium):** every swine purchase stamps `sowHead = min(8, head)` even
  for a finisher-only herd (`registry-livestock-sales.ts#buyLivestock`), so the
  herd always looks like a breeding herd and can breed. Fix: derive sow count from
  an explicit breeding-role purchase (or a separate `swine_sow` entry) and keep
  finisher purchases at `sowHead: 0`. Positive: buying 100 finishers reports 0
  sows and cannot breed. Negative: a breeding purchase still caps at 8.
- **SW-M2 (Medium):** the facility `stage` (`finisher_over_55_lb`,
  `nursery_15_to_55_lb`) is descriptive only. `buy_livestock` and `build_housing`
  accept any swine facility for any herd; nothing ties a 7 kg weaner to the nursery
  or a 120 kg hog to the finisher. Fix: gate binding on the herd's age/weight
  stage against the facility stage (or drop the stage field). Positive: a weaner
  cannot be bound to a finisher barn. Negative: a matching stage binds normally.
- **SW-L1 (Low):** `sowHead` is capped at 8 but not required to be <= head; after
  mortality a herd can report more sows than animals. Fix: add
  `sowHead <= head` to `invariants-livestock.ts#assertLivestock`. Positive: an
  inconsistent count fails the Night invariant. Negative: valid herds unchanged.
