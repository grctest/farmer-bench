# Stage 3 - Sell pivot

Sell livestock and machines so collections shrink and ids are freed.

## What works

- `sell_machine` (`machinery.ts:1477-1610`) guards leases, liens and work-order bindings before selling, then `sellMachine` removes the machine from `state.machinery.machines` (`equipment-acquisition.ts:83-110`). The guard against active work-order bindings is real (`machinery.ts:1521-1527`, via `boundMachineIds`).
- Livestock sales go through the dispatcher and the herd records are rewritten/removed by the sale handlers (`registry-livestock-sales.ts`), with the hub validating the result at commit (`dispatcher.ts:1538-1554`).
- Land sale removes fields tied to the sold parcel (`leases.ts:1285`: `fields: state.fields.filter((field) => field.parcelId !== parcelId)`).

## What is missing

- `I-01`: selling a machine removes only the machine record. References that are not cleared include terminal work orders' `machineId` (the hub only requires bindings for `active`/`reserved`, `invariants.ts:855-860`), `herd.tankMachineId` (a type field with no invariant resolving it - `herd-state.ts:168` is the only occurrence in `state/`), and sprayer-hygiene rows keyed by machine id (`invariants-extra.ts:1685` checks only their internal uniqueness).
- `I-01`: a financed machine's term loan is not removed by `sellMachine`; `findEquipmentLoan` later matches any loan whose id starts with `equipment-loan-${machineId}-` (`machinery.ts:354-358`).
- `I-02`: field ids are freed when the highest field is sold, because `nextFieldId` scans only live fields (`land-auctions.ts:42-49`, `leases.ts:274-282`) despite the comment "Monotonic field id that survives sell-then-rebuy pivots".

## Verdict

The pivot frees ids; it does not retire them.
