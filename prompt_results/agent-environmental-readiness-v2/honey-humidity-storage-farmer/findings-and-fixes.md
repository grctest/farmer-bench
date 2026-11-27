# Findings and fixes — honey-humidity-storage farmer

Severity order: High → Medium → Low. Source-verified; numeric storage claims runtime-probed with Node type-stripping.

## F35-01 — High — No profitable fixed-seed storage season

**Evidence:** `docs/reference/scripted-year-baseline.json:16-20` (seeds 1–3 `profitable:false`); no apiary storage scenario in `mechanicScenarios:47+`; `lifecycle-drivers-environmental.ts:13-19,88-103` `honey_grade` lens is a static grade patch.
**Fix:** add a `honey_storage` careful/control counterfactual driven through `apiaryStorageQuality` and publish profit deltas.

## F35-02 — Medium — `manageBeesStorage` overwrites accumulated weather truth

**Evidence:** `registry-livestock-bees-storage.ts:33-39,57-64` defaults `tempC=20, humidityPct=55, days=180` and writes them to all colonies; weather-derived values are accumulated by `bees-winter-storage.ts#settleApiaryWinterAndStorage:107-130`.
**Fix:** seed defaults per colony from state, ignore or bound caller `days`, keep weather authoritative.

## F35-03 — Medium — Stale honey-grade fields in food-safety observation

**Evidence:** `observe.ts:533-546` reads `moisturePct`/`floralPurityPct`/`smokeTaintPct`; `ApiaryState` stores `honeyMoisturePct`/`honeyFloralPurityPct` (`bees.ts:197-198`). Reported grade defaults to 18 %/90 %/0.
**Fix:** read the persisted `honey*` field names.

## F35-04 — Low — `get_apiary_quality` omits storage state

**Evidence:** `foundation.ts#apiaryQuality:563-620` has no `storedGrade`, `storageLossPct`, `storageTempC/HumidityPct`; `ApiaryObservation:948` does.
**Fix:** add those fields to the quality row.

## Resolved since older audit folders

- Weather now reaches stored honey: `relativeHumidityForDay → weatherForRunDay → bees-winter-storage.ts → advanceHoneyStorage → apiaryStorageQuality` (`weather.ts:413,1586`; `bees.ts:865-870`; `bees-winter-storage.ts:107-130`).
- `manageBeesStorage` is routed and functional (`registry-livestock-bees.ts:144-145`); `harvestCapacity`, `extractionLabour` and `buyerChannelGate` are live; residue holds are enforced at harvest and all sale paths.
