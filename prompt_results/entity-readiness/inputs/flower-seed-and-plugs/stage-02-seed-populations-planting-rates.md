# Stage — Seed populations and planting rates — Flower seed and plug SKUs — Partially functional

Audited against current `src/` for entity `flower_seed_and_plugs`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| Population bands for both flower crops | SV | `catalog/seed-populations.ts:168-177` | PASS — 30k–80k and 12k–35k seeds/ac |
| seeds/ac rates published in crop JSONs | SV | `catalog/data/crops/*flower*` | PASS — 45k and 18k seeds/ac |
| Population reaches persisted stand | SV | `crop-completion.ts:883 is canola-only; phenology.ts:352 CropStandInput has populationFactor but no seeds/ac` | GAP — F-03 |
| Flower varieties via varietiesForCrop/rankVarieties | SV | `catalog/data/varieties.json + engine/varieties.ts (no flower rows)` | GAP — F-02 |

## Complete trace

- **Tool**: Plant work order; populationBand read in registry-work-order-planting.ts.
- **Schema**: seedUnits (integer), populationFactor 0.2–1.5, varietyId admitted.
- **Availability**: Band check rejects out-of-band effective seeds/ac with a specific code.
- **Handler**: `seedPopulationForCrop` resolves catalog rates; `createCropStand` stores populationFactor.
- **Mutation**: Stand persists populationFactor and targetPlantsPerAcre only for canola (crop-completion.ts:883).
- **Night**: Crop completion computes final stand at harvest completion.
- **State**: Flower population remains a catalog claim; no flower-specific persisted stand target.
- **Observation**: Band check and popFactor are disclosed in the plant response.
- **Ledger**: Seed cost priced from seedUnits and catalog price, not population band.

## Open findings for this stage

- `F-02` (see `findings-and-fixes.md`)
- `F-03` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `crops.ts`, `economics.ts`, `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-completion.ts`. Open finding(s) carried here: `F-02`, `F-03`. No runtime provider or full suite was run.
