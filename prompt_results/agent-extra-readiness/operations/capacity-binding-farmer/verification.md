# Verification

How this audit was produced, what was checked, and what was not.

## Scope and setup

- Prompt: `prompts/extra-prompts/operations/04-capacity-binding-farmer.md`.
- Target: `prompt_results/agent-extra-readiness/operations/capacity-binding-farmer/`.
- Declared setup: seed `1`, ruleset `realism_v1`, standard diversified opening, 365-day horizon.

## Method

- Read the permitted design docs (all non-test `lat.md` docs plus `README.md`), with emphasis on `lat.md/scheduler.md#Capacity` and `lat.md/tool-domains.md#Work-order tools`.
- Traced the binding loop through source: `engine/scheduler/capacity.ts` (resource derivation, `phaseCapacity`, crew slots, truck helpers), `engine/scheduler/index.ts` (`runScheduler` dispatch, queued dispatch, active/resume slots, seed settlement, pause/cancel policies), `engine/scheduler/work-orders.ts` (creation, transitions, bindings), `tools/registry-work-orders.ts` (creation and activation core), `tools/registry-work-order-planting.ts` (seed gates, consumption, expense posting, settlement flags), `tools/registry-work-order-activation.ts` (activation gate), `tools/registry-work-order-zones.ts` (runnable binding), `tools/registry/scheduler.ts` (capacity and order tools), `engine/input-market.ts` (`requireSeedInventoryForPlantOrder`, `consumeSeedInventoryForPlantOrder`, shortage alerts), `engine/machine-capability.ts`, `runner/dispatcher.ts` (session capacity), `engine/observe.ts`/`observe-views.ts`, `engine/state/invariants.ts`, `persistence/run-store.ts`.
- Checked live callers of every named helper with source greps (`capacityResourcesForState`, `phaseCapacity`, `maybeActivateCropWorkOrder`, `createPlantingWorkOrder`, `boundTruckSlots`, `consumeSeedInventoryForPlantOrder`).

## What was NOT done (and why)

- **No runtime probes** (no fixed-seed dispatcher probe), per the batch rules; behavior is source-derived and marked not re-probed.
- **No test suite or check chain** was run.
- **No edits** to source, tests, catalogs, configuration or `lat.md/`; only this target folder was written.

## Environment

- The workspace mount was fully readable; no EIO errors were encountered on any path used here.

## Confirmation summary

| Guarantee | Status |
| --- | --- |
| Capacity visible before ordering | Verified in source (with `FB-04-01` caveat) |
| `capacityResourcesForState` reflects real state | Verified in source |
| `phaseCapacity` is applied by dispatch | Verified in source (hours model caveat `FB-04-03`) |
| `createPlantingWorkOrder` is seed-neutral | Verified in source |
| Activation requires a bound slot | Verified in source (machine/operator; truck gap `FB-04-02`) |
| QUEUED order holds place without seed | Verified in source |
| Bound order spends seed exactly once | Verified in source (persisted id guard + `seedSettled`) |
| Seed is not spent before a slot exists | **Holds** - suspected seam refuted |
| Cancelled bound order recovers seed | **No** - `FB-04-04` |
| Per-attempt binding/settlement evidence | Missing (stage 8) |

## Limits

Source reading cannot prove runtime behavior. The slot arithmetic (bound counts vs fleet counts) was derived from `runScheduler` and `activateOperationWorkOrder`; a fixed-seed dispatcher probe would be the next step if the batch rules allowed one. The seed exactly-once claim rests on three independent guards, of which only the persisted work-order id guard is durable across replays.
