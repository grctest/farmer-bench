# Verification — Compaction and trafficability farmer

## Re-derivation performed

Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

Prompt: `prompts/scenario-prompts/59-compaction-trafficability-farmer.md`. Only the eight assigned `prompt_results/agent-readiness-v6/` folders were written; no source, test, config, `lat.md/`, prompt, or reference artifact was modified.

## Symbol-by-symbol re-check (current source, source-verified)

| Symbol / path | Re-check result |
|---|---|
| `tools/registry/field-work.ts#fieldWorkToolEntries; tools/registry/scheduler.ts#schedulerToolEntries; tools/registry/infrastructure.ts; tools/registry/water-operations.ts#waterOpsToolEntries; tools/registry/work-windows.ts#workWindowToolEntries` | Exact phases/aliases and Night-blocked mutations live; enable-only window tool (CT-04). |
| `engine/soil.ts#isTrafficable#soilTrafficabilityReason#fieldCapacityMmForTexture#wiltingPointMmForTexture#infiltrationCapacityMm#hydraulicConductivityMmPerHour` | Dynamic WFPS and frozen-ground thresholds live. |
| `engine/tile-drainage.ts#installTile#dailyTileDrainageMm#drainageTrafficabilityGain#tileBlowoutProbability#applyTileBlowout#repairTileBlowout#effectiveDrainageCoefficientMmPerDay` | Live Night/field callers; blowout notice live (CT-03 resolved). |
| `engine/tillage-policy.ts#TILLAGE_POLICIES#tillagePolicyFor; engine/crop-operations.ts#applyFieldOperationCompletion; engine/scheduler/index.ts#runScheduler` | Fuel/wear and residue/compaction effects settle once. |
| `engine/soil-grading.ts#compactionUplift#compactionYieldFactor#soilGradingQualityFactor; engine/crop-completion.ts` | Compaction is a state increment and yield drag, not a price. |
| `engine/work-windows.ts#workWindowForDay#advanceWorkWindowNight#assessWorkWindow#workWindowAlerts#workWindowGate; engine/labor-system.ts#createLaborSystem` | Owner-only Night caller live; no public disable (CT-04). |

## Findings removed or marked resolved

- **CT-03** (Low): agronomy-field-weather.ts:154 calls applyTileBlowout and emits NOTICE-TILE-BLOWOUT with field/year/day at :156; repairTileBlowout lives in tile-drainage.ts. **source-verified**

## Not re-probed

No fixed-seed public-dispatcher probe was executed (no operator authorization), so no dispatcher-success claim is made. No bun test or full check chain was run. Economic viability is not inferred from seed 1 or the generic reference year; the committed reference marks all three published seeds unprofitable (committed-artifact).

## Source drift since the prior deliverable

Re-read 2026-11-29. Changed since prior deliverable: engine/soil.ts (18:51), engine/tile-drainage.ts (18:51), engine/work-windows.ts (18:50), engine/labor-system.ts (15:41), engine/scheduler/index.ts (17:44), tools/registry/field-work.ts (19:05). Uniform-gate and override-bound gaps remain; blowout notice stays resolved.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`, `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`, `src/farmbench/engine/soil.ts#runoffForField`; changed files `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/tile-drainage.ts`, `src/farmbench/engine/scheduler/index.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
