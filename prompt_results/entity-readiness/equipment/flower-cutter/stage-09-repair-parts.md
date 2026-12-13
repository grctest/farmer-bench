# Stage 9 - Repair and parts

Verdict: **Pass** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Quote prices parts, labour and downtime | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#machineRepairQuote` | source-verified |
| Full/express/yard paths exposed | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` (`repair_machine`, `repair_structure`), express multiplier `#REPAIR_EXPRESS_MULTIPLIER = 1.5` | source-verified |
| Rejected quote consumes nothing | handler returns a code with the input state; invariants run on the result in `src/farmbench/runner/dispatcher.ts` | source-verified |
| Restored condition matches the quote | repair applies the engine `repairMachine` gain and updates hours/resume list | source-verified |
| Parts lead-time surfaces | `#repairPartsDelayDays` (0/5/2), shop parts (`src/farmbench/engine/shop.ts#SHOP_PARTS`), delivery notices (`src/farmbench/engine/machinery-system.ts#applyDeliveryNotices`) | source-verified |

## Trace

`get_machinery_status` (quote inputs) -> `repair_machine` -> engine quote and downtime -> out-of-service until `readyTick` -> Night `completeReadyRepairs` -> condition restored -> observation.

## Gaps

None. Four lead-time authorities are disclosed in `lat.md/machinery-labor.md` and are not merged; that is a documented design split, not a defect.
