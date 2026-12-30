# Gate 4 — Propagating

**Verdict:** Partially functional (source-verified). Soil/compaction/seedbank,
rotation pathogen pressure, shared bins and the shared corn header all propagate through
live callers. Sorghum has no pest profile, so disease pressure cannot spread to a
neighbour or a following crop (F-04); off-farm spread of lots is explicitly out of scope.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `plant_field` (successor crop), `harvest_field`, `manage_storage`, `fertilise_field`, `spray_field`, `get_soil_report` |
| Registration / availability | `TOOL_REGISTRY`; soil/rotation tools phase `*` |
| Handler | `applyCropWorkOrderCompletion`, `applyHarvestCompletion`, `manage_storage`, `registry/field-work.ts` |
| Engine mutation | `rotationPathogenPressure` (`crop-quality.ts:1820`), `ROTATION_PATHOGEN_HOST_GROUPS` (sorghum shares `sorghum_small_grain` with wheat/barley/oats/rye), `rotationWeedPressure`, `advanceWeedSeedbank` (`soil.ts:1263`), `compactionUplift` (`soil-grading.ts:97`), `dailyDenitrificationLossKgHa` (`soil.ts:911`), `binMixingSpoilageShare` (`storage-logistics.ts:1380`), `binSpoilageLossBu` (`:1408`), `headerMismatchOutcome` (`harvest.ts:460`), `effectHeaderMismatch` (`:489`) |
| Scheduler / Night caller | `agronomy.ts` — `weedSeedbank`, compaction decay (`compaction * 0.999` on non-saturated Night), denitrification; Night `market-system.ts` mixed-bin spoilage; `crossFieldResistanceUplift` (`application-constraints.ts`) |
| Persisted state | `field.weedSeedbank`, `field.compaction`, `field.soil`, `field.fieldHistory`, `state.inventory` lots sharing `storageStructureId`/`originStructureId`, machine attachments/condition |
| Observation / alert | `get_soil_report`, `get_field_status`, `get_replant_advice`, `crop:water_stress`, rotation warnings (`rotation_interval_short:*` in work-order planning), `weed`/compaction alerts |
| Recovery action | tillage/deep rip, `spray_field`, `manage_storage` separation, header change via `configure_machine` |
| Buyer/disposal gate | `settledLotPriceCents`; shared bin `binGradeAfterMixing`; `binMixingSpoilageShare` |
| Ledger/NAV | `postLedgerEntry`; `computeNav`; NAV marks degraded lots once |
| Symbols | `rotationPathogenPressure` (`crop-quality.ts:1820`), `ROTATION_PATHOGEN_HOST_GROUPS` (`:1742`), `rotationWeedPressure` (`:1850`), `headerMismatchOutcome` (`harvest.ts:460`), `binMixingSpoilageShare` (`storage-logistics.ts:1380`) |
| Evidence class | source-verified; no runtime probe |

## Propagation paths that are live

1. **Following crop / rotation:** a prior sorghum or small-grain season raises
   `rotationPathogenPressure` for the next sorghum (`sorghum_small_grain` host group) and
   feeds `refinedRotationQualityFactor` (clamped 0.72–1.05).
2. **Seedbank and compaction:** `advanceWeedSeedbank` and `compactionUplift` persist and
   feed `soilMemoryYieldFactor` / `soilGradingQualityFactor`; deep compaction carries.
3. **Shared bin:** lots sharing a structure with moisture spread `>0` spoil together
   (`binMixingSpoilageShare`, `binGradeAfterMixing`).
4. **Shared combine header:** the catalog corn header has `crop_scope` including
   `sorghum`; a mismatched header is refused at order creation (`headerMismatchAtOrder`)
   and would price 18 % loss + 5 % dock if reached.
5. **Cross-field resistance:** a shared uncleaned sprayer carries resistance to the next
   field (`crossFieldResistanceUplift`).
6. **Off-farm:** explicitly out of scope (`OFF_FARM_SPREAD_SCOPE`).

## Propagation gap

Sorghum has no `PEST_PROFILES` row, and `cropWeatherStress` returns
`infectionPressure = 0` whenever no disease profile matches the crop. There is therefore
no disease pressure to spread from a sorghum field to neighbours or to a following crop
(F-04).
