# Stage 3 - Colony management

**Verdict: Partially functional** (source-verified; not runtime-probed).

Feed, water, treat, requeen, split, reposition and stand upkeep all dispatch through the single `manage_bees` tool and mutate persisted colony state. Inventory units are checked strictly, Varroa cost/efficacy is calibrated, withdrawal gates honey, queen recovery is clock-driven, split ids are high-water allocated and winter loss settles once per colony-year. Three mechanics are nonetheless defective: split recovery can never fire, watering can *reduce* the effective reserve, and one smoke-clean action removes twice its advertised taint.

## Evidence matrix

| Gate | Finding | Source | Evidence class |
|---|---|---|---|
| Exposed | one `manage_bees` registration covering all actions | `src/farmbench/tools/livestock/apiary.ts:42-54` | source-verified |
| Reachable | chores are owner-coverable on an owner-only farm (fatigue < 90); inventory bought via `order_input` (`sugar-syrup`, `mite-treatment`, `requeening`, `colony-split` all `coop_standard`) | `src/farmbench/engine/labor-system.ts:199-225`; `src/farmbench/catalog/data/products/bee_supply.json` | source-verified |
| Executed | `feed` converts an integer kg syrup lot into `syrupReserveKg`/value; `water` tops the hive water; `treat` consumes one dose, sets `miteTreatment` and a 56-day withdrawal; `requeen` consumes a queen, sets `recovering` + `requeenUntilTick`; `split` halves population/honey/syrup, allocates `B-<n>`, creates a queenless daughter; `reposition` re-sites with stress | `registry-livestock-bees-actions.ts:296-434,436-562,564-840,842-975,977-1218,1220-1388` | source-verified |
| Effective | mite knockdown uses catalog efficacy; the daily tick applies the 42-day suppression window | `bees.ts:1305-1319,1414-1448`; `apiary-quality.ts:107-144` | source-verified |
| Effective | winter loss is one seeded roll per colony at day 365 Night, priced by `winterLossFraction` (calibrated 25-35% base plus feed/mite/queenless) | `bees.ts:1581-1655`; `src/farmbench/engine/calibrated-livestock.ts:579-601` | source-verified |
| Effective | the winter ration is the calibrated 60 lb/hive reserve; the catalog `winter_feed_target_kg` is ignored | `bees.ts:98-105,1127-1129`; `bees-winter-storage.ts:72` | source-verified |
| Observable | alerts for water stress, low health, mites, smoke taint, siting hazard, queenless, feed ETA, withdrawal, forage dearth and split readiness | `bees.ts:842-966` | source-verified |
| Recoverable | every rejection is pre-mutation and names a tool (`rest_worker`, `borrow_operating_line`, `manage_bees action=treat/inspect`), except the split gate | `registry-livestock-bees-actions.ts:66-88,328-337,576-597` | source-verified |
| Durable | `apiaryColonyHighWater` prevents id reuse after loss; `winterLossAppliedYearIndex` makes winter loss once per colony-year | `src/farmbench/engine/apiary-gates.ts:55-80`; `bees.ts:1584-1641` | source-verified |

## Trace

- **Public tool/action and schema.** `manage_bees` `action` = `feed|water|treat|requeen|split|reposition|stand_upkeep`; schema keys come from `COMMON_TOOL_ARG_KEYS` (`colonyId`, `inventoryLotId`, `quantityKg`, `quantityL`, `site`, `distanceKm`, `force`, `extraExtractionKg`, `extraStorageKg`, ...). The description omits `water`, `reposition`, `stand_upkeep` and others (HNY-17).
- **Availability predicate.** Phase `M/A/E`; chores require `beeChoreWorkerAvailable` (owner or an available hand).
- **Handler.** `manageBees` → `manageBeesCore` → per-action handler, wrapped by `withApiaryChoreCount` (`registry-livestock-bees.ts:357-370`).
- **Engine mutation.** Colony fields plus `miteTreatment`, `honeyWithdrawalUntilTick`, `queenStatus`, `requeenUntilTick`, `queenPopulationRecoveryCap`, `syrupReserveKg`, `honeyKg`; apiary/inventory/ledger postings as described above.
- **Scheduler/Night caller.** The apiary tick (`bees.ts#createApiarySystem`) runs every phase in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:33`) and settles mite growth, ration consumption, starvation, winter loss and queen recovery.
- **Persisted state and invariants.** `miteLevel` 0..1, `placementFactor` 0..2, `queenStatus='recovering'` requires `requeenUntilTick`, `forageDearthTicks`/`choreCount` non-negative (`lat.md/invariants.md:31`).
- **Observation/alert.** See matrix; `choreCount`/`choreCapacityBound` published by `get_apiary_quality` (`foundation.ts:867-869`).
- **Ledger/NAV settlement.** Feed: `apiary`/`inventory`; treat/requeen/split: expense (`chemical`/`veterinary`) against `inventory`; water: `utilities`/`cash`; stand upkeep: `repairs`/`cash`; chore overtime past 8 per phase posts `professional_fees`/`cash` once per colony-phase (`registry-livestock-bees.ts:104-165`).
- **Repeatable/economical.** 8 direct-charge chores per colony-phase are free of overtime, then 900c per extra call; winter feed value is expensed as consumed (`bees.ts:1656-1675`).

## Gaps

- **HNY-09 (High):** `splitGate` advertises a split-recovery blocker, but no writer ever sets `lastSplitTick` (`src/farmbench/engine/apiary-gates.ts:16-20,119-121`; zero other matches in `src/`). Recovery is dead and a strong colony can be split repeatedly.
- **HNY-12 (Medium):** `water` tops up from `waterL ?? 0` while every consumer treats an unset reserve as 4 L (`registry-livestock-bees-actions.ts:525` vs `bees.ts:128-138`); hauling 1 L to a never-watered colony lowers its effective reserve from 4 L to 1 L.
- **HNY-13 (Medium):** `clean_storage` subtracts 25 points and stamps `smokeTaintMitigationPct: 25`; the next tick subtracts the same 25 again before clearing it (`registry-livestock-bees-actions.ts:1501-1511`; `bees-winter-storage.ts:90-93`; `bees.ts:1538-1540`).
- **HNY-20 (Low):** forced-treatment honey condemnation credits `inventory` for honey that was never booked there (`registry-livestock-bees-actions.ts:781-798`).
- **HNY-18 (Low):** caller `labourRateCentsPerHour` prices reposition/place moves (0 is accepted).
