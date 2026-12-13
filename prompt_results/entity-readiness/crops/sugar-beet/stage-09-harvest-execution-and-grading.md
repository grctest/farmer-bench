# Stage 9 - Harvest execution and quality grading

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

A real harvest requires `beet_defoliator_lifter`; work-order machine scope must reject a generic harvester,
root breakage and soil tare must be graded, and expected yield 35 t/ac must persist as integer tonnes.
`sugarBeetQuality` must grade US No.1/No.2/sample from sugar 11-21% and tare 4-20% with a 0.75-1.2 value
factor, persisted on the lot. Rejected work must roll back rather than mint a lot, and nutrient export must
reconcile with the soil pool.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Crop-scoped lifter enforced | `src/farmbench/engine/scheduler/machine-capability.ts` root-crop gate; `catalog/data/equipment.json` `beet_defoliator_lifter` (specialist, `['sugar_beet']`) | source-verified |
| Generic harvester refused | `machine-capability.ts` (`IMPLEMENT_INCOMPATIBLE`, `enablingTool: buy_machine`) | source-verified |
| Tare reduces quantity | `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (`quantityFactor: 1 - tarePct/100`) -> `src/farmbench/engine/crop-completion-harvest.ts` `harvestedQuantity` | source-verified |
| Grade and value factor | `crop-quality.ts#sugarBeetGradeForMeasuredQuality` (US No.1 >=16% sugar, <=10% tare; US No.2 >=14%, <=14%), `#sugarBeetValueFactorForMeasuredQuality` (0.75-1.2) | source-verified |
| Storability record | `crop-quality.ts#sugarBeetStorability` (0.55-0.95, curingDays, storageLossPct 0) | source-verified |
| Integer tonnes | `src/farmbench/engine/harvest.ts#harvestToInventory` (`Math.round`, safe-integer check) | source-verified |
| Grade persists | `harvestToInventory` writes `grade`, `storageQuality` (sugar/tare/storability) | source-verified |
| Nutrient export reconciles | `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` capped by pool | source-verified |
| Rejected work rolls back | scheduler completion gate; dispatcher commits only accepted state | source-verified |
| Zoned unit | `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` (`unit: stand.yieldUnit`), `crop-zones.ts:563` | source-verified (SGB-02) |

## End-to-end trace

- **Public tool/action:** `harvest_field` (zone or whole field).
- **Schema/registration/availability:** `fieldWorkToolEntries`; root machine gate.
- **Handler:** `applyCropWorkOrderCompletion` -> `applyHarvestCompletion`; `settleZonedHarvest` for zones.
- **Engine mutation:** stand retired; lot with tonnes, grade, sugar/tare, storability; nutrients exported; plow flag.
- **Scheduler/Night caller:** completion gate; Night clamp decay.
- **Persisted state/invariants:** lot quality, harvest report, history; invariants.
- **Observation/alert:** inventory quality; clamp status.
- **Ledger/NAV settlement:** harvest cost; lot book value.

## Discrepancies

- **SGB-02 (High):** a zoned lift mints a bushel lot refused by clamp storage.
- **SGB-01 (High):** the value factor above 1 is not paid at sale.
- Whole-field grading, tare, integer tonnes and rollback are source-verified sound.
