# Stage 2 — Acquisition: cash, lease, lead time and used condition

**Stage verdict: Partially functional** (buy/lease/lead/rejection all wired; used-condition NAV is materially misleading — finding FC-USED-NAV).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `buy_machine` debits cash price once and mints a unique asset | source-verified | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`buy_machine` at 831): `applyEffects` balanced equipment/cash posting (1250–1267) + `buyMachine(..., {cashAlreadyPosted:true})` (1268); `nextMachineId` (906), `DUPLICATE_MACHINE` (961), `DUPLICATE_EQUIPMENT` (967) |
| Seven-day lead applied to a new cutter | source-verified | `machinery.ts#equipmentLeadTimeDays` (line 668) returns catalog `lead_time_days` 7; buy handler `leadTimeDays = used ? 0 : ...` (893) stamps `availableYearIndex`/`availableDay` (1229–1237) |
| Lease charges the hire figure through the ledger for the same lead | source-verified | `lease_machine` (1681): `leaseMachineCostCents` (`equipment-acquisition.ts:102`), first month `applyEffects` posting (1814), `leaseLeadDays = equipmentLeadTimeDays` (1766) |
| Used condition lowers price, rate factor and raises hazard | source-verified | `machinery.ts#USED_MACHINE_CONDITION = 58` (654), `#machineWorkRateFactor` (375), `#breakdownHazard` (301); buy stamps condition 58 / engineHours 2000 (1169–1171) |
| Order too late for lead rejected with a specific reason | source-verified | `LEAD_TIME_EXCEEDS_HORIZON` at buy (974–985) and lease (1769–1780) |
| `postLedgerEntry` and `assertStateInvariants` keep cash/asset/liability balanced | source-verified | `ledger.ts#postLedgerEntry` (150) validates equal debits/credits; `dispatcher.ts:1620` runs `assertStateInvariants(nextState)` on post-invoke state |
| Used cutter NAV ≈ 184,875c on 450,000c paid (≈41%) | source-verified arithmetic | `realisticResaleValueCents` (580) → `appraisalResaleCents` (`transaction-friction.ts:122`): 850,000×0.58×(1−0.40−0.10)×0.75 = 184,875; `scoring.ts:780–783` NAV sums `machine.resaleValueCents` |

## Complete trace

- **Public tool/action and exact schema.** `buy_machine` (`domain machinery`, `phase M/A/E`, `action buy`) reads `equipmentId` (catalog id), `used`, `financed`, `machineId` (forged id echoed in `ignoredArgs`), `options`/`optionIds`, and `recommendationId`. `lease_machine` (`action lease`) reads `equipmentId`, `options`, `option_ids`. Provider fallback keys for these handlers live in `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (1365–1375).
- **Registration and availability predicate.** Registered in `machineryToolEntries`; admitted by `isAgentAdmitted`; phase M/A/E; no `prerequisite` beyond catalog presence. Tier gate `machineTierAllowedFor(state, tier)` (equipment-acquisition.ts:33) passes for T1.
- **Handler → engine mutation.** `buy_machine`: catalog lookup → tier/used/options → cost = used or new price + options → lead → late/duplicate/recommendation/owner-hour guards → (optional) `issueTermLoan` → cash check → build `machine` stamp (condition, hours, `fullConditionValueCents`, `resaleValueCents`) → `applyEffects` posts `equipment debit / cash credit` → `buyMachine` appends the machine without a second cash debit → markers. `lease_machine` mirrors lead/late/cash and posts month 1 now with 11 scheduled payments.
- **Scheduler/Night caller.** Acquisition is synchronous tool-driven; no scheduler caller. Delivery arrivals are disclosed by `machinery-system.ts#applyDeliveryNotices` on Night (a once-keyed `MACHINE_DELIVERED` notice), while `machineCapabilityVerdict` keeps the machine unbindable until `machineDelivered` is true.
- **Persisted state and invariants.** `state.machinery.machines[]` gains one row; `finance.cashCents` recomputed from ledger via `applyEffects`; `programsState.applications` carries the idempotency order marker; `assertStateInvariants` runs post-invoke.
- **Observation/alert.** `get_machinery_status` reports `leadTimeDays`, `delivered`, `queuePosition`, condition, hours, hoursUntilService; late orders and duplicate/unknown equipment return specific codes with `enablingTool`.
- **Ledger/NAV settlement.** Balanced `equipment`/`cash` posting once; NAV adds `machine.resaleValueCents`. For a used cutter that value is `realisticResaleValueCents(...)` ≈ 184,875c, well below the 450,000c cash outlay (FC-USED-NAV).
- **Exact source symbols.** `tools/registry/machinery.ts#buy_machine`, `#lease_machine`, `#machineryToolEntries`, `#equipmentOrderKey`, `#nextMachineId`; `engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`, `#machineTierAllowedFor`; `engine/machinery.ts#equipmentLeadTimeDays`, `#USED_MACHINE_CONDITION`, `#realisticResaleValueCents`; `engine/transaction-friction.ts#appraisalResaleCents`; `engine/scoring.ts` machine NAV reduce.

## Resolved since prior audit

- **COMMON-06** (recommendationId absent from the closed buy-machine schema) is **resolved**: `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS.buy_machine` includes `recommendationId` and `normalizeToolArgKeys` mirrors snake_case aliases; the handler consumes a persisted advice read (machinery.ts:999–1045).
- **Stale Critical-absence premise** is **resolved**: exactly one `flower_cutter` entry with exact scope is committed (stage 1).

## Finding in this stage

- **FC-USED-NAV** (Medium): a used purchase mints NAV far below the cash paid. Full fix and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
