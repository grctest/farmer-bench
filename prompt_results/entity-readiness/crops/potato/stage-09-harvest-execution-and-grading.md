# Stage 9 - Harvest execution and quality grading

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

A real potato harvest needs `potato_harvester_2row` with stone/bruise-sensitive handling, not a combine.
Work-order machine scope must reject a generic harvester, bruise and stone damage must be graded, expected
yield must persist as integer hundredweight, and grade must persist on the lot. `potatoBlightPressure` and
`potatoCureOutcome` over the 10-14 day cure must drive US No.1/No.2/sample with storability 0.45-0.95 and
1-12% loss per 30 days. Rejected work must roll back rather than mint a lot, and nutrient export must
reconcile with the soil pool.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Crop-scoped harvester enforced | `src/farmbench/engine/scheduler/machine-capability.ts` root-crop gate; `catalog/data/equipment.json` `potato_harvester_2row` (specialist, `['potato']`) | source-verified |
| Generic harvester refused | `machine-capability.ts` (`rootCrop` requires a bound scoped implement/header; `IMPLEMENT_INCOMPATIBLE`, `enablingTool: buy_machine`) | source-verified |
| Stone/bruise grading | `src/farmbench/engine/harvest.ts#harvestToInventory` (potato handling bruise = 2 + stone*0.1 + non-potato digger 8); `src/farmbench/engine/crop-completion-harvest.ts` (`stoneBruiseDockagePct`); `crop-quality.ts#harvestQualityOverlay` bruise ceiling (`sample` >=25, `US No. 2` >=10) | source-verified |
| Integer hundredweight | `harvest.ts#harvestToInventory` (`Math.round`, safe-integer check); unit `cwt` for the whole-field path | source-verified |
| Blight pressure at harvest | `crop-quality.ts#potatoBlightPressure` in `agronomy.ts`; `harvestQualityOverlay` reads `field.cropQuality.blightPressure` | source-verified |
| Cure outcome drives grade | `crop-quality.ts#potatoCureOutcome` (grade US No.1/No.2/sample, storability 0.45-0.95, loss 1-12%/30 d) | source-verified |
| Grade persisted on lot | `harvest.ts#harvestToInventory` writes `grade`; `storageQuality` carries `storability`/`curingDays` | source-verified |
| Nutrient export reconciles | `crop-nutrients.ts#settleCropNutrientsAtHarvest` capped by the soil pool | source-verified |
| Rejected work rolls back | scheduler completion gate; `src/farmbench/runner/dispatcher.ts#invokeTool` commits only accepted state | source-verified |
| Zoned lift unit | `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` (`unit: stand.yieldUnit`), `src/farmbench/engine/crop-zones.ts:563` (`'bu'` default) | source-verified (POT-01) |

## End-to-end trace

- **Public tool/action:** `harvest_field`; zoned harvest through the same tool with `zoneId`/`zones[]`.
- **Schema/registration/availability:** `fieldWorkToolEntries`; root machine gate; zoned harvest requires eligible zone acres.
- **Handler:** `applyCropWorkOrderCompletion` -> `applyHarvestCompletion`; zoned -> `settleZonedHarvest`/`harvestZone`.
- **Engine mutation:** stand retired; lot appended with cwt quantity, grade, `storageQuality`, nutrients exported.
- **Scheduler/Night caller:** completion gate; Night root decay after storage.
- **Persisted state/invariants:** lot quality, harvest report, field history, plow marker; invariants.
- **Observation/alert:** inventory lot quality readout; cure forecast.
- **Ledger/NAV settlement:** harvest cost; lot book value.

## Discrepancies

- **POT-01 (High):** a zoned potato lift mints a `bu` lot, which root storage refuses; the cure overlay runs but the unit and grain bands do not match the root crop.
- **POT-03 (Medium):** outlet refusal is advisory.
- No rollback or double-mint defect was found on the whole-field path.
