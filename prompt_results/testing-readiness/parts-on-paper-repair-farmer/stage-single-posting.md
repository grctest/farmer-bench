# Stage: single posting

Design intent: `lat.md/finance.md#Ledger` says every money movement is one balanced posting and `postLedgerEntry` rejects unbalanced entries. Parts, labour and the condition change must post once per job.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `manage_shop open/complete` and `repair_machine`. |
| Reachable | Yes | both are agent tools. |
| Executed | Yes | one ledger posting per repair call. |
| Effective | Yes | the shop charges the quote once at open (`src/farmbench/engine/shop.ts:370`); `repair_machine` posts once under a settlement once-key (`src/farmbench/tools/registry/machinery-repair.ts:320-332`, `:413-446`). |
| Observable/recoverable | Yes | job id / `workshopJobId` / `settlementKey` returned. |
| Settled/durable | Partial | `repair_machine` writes the condition uplift at open, not at completion (F-M1). |
| Repeatable/economical | Partial | duplicate shop jobs per machine are allowed (F-L2); `repair_machine` refuses a pending repair (`REPAIR_ALREADY_PENDING`). |

## Per-stage trace

- **Shop open:** `openRepairJob` pays the quote at open and sets `outOfService`/`readyTick` (`src/farmbench/engine/shop.ts:357-370`).
- **Shop complete:** `completeRepairJob` applies `repairMachine` and posts no cash (`:421-446`).
- **Direct repair:** `repair_machine` checks the once-key before any write (`src/farmbench/tools/registry/machinery-repair.ts:320-332`), posts `repairs` debit = parts + labour with `cash`/`inventory` credits (`:413-439`), and writes the repaired machine with `outOfService: true` and a future `readyTick` (`:367-386`).
- **Condition write:** `repairMachine` calls `withRecomputedResale` immediately (`src/farmbench/engine/machinery.ts:501-510`), so NAV moves at open.
- **Scheduler/Night caller:** the machinery completion pass resumes paused orders after the ready tick; NAV is not deferred to it.
- **Persisted state/invariants:** `workshopJobId`, `repairResumeWorkOrderIds`, `RepairJobRecord.complete`; `assertStateInvariants(nextState)` runs before return (`machinery-repair.ts:461`).
- **Ledger/NAV:** one balanced posting per call; the NAV uplift is booked at open.
- **Source symbol:** `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob`; `src/farmbench/tools/registry/machinery-repair.ts`.
- **Evidence class:** source-verified.

## Notes

The "paper repair" is real for `repair_machine`: the condition/NAV change is booked while the machine is `outOfService` and the ready tick is in the future. The shop path defers the condition change to completion, which is the correct pattern. The once-key prevents double cash, not early NAV.
