# Stage 2 — Acquisition: cash, lease and used condition

**Stage verdict: Fully functional (with an economic caveat).** **Evidence class: source-verified.** No runtime probe was performed.

**Run frame:** seed `'MW-AUDIT-7'`, `standard`, default opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence (file / symbol / literal) | Class |
|---|---|---|---|
| Cash debit of 900,000¢ once | Pass | `buy_machine` resolves `costCents = equipment.purchase_price_cents` (`tools/registry/machinery.ts#machineryToolEntries` lines 890–892); cash posted via `applyEffects` and `cashAlreadyPosted` path to `buyMachine` (`engine/equipment-acquisition.ts#buyMachine` lines 48–75) | source-verified |
| Unique asset / double purchase refused | Pass | `nextMachineId(state)` from persisted issued-id set; `DUPLICATE_MACHINE` / `DUPLICATE_EQUIPMENT` refusals (machinery.ts lines 958–969); no caller `machineId` authority | source-verified |
| Zero-day lead | Pass | `leadTimeDays = equipment.lead_time_days = 0` for the weeder (line 893); `arrivalOrdinal` check passes; new unit delivered same tick | source-verified |
| Lease 20,250¢ through ledger | Pass | `lease_machine` reads `baseMonthlyCents = 20250`, first month due now + 11 scheduled; `leaseMachineCostCents(20250, 1) = 20250` (`equipment-acquisition.ts#leaseMachineCostCents` line 102) | source-verified |
| Used condition 58 / 2,000 h | Pass | `condition: USED_MACHINE_CONDITION = 58`, `engineHours: used ? 2000 : 0`, `lastServiceEngineHours: 2000` (machinery.ts lines 1169–1171; `engine/machinery.ts#USED_MACHINE_CONDITION` line 654) | source-verified |
| Lower rate / higher hazard from used | Pass | `machineWorkRateFactor(58) = 0.86 < 1` (`engine/machinery.ts#machineWorkRateFactor` line 375); `breakdownHazard(58, 10) ≈ 0.073 > 0.01` at condition 100 (`#breakdownHazard` line 301) | source-verified |
| Balanced cash/asset/liability | Pass | `postLedgerEntry` rejects unbalanced postings (`engine/ledger.ts#postLedgerEntry`); `assertLedgerBalanced` + post-invoke `assertStateInvariants` (`runner/dispatcher.ts` line 1620) | source-verified |
| Economic caveat | Caveat | Used unit minted with `fullConditionValueCents = 900000` but `resaleValueCents = realisticResaleValueCents(...)` at condition 58, 2,000 h → 195,750¢ NAV vs 472,500¢ price (**MW-USED-NAV**) | source-verified arithmetic |

## Complete trace

- **Public tool/action + exact schema.** `buy_machine` (`action: 'buy'`, `phase: 'M/A/E'`) generated schema admits `equipmentId`, `used`, `options`, `optionIds`, `recommendationId` (`input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`); `lease_machine` (`action: 'lease'`, `M/A/E`) admits `options`/`optionIds`. `recommendationId` is normalized (COMMON-06 resolved).
- **Registration/availability predicate.** Both in `machineryToolEntries` (spread once); `machineTierAllowedFor` returns true for `T1` (`equipment-acquisition.ts#machineTierAllowedFor` line 33), so no certification gate on the weeder.
- **Handler.** `buy_machine.invoke`: catalog lookup → used/new price → factory options → lead-time/horizon → duplicate checks → recommendation consult → `applyEffects` cash posting → `buyMachine` asset append → machine mint (lines 837–1230). `lease_machine.invoke`: same catalog truth, 12-payment schedule, repossession stamp at expiry.
- **Engine mutation.** `buyMachine` appends one `MachineState` and records purchase basis; `sellMachine` removes it (`equipment-acquisition.ts#sellMachine`). Used resale mint uses `realisticResaleValueCents` (`engine/machinery.ts#realisticResaleValueCents` line 580) → `appraisalResaleCents` (`engine/transaction-friction.ts#appraisalResaleCents` lines 122–136): wear = 2000/5000 = 0.4, aging = 2×0.05 = 0.1, haircut 0.25.
- **Scheduler/Night caller.** Acquisition is synchronous in the dispatcher, not a Night path. `applyDeliveryNotices` emits `MACHINE_DELIVERED` for lead-time kit (`machinery-system.ts#applyDeliveryNotices`); zero-day weeder is immediately delivered.
- **Persisted state & invariants.** `state.machinery.machines[]`, `finance.cashCents`, `programsState.applications` replay markers, `finance.taxPrepaidCents`/basis via `recordPurchaseBasis`. `assertStateInvariants` enforces safe-integer cash = ledger `cash` balance and unique ids.
- **Observation/alert.** `get_machine_status` publishes condition, hours, resale, lease expiry; insufficient cash returns `INSUFFICIENT_CASH` with `enablingTool: 'borrow_operating_line'` (machinery.ts lines 1146–1155).
- **Ledger/NAV settlement.** Cash debit + `equipment` debit via `applyEffects`; `scoreFarmRun` sums `machine.resaleValueCents` into the machinery NAV bucket (`engine/scoring.ts` lines 780–781). Used NAV arithmetic is the documented caveat (**MW-USED-NAV**).
- **Exact source symbols.** `catalog/data/equipment.json` (prices); `equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`, `#machineTierAllowedFor`; `machinery.ts#USED_MACHINE_CONDITION`, `#machineWorkRateFactor`, `#breakdownHazard`, `#realisticResaleValueCents`; `transaction-friction.ts#appraisalResaleCents`; `tools/registry/machinery.ts#machineryToolEntries` (buy/lease handlers).

## Findings for this stage

**MW-USED-NAV (Medium, open)** — see [findings-and-fixes.md](findings-and-fixes.md).

Back to [index](README.md).
