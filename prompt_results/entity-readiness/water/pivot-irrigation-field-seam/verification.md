# Verification record — Pivot by water-right by field seam

Re-audited 2026-11-28 at HEAD `b170effb` (prior pack: `b22a8a34`). All claims are `source-verified` direct reads unless labelled otherwise.

## Docs read

`lat.md/plan-prompts.md#Land and water entities`, `lat.md/land-water.md#Water rights` / `#Irrigation timing`, `lat.md/precision-agronomy.md#Variable rate`, `lat.md/entity-readiness-implementation.md#Workers, land and water Medium/Low follow-up`, plus the current implementation-map docs (`agent-readiness`, `remediation-state`, `code-quality-improvements`, `tool-catalog`, `tool-plumbing`, `tools`, `navigation`) and root `README.md`/`CHANGELOG.md`. Excluded: tests, cache, `plans/`, `deferred/`.

## Source reads and caller sweeps

| Symbol | Location | Result |
|---|---|---|
| `servicePivot` | `water-operations.ts`; `tools/registry/water-operations.ts:129` | live via `manage_water_ops`; PIVOT_SERVICE_GAIN 8, cost 6,000¢ |
| `pivotUniformityFactor` | `water-rights.ts:601-619` | ≥85%→1, else max(0.5,0.55+pct/200) |
| `walkPivotInspection` | `water-rights.ts:622-640` | consumed at `:1185` |
| `checkIrrigationFeasibility` | `water-rights.ts:360-490` | specific rejection codes, state-derived clock |
| `applyIrrigateCompletion` | `water-rights.ts:1077-1216` | sole writer; unresolved-right silent exit at `:1117` (SF-01) |
| `fieldWaterBudgetView` | `water-rights.ts:1417-1477`; `observability.ts:566` | live read-only reader (SF-03) |
| `settleVariableIrrigation` | `variable-irrigation.ts`; `water-rights.ts:1200` | live at settlement |
| `setVariableIrrigation` | `tools/registry/crop-animal-expansion.ts:266`; `imagery.ts:308` | live writer |
| `fieldWaterSetbackCheck` | `water-rights.ts:1035-1071`, `:1186-1199` | live but distances unseeded (SF-02) |

## Trace chain

`TOOL_REGISTRY` (`manage_water_ops` → `inspect_pivot`/`schedule_irrigation`/`set_variable_irrigation`) → `invokeTool` → `servicePivot`/`setVariableIrrigation` handlers → `applyIrrigateCompletion` → feasibility → setback/uniformity/stage factors → zone settlement → soil water + energy ledger → `buildObservation` → `assertStateInvariants`.

## Evidence classes / not probed

`source-verified` for every symbol above; `committed-artifact` for root baseline and prompt history; `historical` for prior finding IDs and the stale 'no live caller' premise; **`runtime-probed`: none**. No dispatcher run, `bun test`, check chain or model provider. Source arithmetic cannot establish dispatcher success or per-seam profitability.

## Renewal verification

Renewal date 2026-11-30. Verified by direct `grep`/read of current `src/farmbench/**` for the exact symbols cited in the prompt "Current implementation notes (post-remediation)" and in the stage renewal paragraphs; the `lat.md/` implementation map was used only for orientation. No live model provider, dispatcher probe, `bun test`, check chain or full test suite was run, so nothing here is runtime-probed. Prior artifacts remain labelled committed-artifact/historical.

Exact source reads used (direct `src/farmbench/**` reads, this renewal): `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`, `water-rights.ts#checkIrrigationFeasibility / #pipeBurstIrrigationGate`, `community.ts#waterSetbackGate`.
