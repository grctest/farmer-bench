# Stage 2 — Site and soil: best and worst ground

**Verdict: Partially functional.** Soil class, pH, trafficability, compaction, stone, drainage, rotation and microclimate factors are read by the crop path and shown before commitment. The `stubble_crop`/`straw_yielding` catalog flags do not drive those branches; the mulch bonus is keyed on a separate constant. No runtime probe.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Soil class yield multiplier | `engine/crop-completion.ts:577-582` via `yieldPotential` (`engine/yield.ts`) | source-verified | Effective |
| `phQualityFactor` | `engine/soil.ts`; consumed in agronomy quality path | source-verified | Effective/Observable |
| `isTrafficable`, `soilTrafficabilityReason` | `engine/soil.ts`; published `get_field_status:253,269` | source-verified | Reachable/Observable |
| Compaction/stone penalty | field `compaction`, `stoneLoad` in `get_field_status:270-271`; stone dock in `crop-completion.ts:1003-1010,1159` | source-verified | Effective |
| Frost/hail/field rain variation | `fieldWeather`, `hailSwathForDay`, `cellWeatherInputs` (`lat.md/weather.md:19-23`); `get_field_status:273-302` | source-verified | Effective/Observable |
| Rotation interval / `rotationPathogenPressure` | `crop-quality.ts:543-589`; consumed `:359`; interval from `ROTATION_INTERVAL_YEARS` | source-verified | Effective |
| soybean/alfalfa/cover credit | `legumeNCreditForCrop` (`crop-zones.ts`), `coverCropNitrogenCredit` (`soil.ts`), `ALFALFA_NITROGEN_CREDIT_BANDS` | source-verified | Effective |
| mulch bonus for stubble | `MULCH_BONUS_CROPS` (`timing-curves.ts:824-834`) consumed `crop-completion.ts:566-573`; **not** the catalog flag | source-verified | Partial (B-06) |
| Prior-cereal Fusarium pressure | `rotationPathogenPressure` feeds `refinedRotationQualityFactor` (`crop-quality.ts:359`) → managementQuality/quality | source-verified | Effective |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (`tools/registry/observability.ts:182-190`; `field_ids[]`, `include_zones`, `cursor`, `limit`) is the pre-commit site read; `get_soil_report`, `get_climate`, `get_zone_detail` (`:378+`) supply texture/history/zone detail. `plant_field`/work-order tools accept `fieldId`, `cropId`.
- **Registration/availability predicate.** All observe tools `phase: '*'` with no state predicate (`registry.ts:498-517`); field work tools are `field_work` domain with capacity binding at activation, not a hidden soil prerequisite.
- **Handler.** `get_field_status.invoke` projects each field's `soil`, `soilClass`, `drainage`, `waterFilledPoreSpace`, `trafficabilityReason`, `stoneLoad`, `compaction`, `fieldHistory`, rain/crust/hail/frost telemetry (`:250-357`); `establishmentBlockFor` adds establishment factors (`:342-347`).
- **Engine mutation.** Soil is mutated by `updateSoilWithFlux`/`applyNutrients`/`applyLime` (`soil.ts`) and by work-order completion in `crop-operations.ts#applyFieldOperationCompletion` (residue/compaction/tillage-policy effects). `rotationPathogenPressure` changes `managementQuality`/`cumulativeQuality`, not soil state directly.
- **Scheduler/Night caller.** `runNightDomainPasses`/agronomy tick advances soil flux, `advanceStoredCropQuality` at night (`agronomy.ts:1363-1366`); `runTick` runs agronomy in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-45`).
- **Persisted state + invariants.** `FieldState` soil, `fieldHistory`, `compaction`, `stoneLoad`, `lastMulchDay`/`lastTillageDay` persist; `assertStateInvariants` checks soil and crop-stand quality ledger (`invariants.ts:11`); `invariants-foundation.ts` bounds field seams.
- **Observation/alert.** `soilTrafficabilityReason` explains a blocked field; `get_field_status` shows all decision-critical soil facts before commitment; `get_profit_levers` names enabling tools.
- **Ledger/NAV settlement.** `environmentalQualityBreakdown` prices soil N/P/K/compaction/stone into NAV (`scoring.ts#environmentalQualityBreakdown`); mulch bonus enters `establishmentBonusPct` → plant population/yield value (`crop-completion.ts:570-574`), not a direct ledger line.
- **Exact source symbols.** `soil.ts#isTrafficable`, `#soilTrafficabilityReason`, `#phQualityFactor`, `#fieldCapacityMmForTexture`, `#dailyDenitrificationLossKgHa:841`; `crop-quality.ts#rotationPathogenPressure:567`, `#refinedRotationQualityFactor`; `timing-curves.ts#MULCH_BONUS_CROPS:825`; `crop-completion.ts:566-582`.
- **Evidence class.** `source-verified`. `runtime-probed`: none.

## Gap carried forward

B-06: `stubble_crop`/`straw_yielding` flags are catalog strings; the mulch/straw mechanics exist through independent constants and generic residue state, so the advertised flag-driven branch is not an implemented loop. Fix and scenarios in [findings-and-fixes.md](findings-and-fixes.md#B-06).
