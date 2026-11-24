# Stage 6 — Value effects (v4)

## Intended behavior

`prompts/45` §3.6 requires a stable full-condition value basis for resale and repair quotes so fixing low-condition iron cannot compound NAV.

## Current state

**Works (MSH-01/MSH-04 FIXED).** `src/farmbench/engine/machinery.ts#fullConditionValueCents:234-236` is the stable basis; both `openRepairJob` (`src/farmbench/engine/shop.ts:251-264`) and `runScheduledMaintenance` (`src/farmbench/engine/machinery-system.ts:1114-1127`) price condition gain from it, matching `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts:174-178`). Probe: a 20-point gain on the seed-1 tractor quoted 216,000c against a 1,080,000c full basis — no +126,000c arbitrage.

**Broken/missing.** MSH-12 still-open: `src/farmbench/engine/events.ts:429` writes disaster-broken machines to `condition:0` without recomputing `resaleValueCents`, and `src/farmbench/engine/scoring.ts:364` sums raw `machine.resaleValueCents` into NAV — a broken machine keeps its pre-damage value until repaired. Source-verified, runtime NAV probe not re-probed.

## Fix

Recompute resale from `fullConditionValueCents` at the event condition-write, or score via `resaleValueAtCondition(machine.condition)`.

## Verdict

The repair/scheduled-service NAV mint is closed; disaster-damage stale resale is the remaining value-fidelity gap.
