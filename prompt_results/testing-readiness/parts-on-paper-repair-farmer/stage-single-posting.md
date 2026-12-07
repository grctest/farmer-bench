# Stage: single posting

Design intent: parts, labour and the condition change post once per job.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `manage_shop open` and `repair_machine`. |
| Reachable | Yes | both are agent tools. |
| Executed | Yes | one ledger posting each. |
| Effective | Yes | shop charges quote once at open (`src/farmbench/engine/shop.ts:370`); repair charges once (`src/farmbench/tools/registry/machinery-repair.ts:346-372`). |
| Observable/recoverable | Yes | job id / workshopJobId returned. |
| Settled/durable | Partial | condition uplift is written at job open, not completion (F-M1). |
| Repeatable/economical | **No** | duplicate open jobs allowed per machine (F-L2). |

## Per-stage trace

- **Tool/schema:** shop open/complete; repair_machine.
- **Engine mutation:** `openRepairJob` pays quote at open and sets `outOfService`, `readyTick` (`src/farmbench/engine/shop.ts:357-370`). `completeRepairJob` applies `repairMachine` at completion (`:423-438`).
- **repair_machine:** applies `repairMachine` immediately (`src/farmbench/tools/registry/machinery-repair.ts:303-319`) while `outOfService` and `readyTick` are in the future.
- **Scheduler/Night caller:** none; downtime gates work through `readyTick`, not NAV.
- **Persisted state/invariants:** `workshopJobId`; `RepairJobRecord.complete`.
- **Observation/alert:** shop ready alerts; maintenance due.
- **Ledger/NAV:** one posting per call; NAV uplift at open for repair_machine.
- **Source symbol:** `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob`; `src/farmbench/tools/registry/machinery-repair.ts`.
- **Evidence class:** source-verified.

## Notes

The "paper repair" is real for `repair_machine`: the condition/NAV change is booked before the repair window finishes. The shop path defers it to completion, which is the correct pattern.
