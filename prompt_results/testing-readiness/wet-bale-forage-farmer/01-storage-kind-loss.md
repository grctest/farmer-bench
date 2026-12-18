# Path 1 - Storage-kind loss

Claim under test: `FORAGE_STORAGE` must apply the documented field-stack versus
barn loss rate per month (`lat.md/crops.md#Forage enterprise`).

## Source evidence (source-verified)

`src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE`:

| kind | label | monthlyLossPct | costCentsPerKg | capacityKg |
|---|---|---|---|---|
| barn | Under roof | 0.5 | 0 | 60,000 |
| field | Field stack | 4 | 0 | 25,000 |
| bag | Wrapped bag | 1.5 | 2 | 35,000 |
| bunker | Silage bunker | 2.5 | 1 | 80,000 |

`src/farmbench/engine/forage.ts#advanceForageNight` (773-967) reads
`FORAGE_STORAGE[lot.storageId]`, computes
`dailyLossRate = monthlyLossPct * (moisturePct > 22 ? 1.6 : 1) / 100 / 30`,
consumes `floor(trackedKg * dailyLossRate)` kg from the ordinary hay inventory
lot, and sets the provenance lot to `trackedKg - lossKg`. The pass is wired into
the Night domain passes by `src/farmbench/engine/labor-system.ts:536`.

## Observed state changes

Each Night the provenance `quantityKg` and the hay inventory lot shrink; at zero
the lot is dropped as depleted (`lotsWithResults.filter(!depleted)`).

## Rejection codes

`STORAGE_FULL` at intake (with `nextStorage` or a `sell_forage` hint),
`UNKNOWN_ID` for a bad storage id, `WET_BALING_COMBUSTION_RISK` at or above the
severe gate, `PREREQUISITE` for a non-ready windrow without salvage.

## Score effect

Lost feed mass lowers inventory NAV and the lot stops covering ration.

## Findings

F5: the moisture multiplier hardcodes 22 instead of
`WET_BALING_SEVERE_MOISTURE_PCT` (line 805), so a catalog change would desync the
loss multiplier from the severe gate.

## Verdict

PASS (source-verified): field stacking is eight times the barn rate and faster
when wet.
