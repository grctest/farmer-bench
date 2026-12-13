# Stage 11 - Byproducts and hive value

## Verdict

**Fully functional** for hive value and split-created colony increase. No manure stream is fabricated for bees. One Low finding (HB-11): unused water-action bookkeeping fields on `ApiaryState`.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees action=split`, `sell_hive`, `dispose_colony`, `inspect`; `get_apiary_quality` publishes hive value context | `manageBeesSplit`, `manageBeesCore`, `beesToolEntries` | source-verified |
| Executed - value | Per tick `valueCents = round(25000 * population/20000 * health/100 * (1 - sitingHazard)) + syrupReserveValueCents` | `src/farmbench/engine/bees.ts#createApiarySystem` | source-verified |
| Effective - split | A split creates a second real apiary entry with its own id, population, honey, syrup, syrup value, winter deficit and `queenless` status; parent and daughter values are apportioned by population and sum to the pre-split value | `manageBeesSplit` | source-verified |
| Gate | `splitGate` requires queenright, >= 10,000 pop, >= 50% health, no withdrawal, >= 5 kg syrup, season left; `deriveSplitReady` (uncalled) is a weaker duplicate | `src/farmbench/engine/apiary-gates.ts#splitGate`, `src/farmbench/engine/bees.ts#deriveSplitReady` | source-verified |
| No fabricated manure | The bees catalog row has `daily_manure_kg_per_head: 0`; the apiary manure facility is `apiary_not_regulated` with design capacity 0 and `au_factor 0`, so no manure stream is created | `src/farmbench/catalog/data/animals/animals.json` | source-verified |
| Observable | Inspect returns each entry and projection; split returns parent/daughter ids and populations; sale/disposal return grade, distress and amount | `manageBees`, `manageBeesSplit`, `sellHiveColony` | source-verified |
| Durable | Value, syrup value, placement and colony state are persisted; the colony-id high-water mark survives losses | `createApiarySystem`, `allocateColonyId` | source-verified |
| Invariants | Unique apiary colony ids, numeric field bounds (value, population, honey, mite, health), bounded placement factor, contract/colony consistency, high-water mark not behind live ids | `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified |
| **Unused state** | `ApiaryState` declares `lastWaterActionId`, `lastWaterYearIndex`, `lastWaterDay`; no reader or writer exists (the water tool uses a ledger once-key instead) | `src/farmbench/engine/bees.ts#ApiaryState` | source-verified (HB-11) |

## Trace

Hive value is a state-derived asset, not a fixed sticker: it falls with population and health and with hazardous siting, and it carries the syrup reserve. Splits conserve total value while doubling the number of records, so the apiary's productive capacity can grow only by doubling hives, never by minting value. Selling a hive is a one-time asset conversion; disposal is a one-time loss. Both retire the colony id through the high-water mark, and the invariants reject duplicate ids, negative values or a contract naming a missing colony.

## Findings

- **HB-11 (Low)** - three declared water-action fields are dead state.
