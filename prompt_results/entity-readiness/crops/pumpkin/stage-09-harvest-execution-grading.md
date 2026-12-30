# Stage 9 — Harvest execution and quality grading

Verdict: **Partially functional (source-verified).** Hand-harvest execution is real; the produce moisture preview dock is wrong (M-03).

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `harvest_field`, `manage_harvest` (custom crew), `process_harvest_lot` (post-harvest) |
| Reachable | PASS | hand-harvest crew booking (crewSize ≥ 3, bookedAcres ≥ field acres, active day) |
| Executed | PASS | `harvestGateOutcome` + `applyHarvestCompletion`; `HAND_HARVEST_LABOUR.pumpkin` adds crew size, hours, $120/ac cost; `handHarvestCrewCovers` gates |
| Effective | PASS | grade, bruise, frost injury, dockage and integer lb quantity stored on lot; nutrient export reconciled |
| Observable | PASS | queue reason `HAND_HARVEST_CREW_REQUIRED`, `crewEnablingTool: manage_harvest`; grade and dockage on lot |
| Settled | PASS | rejected completion throws before mutating; lot value/cash settle once |
| Repeatable | PASS | zoned whole-field paths share the same gates |

## Complete trace

- Hand-harvest: `harvest-gates.ts#handHarvestCrewCovers`; `capacity.ts#HAND_HARVEST_LABOUR.pumpkin`; `registry-work-order-harvest.ts` returns `QUEUED` with `HAND_HARVEST_CREW_REQUIRED`; `hire-contractor.ts` also refuses with the same code. Crew cost is posted by `manage_harvest` `book_custom_crew` (`harvest-logistics.ts#bookCustomCrew`).
- No combine header requirement: `machine-capability.ts#SPECIALTY_HAND_HARVEST_CROPS` includes `pumpkin`, so the header `crop_scope` gate is not required (and no catalog header scopes pumpkin). `applyCombineLoss` is not used for produce; `isProduceHarvest` disables the moisture/shatter combine curve.
- Grading: `harvestQualityOverlay` produce branch (`crop-quality.ts:1151-1207`) — immature (0.85 value, `immature` grade), frosted (`pumpkinFrostInjuryPct`, grade ceiling), rough hand-harvest bruise (18% when `handHarvestHandling: 'rough'`) → grade `B`/`C`; `GRADE_DISCOUNTS` carries `immature 0.2`, `chilled 0.25`, `rotted 0.4`, `B 0.1`, `C 0.28`.
- Quantity: integer pounds (`floor`/round on lot quantity); default yield ~25,000 lb/ac ceiling × soil/planting/quality.
- Nutrients: `settleCropNutrientsAtHarvest` (`crop-nutrients.ts:328`) caps export against the soil pool.
- **M-03:** the post-harvest observation preview `src/farmbench/engine/observe-views.ts:1662-1668` calls `moistureSettlementPreview(basePriceCentsPerUnit, quality.moisturePct)` with the default 15.5% standard for a lot whose `moisturePct` is 85–90 (fruit water). For a 4¢/lb lot it reports `moistureDiscountCents = round(4 × (85 − 15.5) × 0.02) ≈ 6¢` — larger than the unit price. The harvest settlement correctly skips grain moisture for produce, so this is observation-only but misleading.

## Outstanding

- **M-03**.
