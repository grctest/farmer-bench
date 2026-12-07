# Stage 3 - Nitrogen to protein

Trace `barleyProteinPctFromNitrogen`; does the computed protein land on the
harvested lot?

## Trace

`barleyProteinPctFromNitrogen` is defined in
`src/farmbench/engine/crop-nutrients.ts:132` (the prompt's
`crop-completion.ts` reference is stale). Callers:

- harvest: `crop-completion-harvest.ts:763`, result assigned to
  `maltingProteinPct` (`:772`) and stored in `harvestReport.proteinPct`
  (`:1383-1385`);
- field operations: `crop-operations.ts:607` (writes the field protein seam);
- readout tools: `tools/registry/observability.ts:709`, `:2124`.

It is **not** written to a lot-level `proteinPct` field. At sale,
`lotQualityPricingInputs` reads `lot.proteinPct ?? lot.harvestReport?.proteinPct`
(`market-sale-paths.ts:200`), so the value does reach settlement input via the
report fallback. `readGrainLotQuality` uses the same fallback (`harvest.ts:1002-1007`).

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Definition | crop-nutrients | crop-nutrients.ts:132 | source-verified |
| Harvest caller | feeds malting grade | crop-completion-harvest.ts:763-788 | source-verified |
| Persisted | `harvestReport.proteinPct` | crop-completion-harvest.ts:1383-1385 | source-verified |
| Sale input | lot.proteinPct ?? report | market-sale-paths.ts:200 | source-verified |
| Readout | observability | observability.ts:709, 2124 | source-verified |
| Lot-level field | not written | - | source-verified |

## Assessment

Yes, via the harvest report (F16-3 notes the missing lot-level field). Only consumed for grade when the barley malting branch runs.
