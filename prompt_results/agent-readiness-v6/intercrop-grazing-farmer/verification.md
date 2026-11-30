# Verification — Intercrop-grazing farmer

## Re-derivation performed

Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

Prompt: `prompts/scenario-prompts/60-intercrop-grazing-farmer.md`. Only the eight assigned `prompt_results/agent-readiness-v6/` folders were written; no source, test, config, `lat.md/`, prompt, or reference artifact was modified.

## Symbol-by-symbol re-check (current source, source-verified)

| Symbol / path | Re-check result |
|---|---|
| `tools/registry/intercropping.ts#intercroppingToolEntries` | plant/graze/terminate/status single-registered with aliases; terminate still work-order gated (C-60-1). |
| `engine/intercropping.ts#INTERCROP_PROFILES#intercropFactor#intercropAlerts#plantIntercrop#grazeCoverCrop#terminateIntercrop#coverTerminationReady` | Competition ends at implemented age; no caller can supply custom credit/forage; term credit mismatch (L-60-4). |
| `engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED#RESIDUAL_MIN_CM#checkRotation#grazePaddock#restPaddockGrowth#PARASITE_DECAY_PER_REST_DAY; engine/housing-grazing.ts#pastureGrowthKgHa` | 21-day rest/residual math live; regrowth ignores rain/N (M-60-2); handling economics unwired (L-60-3). |
| `engine/livestock-reserves.ts#reserveCoverageDays#allocateSequentialShares; engine/livestock-tick.ts#advanceHerdForTick` | Grazed feed/manure use persisted quantities. |
| `engine/soil.ts#coverCropNitrogenCredit; engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc; engine/crop-nutrients.ts#applyCropNutrientUptake` | Standard cover/rye paths distinct from companion termination (L-60-4). |
| `engine/observe-alerts.ts#fieldDecisionProjection#salesAlertEnablingTool; engine/observe-views.ts` | cover_ready alert with terminate_intercrop enabling tool live (M-60-1 resolved, residual L-60-1r). |

## Findings removed or marked resolved

- **M-60-1** (Medium): observe-alerts.ts#fieldDecisionProjection emits field:*:cover_ready with requires terminate_intercrop (:1408/:1412), salesAlertEnablingTool maps that id (:2346), and intercropAlerts is published via observe-views.ts. Core disclosure gap closed; residual is count-only status readout. **source-verified**

## Not re-probed

No fixed-seed public-dispatcher probe was executed (no operator authorization), so no dispatcher-success claim is made. No bun test or full check chain was run. Economic viability is not inferred from seed 1 or the generic reference year; the committed reference marks all three published seeds unprofitable (committed-artifact).

## Source drift since the prior deliverable

Re-read 2026-11-29. Changed since prior deliverable: engine/observe-alerts.ts (17:09) and engine/observe-views.ts (17:58) resolved M-60-1. engine/intercropping.ts, engine/grazing.ts, tools/registry/intercropping.ts and tools/registry-work-orders.ts were unchanged, so C-60-1, M-60-2, L-60-3 and L-60-4 still reproduce. The reference lens baseline is a committed-artifact, not this persona's measured margin.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual`, `src/farmbench/engine/soil.ts#runoffForField`; changed files `src/farmbench/engine/soil.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/crop-nutrients.ts`, `src/farmbench/tools/registry/intercropping.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
