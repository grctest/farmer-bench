# Verification — domestic well

## Frame

Seed **7**, ruleset `standard`, default opening (irrigable field, cash, no right), horizon 365 days / 1460 ticks. Source-only: no `bun test`, check chain, dispatcher probe or live provider. Runtime **not re-probed**; economics **not verifiable**.

## Evidence classes

| Class | Instances |
|---|---|
| source-verified | All stage matrices, findings, symbol citations |
| committed-artifact | `lat.md/land-water.md`, `lat.md/catalog-domains.md` (context only) |
| runtime-probed | None |
| historical | Prompt's "no production caller" claims — used only for now-fixed list |

## Source symbols read

`catalog/data/water/water.json`, `catalog/water.ts` (`loadWaterCatalog`, `parseWaterCatalog`, `waterSourceById`, `waterSourceReliableFlowLpm`, `waterSourceDroughtAvailability`, `waterSourceCostCents`, `selectWaterSource`), `engine/water-rights.ts` (`permitId`/`wellId`, `acquireWaterRight`, `wellCapacityMm`, `checkIrrigationFeasibility`, `irrigationVolumeLitres`, `irrigationEnergyCostCents`, `irrigationStageWeight`, `frostPlantingGate`, `frostProtectionOutcome`, `winterisationStatus`, `applyWinteriseCompletion`, `burstPipeOutcome`, `pipeBurstIrrigationGate`, `fieldWaterSetbackCheck`, `fieldWaterBudgetView`, `applyIrrigateCompletion`), `engine/water-operations.ts#advanceWaterOpsNight`, `engine/tile-drainage.ts`, `engine/variable-irrigation.ts`, `engine/sensor-irrigation.ts`, `tools/registry/water.ts`, `tools/registry/water-operations.ts`, `tools/registry/infrastructure.ts`, `engine/labor-system.ts:699`, `engine/scoring.ts`, `engine/state/invariants-*.ts`.

## Gap re-verification summary

| Prompt-claimed gap | Current source | Disposition |
|---|---|---|
| `fieldWaterBudgetView` no caller | live at `observability.ts:566` | **resolved** |
| `frostGuardActiveOn` no caller | live in water operations | **resolved** |
| Burst gate in feasibility | only at completion | **open WA-01** |
| Status discloses winterisation/burst | primary tool omits them | **open WA-02** |
| Tariff live | locked at purchase | **open WA-03** |

No source, test, config, `lat.md`, prompt or reference artifact was modified.
