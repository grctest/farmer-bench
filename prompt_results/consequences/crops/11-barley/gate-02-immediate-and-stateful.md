# Gate 2 — Immediate and stateful (barley)

Verdict: **supported**.

## Trace tuple

- Public action: `plant_field`, fertilise, `spray_field`, `harvest_field`, `manage_storage`.
- Handler/engine mutation: `crop-completion.ts#applyPlantCompletion` writes `CropStand`
  (GDD target 1100, base 4, upper 28, planting fitness); `crop-operations.ts#applyFertilizerWorkOrder`
  writes `field.proteinInputs` (rate, timing, soil supply, derived `proteinPct`);
  `crop-completion-harvest.ts#applyHarvestCompletion` writes the lot with `grade`,
  `germinationPct`, `donRiskPct`, `moisturePct`, `valueCentsPerUnit` and the harvest report.
- Persisted before/after: before planting no stand; after planting a stand with
  `plantingFitness` composed from calibrated date factor × herbicide carryover × unharvested
  carryover (`crop-completion.ts:824-831`). Before N no `proteinInputs`; after N a persisted
  program record.
- Scheduler/Night: `advanceStoredCropQuality` ages grades; `market-system.ts` shrinks stored lots.
- Observation: `get_field_status` exposes stage/GDD and protein projection.
- Ledger/NAV: seed, fertiliser and fuel expenses post immediately; the lot's book value feeds NAV.
- Exact symbols: `crop-completion.ts#applyPlantCompletion`,
  `crop-operations.ts#applyFertilizerWorkOrder`, `crop-completion-harvest.ts#applyHarvestCompletion`,
  `harvest.ts#harvestToInventory`.
- Evidence class: **source-verified**. Runtime persistence was not re-probed.

First material effect is a persisted state change in every chain; no chain relies on a notice
alone.
