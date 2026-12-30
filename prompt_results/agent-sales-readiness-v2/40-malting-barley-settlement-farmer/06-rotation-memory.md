# Rotation memory

## Scope

Does quality carry forward from prior nitrogen and timing decisions in observable state?

## What works

- The nitrogen program is persisted as `field.proteinInputs` (`proteinInputs`, `passes`, `nitrogenTiming`, `soilNSupplyLbAc`, derived `proteinPct`) by `applyFertilizerWorkOrder` (`src/farmbench/engine/crop-operations.ts:621-675`). Split applications accumulate into `passes`, and timing uplifts match `barleyProteinPctFromNitrogen` (`1.0` pre-plant, `1.2` side-dress, `1.6` top-dress; `src/farmbench/engine/crop-nutrients.ts`).
- Harvest reads that memory through `maltingBarleyHarvestSettlement` (`src/farmbench/engine/crop-completion-harvest.ts:1059-1068`), so the N rate and timing decide the grade: probe `HARVEST_CHAIN` shows no program → feed (factor 0.7); 0 lb/ac on 85 lb/ac soil → 10.05% malting; 80 lb/ac → 11.81% malting; 110 lb/ac top-dress → 13.92% feed.
- `get_field_status` publishes `projectedGrainProteinPct` from `field.proteinInputs` (`src/farmbench/tools/registry/observability.ts:779-803`).
- The harvest stand carries a per-season `qualityHistory` and `cumulativeQuality` that feed `maltingBarleyQuality`'s `cumulativeQuality >= 0.75` acceptance check (`crop-quality.ts:2114-2160`).

## What is broken or missing

- **Zoned fields never record the nitrogen program.** `applyFertilizerWorkOrder` writes `field.proteinInputs` only when `field.cropStand?.cropId === 'barley'` (`crop-operations.ts:621-622`), but zoned fields keep the stand on `field.zones[].cropStand` and leave `field.cropStand` undefined (probe `FIELD_SHAPE`: `zoneCount: 2, fieldCropStand: null`). `crop-zone-commit.ts:692-699` therefore builds `zoneProteinInputs` with `nitrogenRateLbAc: 0` from zone soil N only. On the shipped 2-zone farm the nitrogen rate and timing have no effect on protein.
- **The memory is not dated and is never cleared.** There is no writer that removes or resets `field.proteinInputs` at harvest, planting or year rollover (`rg proteinInputs` in `src/farmbench` shows only the apply writer, the harvest readers, the field-status reader and the state invariant). `crop-completion-harvest.ts:530` strips only `cropStand` from the field. A year-2 barley crop with no N application would reuse the year-1 program as its protein spec.
- **The memory is not observable on zoned fields.** `get_field_status` requires `field.cropStand?.cropId === 'barley'` (`observability.ts:782`), so `projectedGrainProteinPct` is `null` on the default farm (probe `FIELD_STATUS`), while `get_malting_n_guidance` rejects the `fieldId` that would let an agent read the correct soil supply (probe `N_GUIDANCE_ARG_REJECTED`).
- **No per-year quality memory crosses seasons.** `qualityHistory` is reset at planting (`crop-completion.ts:1645`); the only cross-season carrier is the undated `field.proteinInputs` above. `fieldHistory` records crop rotation, not nitrogen or protein.
- **With no recorded program the lot is forced feed.** `maltingBarleyHarvestSettlement` returns feed/0.7 when `proteinInputs` is absent even if the soil N alone would put protein in band (`crop-completion-harvest.ts:419-425`; probe `HARVEST_CHAIN no_program`), and the guidance never states that an N pass is mandatory.

## Evidence

- Source: `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` (line 621); `src/farmbench/engine/crop-zone-commit.ts` lines 689-708; `src/farmbench/engine/crop-completion-harvest.ts` lines 398-430; `src/farmbench/tools/registry/observability.ts` lines 779-803; `src/farmbench/engine/state/field-state.ts` line 212.
- Probe (seed 1): `harvestChain`, `fieldReads` in [probes/malting-probe.ts](probes/malting-probe.ts).

## Status

- Evidence class: `source-verified` and `runtime-probed`
- Outcome: **partially working** — the N→protein memory works on whole-field farms but is unreachable, invisible and undated on the default zoned farm.
