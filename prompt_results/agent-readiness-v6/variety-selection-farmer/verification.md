# Verification — Variety-selection farmer

## Re-derivation performed

Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

Prompt: `prompts/scenario-prompts/56-variety-selection-farmer.md`. Only the eight assigned `prompt_results/agent-readiness-v6/` folders were written; no source, test, config, `lat.md/`, prompt, or reference artifact was modified.

## Symbol-by-symbol re-check (current source, source-verified)

| Symbol / path | Re-check result |
|---|---|
| `tools/registry/observe.ts#get_variety_ranking; engine/varieties.ts#rankVarieties#rankVarietiesCanonical` | Ranking input surface unchanged: crop/GDD/frost only (VS-01). |
| `engine/input-market.ts#placeInputOrder#seedOrderDepositCents#supplierOrderFill; engine/input-market.ts#SUPPLIER_PRICE_SHOCK_PROBABILITY#SUPPLIER_STRIKE_PROBABILITY#INPUT_STOCK_CAPS` | Deposit/refill/shock/caps live; seedUnits safe-integer checked at order (VS-03 residual). |
| `catalog/varieties.ts#seedProductIdForVariety#varietyIdFromSeedProductId#varietyOrderAvailability#varietySeedCostCentsPerAcre` | Catalog/engine variety union and crop compatibility live. |
| `tools/registry-work-order-planting.ts#createPlantingWorkOrder; engine/crop-completion.ts#applyCropWorkOrderCompletion` | No auto-bind fallback for planting (VS-02); seed charged at completion and variety effect persists. |
| `engine/specialty-contracts.ts#refugeComplianceMet#REFUGE_REQUIRED_PCT#cleanoutHoursRequired#stewardshipAudit#seedSkuGateMet; engine/input-market.ts#refugeOrderGate` | Refuge gate hardened to persisted seam but not stand-derived (VS-04). |
| `engine/soil-grading.ts#soilClassYieldMultiplier#compactionUplift#compactionYieldFactor#limeStalenessYieldFactor#stoneDamageProbability; engine/yield.ts#yieldPotential#soilMemoryYieldFactor` | Soil effects live; class ceiling separate from pH sufficiency. |

## Findings removed or marked resolved

- None carried into the open set from the prior folder.

## Not re-probed

No fixed-seed public-dispatcher probe was executed (no operator authorization), so no dispatcher-success claim is made. No bun test or full check chain was run. Economic viability is not inferred from seed 1 or the generic reference year; the committed reference marks all three published seeds unprofitable (committed-artifact).

## Source drift since the prior deliverable

Re-read 2026-11-29. Changed since prior deliverable: engine/varieties.ts (15:41), engine/input-market.ts (18:23), tools/registry/inputs.ts (15:42), tools/registry-work-order-planting.ts (18:58), engine/crop-completion.ts (17:54), tools/registry/observe.ts (15:19), catalog/data/varieties/varieties.json (15:39). The refuge gate was hardened (void attested) but no planted-stand evidence added, so VS-04 remains open reframed; VS-01/02/03 still reproduce.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: none map directly to variety ranking; re-verified canonical symbols are `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` and `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`; changed files `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/tools/registry-work-order-planting.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
