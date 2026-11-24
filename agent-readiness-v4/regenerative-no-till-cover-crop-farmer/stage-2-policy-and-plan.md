# Stage 2 — Policy and plan (v4)

## Intended behavior

`prompts/22-regenerative-no-till-cover-crop-farmer.md` §3.2 asks for `set_tillage_system`, `record_crop_plan` and `cropPlanBudget`, and specifically whether a field's `tillageSystem` is read by operation handlers.

## Current state

**Works (source-verified, runtime not re-probed).** `set_tillage_system` writes a real field record (`src/farmbench/tools/registry/field-work.ts:1198-1212`). `tillagePolicyFor` (`src/farmbench/engine/tillage-policy.ts:68-71`) is consumed by agronomy for erosion (`src/farmbench/engine/agronomy.ts:703-714`) and by the scheduler for the 0.05 no-till fuel multiplier (`src/farmbench/engine/scheduler/index.ts:1486`); per-tick residue/compaction settlement lands without a till pass (`tillage-policy.ts:92-116`). Farm-plan amendments re-baseline with `supersedes` (`src/farmbench/engine/farm-plan.ts:142,213`).

**Broken/missing.** RN-7: the till conflict remains a tool-layer, `no_till`-only check with no `reason` (`src/farmbench/tools/registry-work-orders.ts:191-196`) and no engine recheck (`src/farmbench/engine/crop-operations.ts:1103`). RNV-3: the `set_tillage_system` description still says benefits arrive "on later till passes" (`field-work.ts:1198`). RN-9: `cropPlanBudget` is still `assumptionOnly` arithmetic (`src/farmbench/engine/crop-plan.ts:50-52,109-114`).

## Fix

Policy-driven, reason-bearing predicate covering `no_till` and `strip_till`, mirrored in `applyFieldOperationCompletion`; reword the tool description; price or clearly relabel the budget. Exact fixes in `findings-and-fixes.md`.

## Verdict

The policy is a real, handler-read field record; the refusal contract and plan economics remain incomplete.
