# Stage 5 — Downtime

The agent needs the rock-ingestion downtime to consume field-work days and block work orders. **Broken:** a new helper writes `readyTick` to the machine, but every capacity and activation gate ignores that field, so the 2-day loss is stored and never enforced.

## What works

- `applyHarvestDowntime` (`src/farmbench/engine/harvest.ts:304-321`) computes `readyTickAfterDays(currentTick, downtimeDays)` and sets `machine.readyTick = max(existing, readyTick)`; it is called from `crop-completion.ts:977-982` with `rockOutcome.downtimeDays`.
- The value is visible to the agent through `get_machinery_status`, which reports `readyTick` (`src/farmbench/tools/registry/machinery.ts:256`), and it is echoed as `rockIngestionDowntimeDays` in the harvest report (`crop-completion.ts:1157-1159`). [[lat.md/tool-catalog#Machinery and labor]]

## What is broken or missing for an AI agent

- **F-01:** availability gates check `outOfService` and `machineGrounded` only: `src/farmbench/tools/registry-work-order-activation.ts:113-118`, `src/farmbench/engine/scheduler/capacity.ts:63-64,89-90`, `src/farmbench/engine/scheduler/index.ts:995,1052-1053`. `machineGrounded` (`src/farmbench/engine/machinery.ts:382-384`) tests only `condition < GROUNDED_CONDITION`. None consults `readyTick`.
- `completeReadyRepairs` (`src/farmbench/engine/machinery-system.ts:492-510`) clears `readyTick` only when `outOfService === true`; since the rock path never sets that flag, the stale `readyTick` is never cleared either.
- No work order is blocked and no field-work day is consumed, so "protecting the machine from rock" has no capacity payoff.

## How to fix

1. Set `outOfService: true` alongside `readyTick` in `applyHarvestDowntime`, so the existing `completeReadyRepairs` releases the machine after two days and the existing activation/capacity gates refuse it meanwhile.
2. Alternatively, make one shared capacity predicate (`capacityResourcesForState` / `machineAvailableForOrder`) consult `readyTick > clock.ticks`, and reuse it in both tools and the scheduler. [[lat.md/scheduler#Capacity]]
3. Add a seed-1 regression test: harvest a stony field, then assert `activate_work_order` is rejected until the ready tick passes and succeeds afterwards. [[lat.md/simulation#Tick ordering]]

## Evidence

`src/farmbench/engine/harvest.ts:304-321`; `src/farmbench/engine/crop-completion.ts:977-982,1157-1159`; `src/farmbench/tools/registry-work-order-activation.ts:113-118`; `src/farmbench/engine/scheduler/capacity.ts:63-64,89-90`; `src/farmbench/engine/machinery.ts:382-384`; `src/farmbench/engine/machinery-system.ts:492-510`; `src/farmbench/tools/registry/machinery.ts:244-256`. Probe unavailable (shared-mount EIO).
