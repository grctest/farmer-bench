# Stage 6 - Wiring

Question: inspect `crop-completion.ts` wiring; are the stone and rock helpers called at harvest, not just exported?

## Evidence chain

- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (`crop-completion.ts:1681-1788`) routes a completed `harvest_crop` effect to `applyHarvestCompletion` and forwards `rockTrapEngaged` (`crop-completion.ts:1776-1787`).
- `src/farmbench/engine/crop-completion-harvest.ts:693-698` calls `stoneBruiseDockagePct` + `stoneDockageSensitivityForCrop`; `:858-865` calls `rockIngestionOutcome`; `:868-874` calls `applyHarvestDowntime`; `:268-322` calls `stoneDamageProbability`.
- Live callers of `applyCropWorkOrderCompletion`:
  - `src/farmbench/engine/scheduler/index.ts:2614-2621` (normal scheduled completion) - passes no `rockTrapEngaged`.
  - `src/farmbench/engine/coop-system.ts:842-849` (co-op combine) - passes no `rockTrapEngaged`.
  - `src/farmbench/tools/registry/machinery/hire-contractor.ts:973-980` (contractor harvest) - passes no `rockTrapEngaged`.
  - Public re-export at `src/farmbench/public/engine-production.ts:4` and `public/engine.ts:287` (API surface, not a settlement caller).
- Every helper named in the prompt has a live caller: `stoneBruiseDockagePct` (harvest + observation), `rockIngestionOutcome` (harvest), `stoneDamageProbability` (harvest), `stoneQualityFactor` (inside `soilGradingQualityFactor`, harvest + observation), `initialStoneLoadForTexture` (scenario + land auction), `stoneCeilingByCrop` (work-order gate + observation), `stoneBruiseRiskPct` (observation).

## What works

The wiring is real: the helpers are called at harvest completion, not merely exported. The harvest path is one function, so the scheduled, co-op and contractor paths all share the same stone/rock settlement.

## What is broken or missing

- **`rockTrapEngaged` is a dead parameter.** It is threaded through `applyCropWorkOrderCompletion` and `applyHarvestCompletion` (`crop-completion-harvest.ts:368`) but no caller ever supplies it, and no engine writer sets `machine.rockTrap.engaged`. The trap branch in `rockIngestionOutcome` is unreachable in a normal run.
- `applyHarvestDowntime` is called with `order.machineId`, which is `'CONTRACTOR'` on contractor harvests, so the downtime leg silently no-ops there (see stage 5).
- The harvest explain block (`observe-views.ts#harvestExplainView`) reuses `soilGradingQualityFactor` but not the quantity-side `stoneDockage`, so the explain and settlement views disagree on total stone loss.

## Agent impact

The stone and rock mechanics are genuinely settled, but one documented mitigation input is decorative.

## Fix

- Either wire a trap writer (see stage 4) or delete `rockTrapEngaged` from the completion signatures and the `work-orders.ts` effect schema so the surface does not promise an input nothing produces.
- Add the quantity-side stone dock to `harvestExplainView` so it matches settlement.
