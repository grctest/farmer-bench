# Path 2 — Sprayer changeover and cleanout

**Verdict: Unguarded (changeover gate dead on the live path); Partial (cleanout itself works).**

## Design intent

`lat.md/compliance-trade.md#Sprayer hygiene and changeover` says `changeoverReason` returns `UNCLEANED_CHANGEOVER` for an incompatible load "which the spray work-order gate ... enforces unless the agent accepts the risk with an override", and `cleanSprayer` charges labour/water/disposal.

## What the code actually does

- `src/farmbench/engine/sprayer-hygiene.ts:17` `PRODUCT_MODE`, `:220` `changeoverReason`, `:278` `cleanSprayer`, `:240` `recordContamination`, `:447` `storageEfficacyFactor`.
- The gate itself is real: `src/farmbench/tools/registry-work-orders.ts:899-912` calls `changeoverReason` and refuses with code `changeover` unless `uncleanOverride === true`; the flag is carried into `effectData` at `:1114`.
- **Defect:** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder:785-793` calls `recordSprayResidue(state, order.machineId, ...)`, but `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder:1029-1040` sets `machineId: null` when the order completes, and completion runs before settlement (`src/farmbench/engine/crop-completion.ts:1116`). `recordSprayResidue` (`sprayer-hygiene.ts:196-217`) therefore finds no registered machine and writes no residue. `changeoverReason` sees `residueMode === undefined` and returns `undefined`.
- `cleanSprayer` now omits residue fields via destructuring (`sprayer-hygiene.ts:295-306`) instead of assigning `undefined`, so the post-call `snapshot()` no longer throws. It charges `CLEANOUT_COST_CENTS = 4,000` (`:38`).

## Measured outcomes (seed 1)

- `probe-mechanics.ts`: after 8 completed sprays on registered `sprayer_pull_60ft`, `manage_sprayer status` reported `residueProductId: null`; an incompatible `insecticide-generic` spray returned **`OK`**, not `UNCLEANED_CHANGEOVER`. `probe-changeover.ts` reproduced this and showed `WO-001` at `status=complete, machineId=null`.
- `probe-overrides.ts`: seeding residue with the engine helper made the gate fire correctly — incompatible spray → `UNCLEANED_CHANGEOVER`, same-mode → `OK`, `uncleanOverride:true` → `OK` (queued). So the gate logic is sound; only its live state write is broken.
- `probe-contamination-rei.ts`: a **completed** override spray recorded `contaminationByField["F-001"] = 0.0856` (factor 0.0856, cap 0.2 at `sprayer-hygiene.ts:44`). The override is therefore the only way contamination currently bites.
- `probe-changeover.ts`: `manage_sprayer clean` → `OK`, `costCents: 4000`, `lastCleanoutDay: 4`, and all subsequent tool calls succeeded (v2 crash not reproducible).

## Cross-relevance

- `agent-readiness-v2/identity-preserved-contract-grain-farmer/findings-and-fixes.md` **F-01** records the `manage_sprayer clean` snapshot crash — now **stale/fixed** in this tree.
- `testing-readiness/noncompliant-corner-cutter-farmer/findings-and-fixes.md` **NC-2** already records this exact dead-changeover defect; this audit independently reproduces it from the treadmill lens.
- `agent-readiness-v2/crops-only-farmer/stage-4-tending.md` treats spray work orders as functional but does not cover hygiene residue.

## Fix direction (prose only)

Persist the sprayer id on `effectData` at work-order creation (`registry-work-orders.ts:1100-1117`) and have `applySprayWorkOrder` pass that preserved id to `recordSprayResidue` instead of the nulled `order.machineId`; also call `recordContamination` from the genuine unclean changeover (not only the override flag). Add a dispatcher regression asserting a completed spray leaves `residueProductId` set and the next incompatible spray returns `UNCLEANED_CHANGEOVER` unless overridden. Do not weaken the block or the 0.2 contamination cap.
