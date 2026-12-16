# Path 1 - Storage-kind loss

Claim under test: `FORAGE_STORAGE` must apply the documented field-stack versus
barn loss rate per month (`lat.md/crops.md#Forage enterprise`).

## Source evidence (source-verified)

`FORAGE_STORAGE` (`src/farmbench/engine/forage-constants.ts`):

| kind | label | monthlyLossPct | costCentsPerKg | capacityKg |
|---|---|---|---|---|
| barn | Under roof | 0.5 | 0 | 60,000 |
| field | Field stack | 4 | 0 | 25,000 |
| bag | Wrapped bag | 1.5 | 2 | 35,000 |
| bunker | Silage bunker | 2.5 | 1 | 80,000 |

`advanceForageNight` (`src/farmbench/engine/forage.ts:773`) reads
`FORAGE_STORAGE[lot.storageId]`, computes
`dailyLossRate = monthlyLossPct * (moisturePct > 22 ? 1.6 : 1) / 100 / 30`,
consumes `floor(trackedKg * dailyLossRate)` kg from the ordinary hay inventory
lot, and updates the provenance lot.

## Observed state changes

Each Night the lot's `quantityKg` falls and the hay inventory lot shrinks; at
zero the provenance lot is marked `depleted`.

## Rejection codes

`STORAGE_FULL` (intake beyond capacity, with `nextStorage` or a `sell_forage`
hint), `UNKNOWN_ID` for a bad storage id, `WET_BALING_COMBUSTION_RISK` at or
above the severe gate.

## Score effect

Losing feed mass lowers inventory NAV; the lot also becomes unusable as ration.

## Verdict

PASS (source-verified). Field stacking is eight times the barn rate and faster still when wet.
