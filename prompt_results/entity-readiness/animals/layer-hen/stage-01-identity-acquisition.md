# Stage 1 - Identity, catalog and acquisition

Verdict: **Functional** (technical). One herd identity exists, is capped, priced from the
catalog and settled through the ledger; two Low notes are recorded.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
|---|---|---|---|---|
| 1.1 | `layer` is a real catalog animal, display name `Laying hen` | committed-artifact | `catalog/data/animals/animals.json:5-22` | Confirmed |
| 1.2 | Catalog advertises `starter_head: 60`, `350` cents/head, 0.11 kg feed, 0.25 L water, 0.85 product units, 0.025 kg manure | committed-artifact | same | Confirmed |
| 1.3 | `parseAnimalCatalog` validates the catalog and rejects duplicate animal ids | source-verified | `catalog/animals.ts:17-46` | Confirmed |
| 1.4 | `layer` is a member of the canonical `ANIMAL_IDS` union | source-verified | `catalog/schemas.ts:319-329` | Confirmed |
| 1.5 | `layer` is a distinct choice, not an alias of a generic chicken | source-verified | `calibrated-livestock.ts:127-149` (`hen`/`layers` map to `layer`; `chicken` maps to `broiler`) | Confirmed |
| 1.6 | Buy-side cap is 1,500 head | source-verified | `tools/livestock/registry-livestock-sales.ts:1636-1645` (`HERD_CAPACITY_CAPS.layer`) | Confirmed |
| 1.7 | The cap is enforced by a live caller before any mutation | source-verified | `registry-livestock-sales.ts:1870-1897` | Confirmed |
| 1.8 | The engine-side cap is also 1,500 and is consumed by the tick, welfare, husbandry and observation | source-verified | `engine/livestock-constants.ts:51-60`; callers at `livestock-tick.ts:255,1130`, `livestock-welfare.ts:98`, `livestock-husbandry.ts:217,541,1912,2112`, `observe-views.ts:4123`, `poultry.ts:481`, `routine-husbandry.ts:35` | Confirmed |
| 1.9 | The two cap maps are asserted equal by a helper | source-verified | `livestock-constants.ts:68-74` `divergentHerdCapacitySpecies`; no live gameplay caller (documented build-time surface) | Confirmed as documented |
| 1.10 | `starter_head` has a live provider-visible consumer | source-verified | `tools/livestock/livestock.ts:54` in `get_livestock_guide` (`livestock.ts:167-179`, phase `*`, read-only) | Confirmed |
| 1.11 | `buy_livestock` is provider-visible | source-verified | `tools/livestock/livestock.ts:104-150`; registered in `orderedTools` through `livestockToolEntries` (`registry.ts:199`) | Confirmed |
| 1.12 | Purchase debits cash and posts the herd asset | source-verified | `registry-livestock-sales.ts:2131-2148` | Confirmed |
| 1.13 | Second purchase merges into the same herd and is still capped | source-verified | `registry-livestock-sales.ts:2071-2097,2153-2196`; cap check counts all head of the species (`1871-1873`) | Confirmed |
| 1.14 | Purchase cannot mint birds without cash | source-verified | `registry-livestock-sales.ts:2024-2036` (`INSUFFICIENT_FUNDS` before mutation) | Confirmed |
| 1.15 | `createLivestockSystem` is only the tick system, not herd creation | source-verified | `engine/livestock.ts:394-402` | Confirmed |
| 1.16 | Purchase into a housing id that does not exist silently ignores it | source-verified | `registry-livestock-sales.ts:1874-1881,2234` (`housingStruct === undefined` -> no id, no error) | Low finding LH-F16 |
| 1.17 | A layer flock may be bought with 1 head; the 60-head starter is a guide only | source-verified | `HERD_MIN_CAPACITY_CAPS` has no `layer` entry (`registry-livestock-sales.ts:1653-1658`) | Low note LH-F17 |

## Trace

- **Public tool/action and schema** - `buy_livestock` (`registry-livestock-sales.ts:1812`).
  Input: `species` (union of `ANIMAL_IDS` minus `bees`, `livestock.ts:114-119`), `head`
  (integer >= 1), optional `housing` (`confined`|`range`), `housingId`, `lactating`,
  `lactationDay`, `daysBred`.
- **Registration and availability predicate** - one entry, order 81.1, domain `livestock`,
  phase `M/A/E`. No `available` predicate and no `prerequisite`, so
  `availableToolsForState` (`registry.ts:1054-1088`) does not hide it when the farm owns no
  herd. There is exactly one registration.
- **Handler** - `buyLivestock`: species normalization, catalog lookup, head validation,
  minimum-size check, housing validation, species cap, structure capacity, aging from the
  growth curve (`curveMaturityDays = SPECIES_GROWTH_CURVES.layer.daysToMarket` = 126), price,
  starter feed/water reserve, cash, optional manure facility, herd create/merge, genetics
  records, movement row, ledger, high-water id.
- **Engine mutation** - new `HerdState` (or merged head) with `valueCents`, feed/water
  reserves, `housing`, `daysSinceBirth: 126`, `premisesId`, purchase movement.
- **Scheduler/Night caller** - none needed; the purchase is synchronous.
- **Persisted state and invariants** - `FarmState.livestock`, `genetics`,
  `extendedSystems.herdIdHighWater`, `ledger`, `finance.cashCents`. `assertLivestock`
  (`state/invariants-livestock.ts:516`) validates reserves and health; `assertStateInvariants`
  calls it (`state/invariants.ts:162`).
- **Observation/alert** - herd appears in `get_herd_status`/observation with species,
  head, housing and capacity (`observe-views.ts:4123`).
- **Ledger/NAV settlement** - debit `livestock` 350/head, debit `inventory` for starter feed,
  credit `cash` the total. NAV counts the herd at `liveHerdNav`/`livestockNavValueCents`
  (`scoring.ts:56-57`).
- **Exact source symbols** - `ANIMAL_IDS`, `parseAnimalCatalog`, `HERD_CAPACITY_CAPS`,
  `HERD_HOUSING_CAPS`, `buyLivestock`, `allocateHerdId`, `appendHerdMovement`,
  `postLedgerEntry`.
- **Evidence class** - source-verified / committed-artifact. Runtime not re-probed.
