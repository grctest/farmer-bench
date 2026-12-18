# Stage 7 — Repair and parts

**Stage verdict: Fully functional**

## Claim under test

`repairQuoteCents`, `repairDowntimeDays` and `repairToolEntries` give 2 or 4 days downtime plus parts delay 0 in stock / 5 peak / 2 otherwise; express 1.5× and yard repair at half cash only with skill ≥0.5 and 4 crew-hours. A rejected repair debits nothing; a cultivator under repair cannot till; quote and condition change post once through the ledger.

## Evidence matrix

| Aspect | Finding | Exact source symbol / file | Evidence class |
|---|---|---|---|
| Quote + express | `repairQuoteCents = round(resale × gain / 100)`, ×1.5 when express; `REPAIR_EXPRESS_MULTIPLIER=1.5` | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#REPAIR_EXPRESS_MULTIPLIER` (~L993-1054) | source-verified |
| Downtime 2/4 + parts | `repairDowntimeDays`: base 2 for gain ≤20 else 4; + `repairPartsDelayDays`; −1 express; −1 yard; floored at 1 | `machinery.ts#repairDowntimeDays`, `#repairPartsDelayDays` (~L997-1039) | source-verified |
| Parts delay 0/5/2 | `repairPartsDelayDays(inStock, peak) = inStock ? 0 : peak ? 5 : 2` | `machinery.ts#repairPartsDelayDays` | source-verified |
| Peak season window | planting 110–150, harvest 270–310 | `machinery.ts#isPeakRepairSeason` (~L1006-1008) | source-verified |
| Yard half cash + skill ≥0.5 + 4 h | `labourCents = yard ? quoted/2 : quoted`; yard requires a worker with `skill ≥ 0.5`; `REPAIR_YARD_LABOUR_HOURS=4` | `machinery.ts#machineRepairQuote` (~L1158-1161); `src/farmbench/tools/registry/machinery-repair.ts` (~L179-235, ~L40) | source-verified |
| Tool reachable | `repair_machine` registered with vendor/express/conditionGain/workerId schema | `src/farmbench/tools/registry/machinery-repair.ts#repairMachineToolEntry` (~L55-67) | source-verified |
| Rejected repair debits nothing | `INSUFFICIENT_CASH`, skill gate, `ALREADY_SETTLED`, `REPAIR_ALREADY_PENDING` all return `state` unchanged before any post | `machinery-repair.ts` (~L129-135, ~L179-235, ~L328-350) | source-verified |
| Under repair cannot till | repair sets `outOfService:true`, `readyTick`; `machineCapabilityVerdict` returns `MACHINE_OUT_OF_SERVICE` | `machinery-repair.ts` (~L369-383); `machine-capability.ts` (~L124-132) | source-verified |
| Quote/condition post once | settlement once-key `repairLedgerOnceKey(machineId, workshopJobId:condition:gain)`; `hasLedgerOnceKey` guard before writes | `machinery-repair.ts` (~L321-334); `machinery.ts#repairMachine` via `withRecomputedResale` | source-verified |
| Resume list rewritten | `pausedWorkOrderIdsForMachine` captured and persisted as `repairResumeWorkOrderIds`; completion resumes exactly that record | `machinery.ts#pausedWorkOrderIdsForMachine` (~L1178-1192); `machinery-repair.ts` (~L300-306, ~L384+) | source-verified |

## Full trace

- **Public tool / schema.** `repair_machine {machineId, conditionGain=20, vendor:'dealer'|'yard', express, workerId}`; hand-written schema. `manage_shop {action:'open_repair_job'|'complete_repair_job'}` sequences jobs with on-hand parts and 4 bay-hours (`src/farmbench/tools/registry/shop.ts#shopToolEntries`).
- **Registration/availability.** `repairMachineToolEntry` in `machineryRepairToolEntries`; `shopToolEntries` separate; both spread once into `orderedTools`.
- **Handler → engine mutation.** Validate gain/machine/pending; compute `machineRepairQuote` (one authority for display + ledger); check once-key and cash/skill; apply `repairMachine` (condition write via stable basis), set `outOfService`, `readyTick = readyTickAfterDays(ticks, days)`, persist resume list; post balanced `repairs` debit plus labour pay/parts credit.
- **Scheduler/Night.** `createMachinerySystem` repair-completion pass clears `outOfService` at `readyTick` and resumes `repairResumeWorkOrderIds`; fallback to scheduler breakdown recovery (`pausedWorkOrderIdsForMachine`).
- **Persisted state / invariants.** `machine.condition`, `resaleValueCents`, `outOfService`, `readyTick`, `repairResumeWorkOrderIds` persisted; post-invoke invariants validate machine ids and finite values.
- **Observation.** `MACHINE_BREAKDOWN → repair_machine`, `REPAIR_COMPLETED → activate_work_order`, `shop:ready → manage_shop` (`observe-alerts.ts#NOTICE_TOOL_BY_CODE`).
- **Ledger/NAV.** `partsCents + labourCents = repairs debit`; cash credited once; condition write recomputes resale without compounding NAV.
- **Recovery.** Skill shortfall → choose a skilled worker or dealer; cash shortfall → `borrow_operating_line`; in-service machine → cannot till until ready tick.

Back to [index](README.md).
