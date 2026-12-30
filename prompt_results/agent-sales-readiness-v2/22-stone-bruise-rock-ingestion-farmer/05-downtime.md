# 05 — Downtime

Verify the resulting downtime consumes field-work days and blocks work orders.

**Verdict: FAIL.** The downtime value is computed (`downtimeDays: 2`) but is not persisted onto
the machine when the harvest work order completes, so the fleet is never taken out of service and
the next work order binds freely.

## Source trace

- `src/farmbench/engine/harvest.ts#rockIngestionOutcome` returns `downtimeDays: 2` on an
  un-trapped rock strike.
- `src/farmbench/engine/harvest.ts#applyHarvestDowntime` (line 562-590) sets
  `readyTick: readyTickAfterDays(currentTick, days)` (= `currentTick + days * 4`),
  `outOfService: true`, `partsStatus: 'ordered'`, `workshopJobId: 'ROCK-<readyTick>'`.
  It early-returns unchanged when `machineId === null`.
- Whole-field: `crop-completion-harvest.ts:1150-1155` calls
  `applyHarvestDowntime(state.machinery.machines, order.machineId, completedClock.ticks, rockOutcome.downtimeDays)`.
- Zoned: `crop-zone-commit.ts:1003-1015` calls it in the same way.
- The machine Out-of-service gates activation in
  `src/farmbench/tools/registry-work-order-activation.ts` (MACHINE_OUT_OF_SERVICE,
  `machine.outOfService === true`), and `completeReadyRepairs` in
  `machinery-system.ts:1127-1150` clears it when `clock.ticks >= readyTick`.

## Runtime evidence (seed 1)

- The completed harvest order shows why the call no-ops:
  ```json
  "harvestOrder": { "status": "complete", "machineId": null, "lastMachineId": "row_crop_tractor_150" }
  ```
  `order.machineId` has already been cleared at completion, so `applyHarvestDowntime` receives
  `null` and returns the fleet unchanged.
- After the STONY zoned harvest:
  ```json
  "machineAfterHarvest": { "outOfService": null, "readyTick": null, "tickNow": 757, "anyOutOfService": [] }
  ```
  and the follow-on control `start_work_order { operation: "till", machine_id: "row_crop_tractor_150" }`
  returned `code: "OK", status: "proposed"` — not refused.
- Whole-field STONY arm: identical — `rockDowntimeDays: 2` is stamped on the lot's `harvestReport`
  but `outOfService` / `readyTick` are absent on the tractor; a till order is accepted.
- Counter-evidence that the helper itself works: in the `PICKED` arm the harvest order remained
  active/paused (`machineId: "row_crop_tractor_150"` still set) when the rock strike settled, and
  there the tractor **was** marked `outOfService: true, readyTick: 769`. So the defect is
  precisely the null-at-completion ordering, not the downtime helper.

## What is broken or missing for an AI agent

- The rock strike's published 2-day downtime is cosmetic: no field-work day is consumed and no
  work order is blocked. The mechanic that the prompt names ("rock without a trap bills repair and
  downtime") only half exists.
- Even when the machine does get `outOfService`, the zoned path does not stamp
  `rockIngestionDowntimeDays` on the zoned lot report (the whole-field lot has it; zoned lots
  show `null`), so the agent cannot read it back.

## Fixes

- Use the retained binding in both completion paths:
  - `src/farmbench/engine/crop-completion-harvest.ts:1150` —
    `applyHarvestDowntime(state.machinery.machines, order.lastMachineId ?? order.machineId, ...)`.
    Also consider capturing the in-flight `machineId` on the completion hook (`progressed.machineId`)
    rather than re-reading the completed order.
  - `src/farmbench/engine/crop-zone-commit.ts:1004` — same substitution
    (`order.lastMachineId ?? order.machineId`).
- Add a regression test: complete a harvest on a stony field without a trap and assert
  `machine.outOfService === true`, `machine.readyTick === completedTick + 8`, and that
  `activate_work_order` on that machine returns `MACHINE_OUT_OF_SERVICE` until the ready tick.
- Stamp `rockIngestionDowntimeDays` in the zoned lot's `harvestReport` (crop-zone-commit.ts,
  beside the `stoneDockage` field).
