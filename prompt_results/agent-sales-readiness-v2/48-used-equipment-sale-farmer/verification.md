# Verification — 48 used-equipment-sale farmer

## Fixed evidence setup
- Seed: 42; ruleset: current (`realism_v1` baseline); opening scenario: "standard diversified farm"; horizon: 365 days.
- Runtime **not re-probed**.

## Verified (source-verified)
- `sell_machine` is registered at `tools/registry/machinery.ts:1445-1576`, `domain: machinery`, `phase: M/A/E`, reading only `machineId`.
- `resaleValueAtCondition`, `fullConditionValueCents`, `realisticResaleValueCents` and `machineSaleQuoteCents` are real functions on the settlement path.
- `MACHINE_IN_USE` is enforced against `boundMachineIds(state.workOrders)` in the sale and auction paths.
- Cash, equipment, gain (`other_income`) and loss (`equipment_disposal_loss`) entries are balanced and the machine is removed through `sellMachine(..., {cashAlreadyPosted:true})`.
- `scoring.ts:575` marks machinery at `resaleValueCents`, so the sale is NAV-visible.
- `resaleValueCents` is a persisted state field, not a function in `engine/machinery.ts`.

## Not verified
- 365-day cash/NAV landing for a buy-repair-sell cycle (harness not run).
- Whether the generated schema rejects unknown price keys on `sell_machine` (F48-5 schema half).

## Queries used
- `resaleValueCents|fullConditionValueCents|resaleValueAtCondition|MACHINE_IN_USE`
- `sell_machine|MACHINE_IN_USE|sellMachine`
- `machineSaleQuoteCents|machineBookValueCents|boundMachineIds`
- `name: '|action: '` filtered to `machinery.ts`

## Evidence-class summary
source-verified: F48-1..F48-5 (F48-5 schema half unverified). runtime-probed: none. committed-artifact: none. historical: none.

## Enhancement pass

Re-verified every finding against the current tree (no harness, provider or lat CLI run; no dispatcher probe authorised).

- **Re-verified:** `sell_machine` (`machinery.ts:1445-1576`, `MACHINE_IN_USE` 1486-1492); `cancel_machine_order` (1317-1323, loan reversal 1347-1440); machines observation slice (`observe-views.ts:1366-1374`); `equipment-acquisition.ts#sellMachine` (83-104) and its call at `machinery.ts:1553-1555`; `land-state.ts:39`, `machinery.ts:483-500`.
- **Corrected:** none of the finding verdicts.
- **New:** NEW-01 - `sell_machine` sells undelivered machines and leaves the equipment loan outstanding (no `machineDelivered` check, no loan reversal; observation has no delivered field).
- **Could not verify:** whether the generated validation schema rejects price aliases on `sell_machine` (F48-5 schema half), and 365-day cash/NAV landing (harness not run; runtime not re-probed).
- **Queries used:** `sell_machine|MACHINE_IN_USE|sellMachine`; `machineDelivered|availableYearIndex`; `resaleValueCents|fullConditionValueCents|resaleValueAtCondition`; `findEquipmentLoan|issueTermLoan`.
- **Evidence classes:** source-verified: F48-1..F48-4, F48-5 (handler half), NEW-01. committed-artifact: none. runtime-probed: none. historical: none.
