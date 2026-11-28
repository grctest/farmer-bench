# Storage-kind loss

**Docs:** `lat.md/crops.md#Forage enterprise`, `lat.md/crop-operations.md#Hauling and storage`. **Source:** `engine/forage.ts#FORAGE_STORAGE:101`, `engine/forage.ts#FORAGE_STORAGE_CAPACITY_KG:115`, `engine/forage.ts#advanceForageNight:427`. Evidence `S`,`R`.

## Intended behaviour

Field-stack bales lose documented moisture-dependent value per month; there is no free outdoor storage.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Read the published rates | barn 0.5%, field 4%, bag 1.5%, bunker 2.5% monthly; field stack has a 25,000 kg capacity cap (`forage.ts:101-122`) `R` | guarded |
| Wet bale in a field stack | `moistureMultiplier = 1.6` above 22% moisture; daily loss = monthly%/100/30 (`forage.ts:461-463`) `S` | guarded |
| Over-capacity bale | `baleForage` refuses with a capacity gate, leaving the windrow intact (`forage.ts` storage-capacity seam) `S` | guarded |

## Verdict

**HELD.** Storage loss is a live Night mechanic with published rates. No open finding on this path.
