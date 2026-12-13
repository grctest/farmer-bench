# Stage 1 - Identity, catalog and acquisition

**Status: Fully functional (source-verified).** `guardian_dog` loads as a working animal at 40,000 c/head, the fourth dog is the cap, and the fifth is refused with a specific code. The `workingAnimal` flag is persisted but not read anywhere.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Catalog id `guardian_dog`, name `Guardian dog`, units `0-4 working dogs`, housing `yard`, feed `cattle-grain`, no products, 0.5 kg feed, 4 L water, 0.5 kg manure, 40,000 c/head | `buy_livestock` | `catalog/animals.ts#parseAnimalCatalog`; `animals.json` dog row | catalog bundle | `get_herd_status` | n/a | source-verified |
| `guardian_dog` is in the closed id set | registry | `catalog/schemas.ts#ANIMAL_IDS` | n/a | schema | n/a | source-verified |
| 4-head limit refused specifically | `buy_livestock` | `HERD_CAPACITY_CAPS.guardian_dog=WORKING_DOG_CAP=4`; `buyLivestock` returns `WORKING_DOG_LIMIT_EXCEEDED` | none on refusal | rejection data | none | source-verified |
| Purchase is a cost, balanced entry | `buy_livestock` | `buyLivestock` `livestock`/`inventory`/`cash` posting | ledger, herd | n/a | `postLedgerEntry` | source-verified |
| Working-animal flag persisted | purchase | `registry-livestock-sales.ts:2261` `workingAnimal: true`; `herd-state.ts#HerdState.workingAnimal` | `herd.workingAnimal` | none | none | source-verified |
| Flag read downstream | n/a | no reader: search finds only the writer and the type | n/a | n/a | n/a | source-verified |
| Yard siting persisted | purchase, chores | `yardSiting {secured,sheltered,water}` written at purchase and by `repair_yard`/`water_yard`; read by `species-husbandry.ts#guardianWalkReduction` and `livestock-welfare.ts#herdWelfare` | `herd.yardSiting` | status | welfare / deterrence | source-verified |

## Trace

`buy_livestock` resolves `dog`/`guardian_dog` aliases, checks the 4-head cap before any cash moves (the working-dog overrun has its own code so it is distinguishable from a barn's headroom), posts the balanced entry and creates the herd with `workingAnimal: true` and a purchase-time yard siting derived from the housing choice. The flag is written once and never consumed; behaviour is keyed on `speciesId === 'guardian_dog'` instead.

## Findings

- **GD-05 (Medium):** `herd.workingAnimal` is persisted but has no reader.
  `herd-state.ts#HerdState.workingAnimal` is written by `buyLivestock` and read
  nowhere. Fix: either consume it in the guardian/predation gates
  (`species-husbandry.ts#guardianWalkReduction`, `predation.ts#assignGuardian`) or
  remove the field. Positive: the guardian gate names the persisted flag. Negative:
  non-working species are unaffected.
