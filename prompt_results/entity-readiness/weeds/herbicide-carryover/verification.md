# Verification record — Herbicide carryover

Re-audited 2026-11-28 at HEAD `b170effb` (prior pack: `b22a8a34`). Claims `source-verified` unless labelled.

## Docs read

`lat.md/crops.md#Soil`, `lat.md/compliance-trade.md`, `lat.md/precision-agronomy.md#Pest pressure`, `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, current-map docs and root `README.md`/`CHANGELOG.md`. Excluded tests/cache/plans/deferred.

## Source reads and caller sweeps

| Symbol | Location | Result |
|---|---|---|
| `decayHerbicideCarryover` | `soil.ts:1210-1225`; `agronomy.ts:968` | live Night writer; `min(0.5, 0.02+OM×0.006)`, `current×(1−daily)^days` |
| carryover settlement | `crop-completion.ts:704`; `yield.ts:362` | graded planting-fitness/yield factors (WD-01) |
| `plantBackMet` | `application-constraints.ts:259`, `:434`, `:1369` | label-based interval only; no residue-derived refusal |
| `spray_plant_back` | `compliance.ts:732,757`; `crop-operations.ts:641-649` | label violation recorded (refinement of WD-01) |
| `HERBICIDE_CARRYOVER_HIGH` | `observability.ts` | alert with `enablingTool: get_crop_guide` |
| `projectResistanceTrajectory` | `pests.ts:815`; `agronomy.ts:332` | live settlement seed (WD-02) |
| `WEED_TOOL_ECONOMICS` | `application-constraints.ts:1428-1451` | engine constants (WD-04) |

## Trace chain

`TOOL_REGISTRY` (spray/plant work orders) → `runTick` → `agronomy.ts` Night (`decayHerbicideCarryover`, `fieldMoaResistance`) → `crop-completion.ts` / `yield.ts` settlement → `buildObservation` alerts → `postLedgerEntry` → invariants.

## Evidence classes / not probed

`source-verified` for symbols above; `committed-artifact` for root baseline/prior packs; `historical` for stale advisory premises; **`runtime-probed`: none**. No dispatcher run, `bun test`, check chain or model provider.
