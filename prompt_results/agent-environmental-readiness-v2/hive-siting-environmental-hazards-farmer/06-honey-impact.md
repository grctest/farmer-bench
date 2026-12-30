# 06 — Honey impact

## Scope

Do lethal siting hazards reduce colony strength, honey gain and saleable honey?

## Design intent

- `lat.md/livestock.md` — colonies forage, pollinate and produce honey under weather and placement constraints; `apiaryObservationProjection`, `harvestCapacity`, `harvestApiaryHoney` and `buyerStanding` turn a colony's honey into a saleable lot.
- `lat.md/compliance-trade.md` — shared lot refusal and food-safety gates (`traceabilityComplete`, `lotConsumptionBlock`).

## Source map

- `src/farmbench/engine/bees.ts:1340-1350` — `sitingHazard` selection; `1400-1420` — honey flow × `(1 - sitingHazard)`.
- `src/farmbench/engine/bees.ts:1460-1505` — colony health debit, herd health debit, hazard notice.
- `src/farmbench/engine/bees.ts:1650-1662` — `valueCents × (1 - sitingHazard)`.
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts` — `sell_product` residue/traceability gate.
- `src/farmbench/engine/food-safety.ts#traceabilityComplete`, `#lotConsumptionBlock`.

## What works (runtime-probed, 365-day apiary simulation, seed 1)

| siteKind | hazard | honey at day 240 | health at day 365 | hive value at day 365 |
|---|---|---|---|---|
| yard | 0 | 9.811 kg | 99.50 | 25,361 c |
| stock_route | 0.230 | 7.526 kg | 99.13 | 20,166 c |
| water_point | 0.184 | 7.976 kg | 99.13 | 21,188 c |
| spray_adjacent | 0.138 | 8.449 kg | 99.41 | 22,264 c |

- The hazard is **not cosmetic**: it cuts honey gain by ~23% (stock route) and hive value by ~20% after a year.
- Harvesting behaves as documented: on day 180 evening, `manage_bees harvest` turned 6.317 kg (yard) into a 13 lb `honey_extracted` lot worth 5,850 c (grade B ×0.90), and 4.846 kg (stock route) into 10 lb / 4,500 c. Extraction labour (2,168 c) posted to the ledger.
- `sitingHazardFactor` is published in the apiary observation row and a `siting` alert states the 23% penalty and the remedy.

## What is broken or missing for an AI agent

1. **[High] Harvested honey cannot be sold through `sell_product`.** `harvestApiaryHoney` (`registry-apiary-harvest.ts:355`) creates the lot with `{id, productId, quantity, unit, valueCents, grade}` and no `origin`/`seedLotId`/`harvestReport`. `traceabilityComplete(lot)` therefore returns false, and `sellLivestockProduct` (`registry-livestock-sales.ts:856`) refuses it with `TRACEABILITY_INCOMPLETE` (`enablingTool: 'manage_livestock action:inspect'`). `runtime-probed`: both the yard and stock-route lots fail to sell. The unit test at `tests/unit/runner/apiary-tools.test.ts:45-70` works around this by injecting `origin: { herdId: 'H-001', day: 1, yearIndex: 0 }` into the lot before selling — the production harvest path never does. This blocks the honey-to-cash leg of the siting profit loop.
2. **[Medium] The colony-strength leg is effectively flat.** `updateColony` recovers +1 health per tick (+4/day) while a hazardous site debits at most 0.375–1.5/day. Over the full year health ends 99.50 (yard) vs 99.13 (stock route). Colony strength is not measurably reduced; only honey flow and hive value are.
3. **[Medium] The hazard does not cascade into saleable honey quality.** The lot grade for both sites was `B` (×0.90) and the per-pound price was $5.00 in both cases. The siting penalty lands entirely on quantity, not grade or buyer standing.
4. **[Low] `sitingHazardFactor` is written only by the tick.** Before the first tick after placement the readout is null/0, so a just-placed colony looks unaffected.

## Fix

- Stamp the honey lot's provenance in `harvestApiaryHoney` before appending it to `state.inventory`, e.g. `origin: { apiaryId: colonyId, day, yearIndex }`, and extend `traceabilityComplete` to accept `origin.apiaryId` (or set `origin.herdId` to the apiary/colony id). Remove the test-side `origin` patch in `apiary-tools.test.ts` so the test covers the real path.
- If the hazard is meant to weaken colonies, make the siting health debit additive to (or capped against) the +1/tick recovery, and/or add a mortality band at sustained hazard.
- Consider feeding `sitingHazardFactor` into honey grade/`honeyGradeFromHiveState` so a hazardous site produces a lower grade, not just less honey.
- Compute the siting assessment on read (`get_apiary_quality`) as well as on tick so the consequence is visible immediately after placement.
