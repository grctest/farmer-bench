# Stage 5 - Downtime

Question: verify the resulting downtime consumes field-work days and blocks work orders.

## Evidence chain

- Seam write: `src/farmbench/engine/harvest.ts#applyHarvestDowntime` (`harvest.ts:538-570`) sets `readyTick = max(existing, readyTickAfterDays(currentTick, downtimeDays))`, `outOfService: true`, `partsStatus: 'ordered'`, `workshopJobId: 'ROCK-<readyTick>'` on the bound machine. Called from `crop-completion-harvest.ts:866-874` with `rockOutcome.downtimeDays` (2 days on un-trapped ingestion).
- Blocking: `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` refuses a machine with `condition <= 0 || outOfService === true` (`machine-capability.ts:122`), and the header/attachment checks repeat it (`machine-capability.ts:221`, `645`). Work order creation and binding route through that verdict.
- Clearing: `src/farmbench/engine/machinery-system.ts#createMachinerySystem` runs `completeReadyRepairs` on the Night pass (`machinery-system.ts:272`); the function clears `outOfService`, `readyTick`, `partsStatus` and `workshopJobId` once `readyTick <= clock.ticks` (`machinery-system.ts:1071-1097`).
- Persistence: the seam fields are validated as part of machine state (`invariants-foundation.ts`), and a persisted `repairResumeWorkOrderIds` list is honoured on resume (`machinery-system.ts:1083-1111`).

## What works

Downtime is a real two-day out-of-service window on the machine that hit rock. It blocks new work orders bound to that machine and is cleared deterministically at the ready tick. It is not a notice-only result.

## What is broken or missing

- **Downtime is invisible to the agent until it blocks an order.** `buildObservation` and the machinery status do not publish `readyTick`/`outOfService` cause; the agent learns by a refused order. The shop's `manage_shop` status is the only place a repair window is readable, and the rock job is written with `partsStatus: 'ordered'` and a synthetic `ROCK-` workshop id that is not a shop job.
- **No downtime for contractor harvests.** With `machineId: 'CONTRACTOR'` the map finds no machine (`harvest.ts:556-568`), so the 2-day penalty vanishes while the 25,000 cash bill remains.
- The 2 days are consumed as calendar ticks, not as "field-work days": the machine is blocked, but the field is not. That matches the docs ("blocks work orders") and is acceptable.

## Agent impact

The agent pays the cash but may not see the machine block coming, and gets no downtime at all on contractor work.

## Fix

- Include `outOfService`, `readyTick` and the reason (`workshopJobId`) in the machinery status/observation.
- Register the `ROCK-` job in the shop readout or use the same `openRepairJob` record so `manage_shop` shows it.
- For contractor harvest, either skip the bill or apply a contractor availability penalty through `bookContractor`/contractor capacity.
