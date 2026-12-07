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
