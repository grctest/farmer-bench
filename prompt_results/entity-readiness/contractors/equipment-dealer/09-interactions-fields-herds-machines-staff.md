# Stage 9 - Interaction with fields, herds, machines and staff

Fixed evidence parameters: seed `farmbench-audit-equipment-dealer-01`, ruleset `realism_v1` (difficulty `standard`, observability `full`), opening `buildStartingState`, horizon 365 days / 1,460 ticks. Source-only; runtime **not re-probed**. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Scope

Do dealer advice and purchases touch only machine inventory, cash and work-order capacity (not field or herd biology)? Does a delivered machine become a usable asset bound to work orders? Is there a hidden labour gate, and is the conflict flag visible at the point of choice?

## Evidence matrix

| Seam | Public tool/action and exact schema | Registration and availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Purchase touches machines and money only | `buy_machine` | phase `M/A/E` | appends one `MachineState`, posts the purchase, writes the order marker and purchase sequence, adds owner hours, records covenant capex | none directly | `machinery.machines`, `ledger`, `finance`, `programsState.applications/funds`, `extendedSystems.wellbeing`; no fields/herds/livestock writes | result includes machine and financing | balanced posting | `src/farmbench/tools/registry/machinery.ts#buy_machine` (1250-1310) | source-verified |
| Delivered asset usable | work-order create/activate/dispatch | scheduler domain | `machineCapabilityVerdict` requires `machineDelivered`, not laid up, lease current, grain tank not full; `configure_machine` requires delivered | `src/farmbench/engine/scheduler/index.ts#runScheduler` | work order binds `machineId`; machine can be bound | capacity readout | work costs post | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (112, 234, 681), `src/farmbench/tools/registry/machinery-configure.ts#configure_machine` (116) | source-verified |
| Labour gate | `buy_machine`, `get_advice` | phase gates | 0.25 owner-hours each, capped at 16 worked hours/day; refusal `NO_OPERATOR` names worked/requested/limit; buy result returns `ownerHours` | wellbeing advances at Night | `extendedSystems.wellbeing.workedHoursToday`; no invariant asserts the cap | result field | hours are unpriced for the owner (`OWNER_LABOR_COST_CENTS_PER_HOUR` 0) | `src/farmbench/tools/registry/machinery.ts#buy_machine` (1046-1057), `src/farmbench/tools/registry/info-advice.ts` (499-510), `src/farmbench/engine/equipment-acquisition.ts#EQUIPMENT_ACQUISITION_OWNER_HOURS` (23-28) | source-verified |
| Options reach field work | `buy_machine { options }` | declared | option weight stamps `configure.implementWeightKg`, read by the planting compaction path; installed ids persist | planting work orders | `machine.configure`; invariants bound weight | status `installedOptions` | option price in purchase | `src/farmbench/engine/machinery.ts#machineWeightFuelUpliftPct` (1320-1337), `src/farmbench/tools/registry/machinery.ts#buy_machine` (1211-1222) | source-verified |
| Calibration reaches work orders | `calibrate_equipment`, purchase kit | `M/A/E` | `calibrationDays` feeds verification findings and fuel uplift | verification + Night machinery | machine stamp | `calibrationDays`, `nextDueDay` | fuel cost | `src/farmbench/engine/verification.ts#verificationResourcesForOrder` (166-210), `src/farmbench/engine/machinery-system.ts#regimeFuelUplift` (978-1018) | source-verified |
| Repair touches staff and orders | `repair_machine` | `M/A/E` | consumes yard labour or worker pay, posts repair, pauses/resumes orders via `repairResumeWorkOrderIds` | Night completion resumes exactly the stamped ids | machine `repairResumeWorkOrderIds`; once-key | `repairQuote`, `labour` | repairs debit / cash + inventory credit | `src/farmbench/tools/registry/machinery-repair.ts#repair_machine` (303-330, 415-456), `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (1049-1109) | source-verified |
| Conflict at point of choice | `get_machinery_status` | phase `*` | returns `sellerConflict: true`; prompt cheat-sheet line 155 repeats it at `buy_machine` | none | none | visible before purchase | none | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (671-673), `src/farmbench/providers/prompt.ts` (155) | source-verified (committed-artifact: ED-09) |

## Full trace

1. A dealer purchase writes only the machine array, the ledger/finance projection, the order marker/funds, owner hours and covenant capex. No field, crop stand or herd is touched - the dealer is a machinery-and-money counterparty.
2. Once delivered, the machine participates in work orders through the scheduler's capability verdict, and its options and calibration feed the planting and verification paths.
3. Owner hours (0.25 per advice read and per purchase) are a real labour gate at 16h/day; it is named in the refusal and in the buy result, though not in the tool description. It is not hidden state.
4. The conflict flag is returned by `get_machinery_status` in every phase and repeated in the prompt at the buy choice.
5. Repair pauses and resumes exactly the persisted order ids; yard repair consumes a stocked part and crew hours.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | **Pass** | Machine, option and labour fields are all returned. |
| Reachable | **Pass** | No hidden prerequisite. |
| Executed | **Pass (source-verified)** | Real state writes and resume list. |
| Effective | **Pass** | Delivered machines bind; options and calibration change work outcomes. |
| Observable/recoverable | **Pass** | Status, notices and enabling tools; one gap: undelivered machines can still be repaired (EQD-14). |
| Settled/durable | **Pass (source-verified)** | Machine and resume list persist. |
| Repeatable/economical | **Partial** | Repeat purchase after sale works; economics are stage 12. |

## Findings touched

- EQD-14 (Low): undelivered machines accepted by repair/calibration/sale.
- EQD-05 (Medium): calibration kit path.
- EQD-07 (Medium): recommendation not contextual.

## Verdict

**Pass with caveats** (source-verified). The dealer touches machines, cash, work-order capacity and staff hours only, a delivered machine is usable, the labour gate is explicit, and the conflict is visible. No runtime claim is made.
