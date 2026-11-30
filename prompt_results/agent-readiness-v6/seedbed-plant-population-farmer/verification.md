# Verification — Seedbed and plant-population farmer

## Re-derivation performed

Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

Prompt: `prompts/scenario-prompts/57-seedbed-plant-population-farmer.md`. Only the eight assigned `prompt_results/agent-readiness-v6/` folders were written; no source, test, config, `lat.md/`, prompt, or reference artifact was modified.

## Symbol-by-symbol re-check (current source, source-verified)

| Symbol / path | Re-check result |
|---|---|
| `catalog/seed-populations.ts#seedRateSeedsPerAcre; engine/crop-interventions.ts#plantingSeedbedFactor#downForceEstablishmentFactor` | Seed-rate catalog and establishment factors consume depth/population/downforce/saturation. |
| `tools/registry-work-order-planting.ts#createPlantingWorkOrder; engine/crop-completion.ts#applyCropWorkOrderCompletion; engine/phenology.ts#createCropStand` | Proposed/queued/active binding, seed debit at completion, stand creation live; no target persistence (SP-01). |
| `engine/crop-zones.ts#bindRunnableCropWorkOrder; engine/scheduler/index.ts#runScheduler` | Zone fanout and resume paths live; no parity invariant (SP-04). |
| `engine/timing-curves.ts#crustingEmergenceLossFraction#frostKillFactor#replantTriggered; engine/agronomy.ts#createAgronomySystem` | Live Night stand-loss effects; deprecated loam wrapper annotated (SP-03 resolved). |
| `engine/crop-valuation.ts#growingCropValueCents; engine/soil.ts#isTrafficable#soilTrafficabilityReason; engine/scheduler/index.ts` | Traffic gate and stand value live; queued orders are not valued as completed stands. |

## Findings removed or marked resolved

- **SP-03** (Low): crustingStandFactor still uses 'loam' but is explicitly marked deprecated with new work directed to crustingEmergenceLossFraction; live callers pass actual texture. **source-verified**

## Not re-probed

No fixed-seed public-dispatcher probe was executed (no operator authorization), so no dispatcher-success claim is made. No bun test or full check chain was run. Economic viability is not inferred from seed 1 or the generic reference year; the committed reference marks all three published seeds unprofitable (committed-artifact).

## Source drift since the prior deliverable

Re-read 2026-11-29. Changed since prior deliverable: tools/registry-work-order-planting.ts (18:58), tools/registry/field-work.ts (19:05), engine/crop-completion.ts (17:54), engine/soil.ts (18:51), engine/scheduler/index.ts (17:44), engine/observe.ts (17:21), engine/state/invariants.ts (15:20). Warnings-only plate/meter handling and absent target persistence remain; SP-03 stays resolved.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/soil.ts#coverFractionForField`; changed files `src/farmbench/engine/phenology.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/tools/registry-work-order-planting.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
