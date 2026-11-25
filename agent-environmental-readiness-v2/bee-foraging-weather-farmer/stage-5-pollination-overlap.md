# Stage 5 — Pollination overlap (bee-foraging-weather)

**Status: working, with an advisory/settlement mismatch.** Bad forage weather reduces both crop pollination service and contract settlement.

## Design intent

`lat.md/precision-agronomy.md#Beneficial insects` and `lat.md/livestock.md#Apiary` treat pollination as a service whose efficacy depends on colony strength and forage conditions; `lat.md/enterprise-economics.md#Apiary quality` prices contracts.

## What works

- `pollinationForageWeather` (`src/farmbench/engine/agronomy.ts:155-169`) derives a bounded factor from field-local temperature, wind and rain. It is called in the live agronomy tick at `agronomy.ts:663-676` for any field whose stand is at `flowering`, and the result is passed to `pollinationFactor` (`bees.ts#pollinationFactor:478-503`), whose effect is accumulated into crop quality via `advanceFieldCrop(... pollinationFactor)` (`agronomy.ts:1190-1232`).
- Pollination contracts settle real cash in `createApiarySystem` (`src/farmbench/engine/bees.ts:1278-1407`): delivery requires bloom overlap (`bees.ts:1176-1196, 1288-1312`), the fee is scaled by `forageIndex` (`bees.ts:1325-1346`) and posted to `cash`/`livestock_sales` (`:1389-1407`). So rain and wind do reduce settlement, not just notices.
- `effectiveHives` weights live colony population × health × placement (`bees.ts:571-585`) and is used by both agronomy (`agronomy.ts:605`) and contract logic.

## What is broken / missing

- `manageBeesForage` (`registry-livestock-bees-actions.ts:1348-1352`) computes the advisory `forageIndex` **without** `droughtSeverity` (and with a different smoke fallback) than the settlement call at `bees.ts:939-947, 1325-1333`. During drought the agent sees a more optimistic index than the one that determines honey and fees.
- In agronomy, `precipMm: drought ? 0 : localWeather.precipMm` (`agronomy.ts:673`) deliberately removes rain suppression during a drought, so the crop-pollination factor and the apiary-settlement factor can move in opposite directions.
- `get_bee_treatment_guard` is not registered (see stage 1), so withdrawal-related contract risk must be read from `get_apiary_quality`.

## How to fix

Pass `droughtSeverity` (and the same smoke index) into the advisory `forageIndex` in `manageBeesForage`, using one shared helper so advisory and settlement cannot diverge. Decide and document whether drought should suppress crop pollination rainfall term consistently with apiary settlement.
